// Order validation and pricing, and Stripe Checkout Session creation through Stripe's REST API.
import crypto from 'node:crypto';
import { CURRENCY, FLAVOURS, LIMITS, flavourById, packById, formatEur } from './catalogue.js';

export class ApiError extends Error {
  constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details; }
}

const isInt = (n) => Number.isInteger(n);

// Validates the request body and prices every line from the catalogue.
// Accepted shapes:
//   { items: [ line, ... ] }
//   or a single line at the top level: { packId, quantity?, flavourId | mix }
// line: { packId, quantity?, flavourId } or for 12-pack { packId, quantity?, mix: [{ flavourId, cans }] }
export function priceOrder(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'INVALID_BODY', 'Send a JSON object.');
  let rawItems;
  if (body.items !== undefined) {
    if (!Array.isArray(body.items) || body.items.length === 0) throw new ApiError(400, 'INVALID_ITEMS', 'items must be a non-empty array.');
    rawItems = body.items;
  } else if (body.packId !== undefined) {
    rawItems = [body];
  } else {
    throw new ApiError(400, 'INVALID_ITEMS', 'Send items: [{ packId, quantity, flavourId }] or a single line with packId.');
  }
  if (rawItems.length > LIMITS.maxLinesPerOrder) throw new ApiError(400, 'TOO_MANY_LINES', 'An order can have at most ' + LIMITS.maxLinesPerOrder + ' lines.');

  const items = rawItems.map((line, i) => priceLine(line, i));
  const totalCans = items.reduce((s, it) => s + it.cans * it.quantity, 0);
  if (totalCans > LIMITS.maxCansPerOrder) throw new ApiError(400, 'TOO_MANY_CANS', 'An order can contain at most ' + LIMITS.maxCansPerOrder + ' cans.', { totalCans });
  const amountCents = items.reduce((s, it) => s + it.lineTotalCents, 0);
  return { items, amountCents, totalCans, currency: CURRENCY };
}

function priceLine(line, i) {
  const at = 'items[' + i + ']';
  if (!line || typeof line !== 'object' || Array.isArray(line)) throw new ApiError(400, 'INVALID_ITEM', at + ' must be an object.');
  const pack = packById(line.packId);
  if (!pack) throw new ApiError(400, 'UNKNOWN_PACK', at + '.packId must be one of: single, four-pack, twelve-pack.', { packId: line.packId ?? null });
  const quantity = line.quantity === undefined ? 1 : line.quantity;
  if (!isInt(quantity) || quantity < LIMITS.minQuantityPerLine || quantity > LIMITS.maxQuantityPerLine) {
    throw new ApiError(400, 'INVALID_QUANTITY', at + '.quantity must be a whole number from ' + LIMITS.minQuantityPerLine + ' to ' + LIMITS.maxQuantityPerLine + '.');
  }
  const hasFlavour = line.flavourId !== undefined && line.flavourId !== null;
  const hasMix = line.mix !== undefined && line.mix !== null;
  if (hasFlavour && hasMix) throw new ApiError(400, 'AMBIGUOUS_FLAVOUR', at + ': send either flavourId or mix, not both.');

  let selection;
  if (pack.id !== 'twelve-pack') {
    if (hasMix) throw new ApiError(400, 'MIX_NOT_ALLOWED', at + ': only the 12-pack can be mixed. Choose one flavourId.');
    if (!hasFlavour) throw new ApiError(400, 'FLAVOUR_REQUIRED', at + '.flavourId is required.');
    selection = [singleFlavour(line.flavourId, at)];
  } else if (hasFlavour) {
    selection = [{ ...singleFlavour(line.flavourId, at), cans: 12 }];
  } else if (hasMix) {
    selection = validateMix(line.mix, at);
  } else {
    throw new ApiError(400, 'FLAVOUR_REQUIRED', at + ': the 12-pack needs flavourId or mix.');
  }
  const mixed = selection.length > 1;
  const label = mixed
    ? '12-pack, mixed (' + selection.map(s => s.cans + ' ' + s.name).join(', ') + ')'
    : pack.name + (pack.cans === 1 ? '' : '') + ', ' + selection[0].name;
  return {
    packId: pack.id,
    packName: pack.name,
    cans: pack.cans,
    quantity,
    mixed,
    selection,
    description: label,
    unitAmountCents: pack.priceCents,
    lineTotalCents: pack.priceCents * quantity,
  };
}

function singleFlavour(id, at) {
  const f = typeof id === 'string' ? flavourById(id) : undefined;
  if (!f) throw new ApiError(400, 'UNKNOWN_FLAVOUR', at + '.flavourId must be one of: ' + FLAVOURS.map(x => x.id).join(', ') + '.', { flavourId: id ?? null });
  return { flavourId: f.id, name: f.name };
}

function validateMix(mix, at) {
  if (!Array.isArray(mix) || mix.length === 0) throw new ApiError(400, 'INVALID_MIX', at + '.mix must be a non-empty array of { flavourId, cans }.');
  const seen = new Set();
  const out = mix.map((m, j) => {
    if (!m || typeof m !== 'object') throw new ApiError(400, 'INVALID_MIX', at + '.mix[' + j + '] must be an object.');
    const f = singleFlavour(m.flavourId, at + '.mix[' + j + ']');
    if (!isInt(m.cans) || m.cans < 1 || m.cans > 12) throw new ApiError(400, 'INVALID_MIX', at + '.mix[' + j + '].cans must be a whole number from 1 to 12.');
    if (seen.has(f.flavourId)) throw new ApiError(400, 'INVALID_MIX', at + '.mix lists ' + f.flavourId + ' more than once. Combine the counts.');
    seen.add(f.flavourId);
    return { ...f, cans: m.cans };
  });
  const sum = out.reduce((s, m) => s + m.cans, 0);
  if (sum !== 12) throw new ApiError(400, 'MIX_MUST_TOTAL_12', at + '.mix can counts must sum to 12 (got ' + sum + ').', { sum });
  return out;
}

export function newId(prefix) { return prefix + '_' + crypto.randomBytes(12).toString('hex'); }
export function newToken() { return crypto.randomBytes(24).toString('base64url'); }

export function fillUrl(template, orderId) {
  return template.replaceAll('{ORDER_ID}', encodeURIComponent(orderId)).replaceAll('{CHECKOUT_SESSION_ID}', '{CHECKOUT_SESSION_ID}');
}

// Only allow redirect URLs on configured frontend origins (CORS origins + FRONTEND_URL), to avoid open redirects.
export function resolveRedirect(value, fallbackTemplate, orderId, config) {
  if (value === undefined || value === null || value === '') return fillUrl(fallbackTemplate, orderId);
  if (typeof value !== 'string' || value.length > 2000) throw new ApiError(400, 'INVALID_REDIRECT_URL', 'Redirect URLs must be strings.');
  let u;
  try { u = new URL(value); } catch { throw new ApiError(400, 'INVALID_REDIRECT_URL', 'Redirect URLs must be absolute http(s) URLs.'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new ApiError(400, 'INVALID_REDIRECT_URL', 'Redirect URLs must use http or https.');
  const allowed = new Set([...config.corsOrigins, config.frontendUrl, new URL(config.publicUrl).origin]);
  if (!allowed.has(u.origin)) {
    throw new ApiError(400, 'REDIRECT_ORIGIN_NOT_ALLOWED', 'Redirect URL origin ' + u.origin + ' is not allowed. Add it to CORS_ORIGINS on the backend.', { allowedOrigins: [...allowed] });
  }
  return fillUrl(value, orderId);
}

export function stripeLineItemsForm(form, items) {
  items.forEach((it, i) => {
    const p = 'line_items[' + i + ']';
    form.set(p + '[quantity]', String(it.quantity));
    form.set(p + '[price_data][currency]', CURRENCY);
    form.set(p + '[price_data][unit_amount]', String(it.unitAmountCents));
    form.set(p + '[price_data][product_data][name]', 'Halcyon ' + it.description);
  });
}

// Creates a real Stripe Checkout Session. Only called when the key starts with sk_test_.
export async function createStripeCheckoutSession(config, { orderId, items, successUrl, cancelUrl, customerEmail }, state) {
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('success_url', successUrl.includes('{CHECKOUT_SESSION_ID}') ? successUrl : successUrl + (successUrl.includes('?') ? '&' : '?') + 'session_id={CHECKOUT_SESSION_ID}');
  form.set('cancel_url', cancelUrl);
  form.set('client_reference_id', orderId);
  form.set('metadata[order_id]', orderId);
  if (customerEmail) form.set('customer_email', customerEmail);
  stripeLineItemsForm(form, items);
  let res, data;
  try {
    res = await fetch(config.stripeApiBase + '/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.stripeSecretKey, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    data = await res.json();
  } catch (e) {
    throw new ApiError(502, 'PAYMENT_PROVIDER_UNREACHABLE', 'Stripe could not be reached. Please try again.');
  }
  if (!res.ok) {
    throw new ApiError(502, 'PAYMENT_PROVIDER_ERROR', 'Stripe could not create a checkout session.', { providerMessage: data?.error?.message });
  }
  if (data.livemode === true) {
    throw new ApiError(502, 'LIVE_MODE_REJECTED', 'Stripe returned a live-mode session. Refusing it; test mode only.');
  }
  state.stripeLastSuccessAt = new Date().toISOString();
  return data;
}

export { formatEur };
