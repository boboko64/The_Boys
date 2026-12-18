import http from 'node:http';
import crypto from 'node:crypto';
import { loadConfig } from './config.js';
import { openDatabase, createStore } from './db.js';
import { catalogueResponse } from './catalogue.js';
import { ApiError, priceOrder, newId, newToken, resolveRedirect, createStripeCheckoutSession } from './checkout.js';
import { verifyStripeSignature, handleStripeEvent } from './webhooks.js';
import { localCheckoutPage, simplePage } from './pages.js';

const MAX_JSON = 64 * 1024;

function readBody(req, limit = MAX_JSON) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new ApiError(413, 'BODY_TOO_LARGE', 'Request body is too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  try { return JSON.parse(raw); } catch { throw new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON.'); }
}

const EMAIL_RE = /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@<>()",;:\\[\]]{2,}$/;
export function normalizeEmail(v) {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  if (e.length < 6 || e.length > 254 || !EMAIL_RE.test(e) || e.includes('..')) return null;
  return e;
}

function publicOrder(o) {
  return {
    orderId: o.id,
    mode: o.mode,
    stripeConnected: o.mode === 'stripe-test',
    status: o.status,
    amountCents: o.amount_cents,
    currency: o.currency,
    items: JSON.parse(o.items),
    createdAt: o.created_at,
    completedAt: o.completed_at,
  };
}

export function createApp(options = {}) {
  const config = options.config || loadConfig(options.env || process.env, { loadEnvFile: options.loadEnvFile ?? true });
  const db = openDatabase(options.databasePath || config.databasePath);
  const store = createStore(db);
  const state = { stripeLastSuccessAt: null };

  // Simple in-memory rate limit for newsletter signups (resets on restart).
  const hits = new Map();
  function rateLimited(key, max = 10, windowMs = 60_000) {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
    arr.push(now); hits.set(key, arr);
    if (hits.size > 5000) hits.clear();
    return arr.length > max;
  }

  function corsHeaders(req) {
    const origin = req.headers.origin;
    const h = { Vary: 'Origin' };
    if (origin && config.corsOrigins.includes(origin.replace(/\/+$/, ''))) {
      h['Access-Control-Allow-Origin'] = origin;
      h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
      h['Access-Control-Allow-Headers'] = 'Content-Type';
      h['Access-Control-Max-Age'] = '600';
    }
    return h;
  }

  function send(res, status, body, headers = {}) {
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...res.cors, ...headers });
    res.end(payload);
  }
  const redirect = (res, location) => { res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...res.cors }); res.end(); };

  function paymentsStatus() {
    const mode = config.paymentsMode;
    return {
      mode,
      stripeConnected: mode === 'stripe-test' && !!state.stripeLastSuccessAt,
      stripeTestKeyConfigured: mode === 'stripe-test',
      stripeKeyStatus: config.keyStatus,
      stripeLastSuccessfulCallAt: state.stripeLastSuccessAt,
      webhookSecretConfigured: !!config.stripeWebhookSecret,
      note: mode === 'stripe-test'
        ? (state.stripeLastSuccessAt ? 'Stripe test mode. Last Stripe API call succeeded at ' + state.stripeLastSuccessAt + '.' : 'A Stripe test key is configured, but no successful call to Stripe has been made yet.')
        : 'Local test mode. NOT connected to Stripe. Checkout uses a local demo page served by this backend; no payment is taken.' + (config.keyStatus === 'live-rejected' ? ' A live Stripe key was found and rejected; test mode only.' : '') + (config.keyStatus === 'unrecognized' ? ' STRIPE_SECRET_KEY is set but does not start with sk_test_, so it is ignored.' : ''),
    };
  }

  function health() {
    return { ok: true, service: 'halcyon-backend', time: new Date().toISOString(), payments: paymentsStatus() };
  }

  async function createCheckout(req, res) {
    const body = await readJson(req);
    if (config.liveKey) throw new ApiError(503, 'LIVE_KEY_REJECTED', 'A live Stripe key is configured. This backend only allows Stripe test mode.');
    const priced = priceOrder(body);
    let customerEmail = null;
    if (body.email !== undefined && body.email !== null && body.email !== '') {
      customerEmail = normalizeEmail(body.email);
      if (!customerEmail) throw new ApiError(400, 'INVALID_EMAIL', 'email is not a valid email address.');
    }
    const orderId = newId('ord');
    const successUrl = resolveRedirect(body.successUrl, config.successUrl, orderId, config);
    const cancelUrl = resolveRedirect(body.cancelUrl, config.cancelUrl, orderId, config);

    if (config.paymentsMode === 'stripe-test') {
      store.orders.insert({ id: orderId, mode: 'stripe-test', status: 'pending', amount_cents: priced.amountCents, currency: priced.currency, items: priced.items, customer_email: customerEmail, success_url: successUrl, cancel_url: cancelUrl });
      let session;
      try { session = await createStripeCheckoutSession(config, { orderId, items: priced.items, successUrl, cancelUrl, customerEmail }, state); }
      catch (e) { store.orders.setStatusIfPending(orderId, 'cancelled'); throw e; }
      store.orders.setStripeSession(orderId, session.id);
      return send(res, 201, {
        orderId, mode: 'stripe-test', checkoutUrl: session.url, stripeSessionId: session.id,
        amountCents: priced.amountCents, currency: priced.currency, items: priced.items,
        notice: 'Stripe test mode. Redirect the customer to checkoutUrl. Use Stripe test cards only.',
      });
    }

    const token = newToken();
    store.orders.insert({ id: orderId, mode: 'local-test', status: 'pending', amount_cents: priced.amountCents, currency: priced.currency, items: priced.items, customer_email: customerEmail, success_url: successUrl, cancel_url: cancelUrl, local_token: token });
    return send(res, 201, {
      orderId, mode: 'local-test',
      checkoutUrl: config.publicUrl + '/local-checkout/' + orderId + '?token=' + token,
      stripeSessionId: null,
      amountCents: priced.amountCents, currency: priced.currency, items: priced.items,
      notice: 'NOT connected to Stripe. This is a local test checkout page served by the Halcyon backend. No payment is taken.',
    });
  }

  function localOrder(id, token) {
    const o = store.orders.byId(id);
    if (!o || o.mode !== 'local-test' || !o.local_token || typeof token !== 'string') return null;
    const a = Buffer.from(o.local_token), b = Buffer.from(token);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return o;
  }

  async function stripeWebhook(req, res) {
    const raw = await readBody(req, 512 * 1024);
    if (!config.stripeWebhookSecret) throw new ApiError(503, 'WEBHOOK_NOT_CONFIGURED', 'STRIPE_WEBHOOK_SECRET is not set, so webhooks are not accepted.');
    if (!verifyStripeSignature(raw, req.headers['stripe-signature'], config.stripeWebhookSecret)) throw new ApiError(400, 'INVALID_SIGNATURE', 'Webhook signature verification failed.');
    let event;
    try { event = JSON.parse(raw); } catch { throw new ApiError(400, 'INVALID_JSON', 'Webhook body is not valid JSON.'); }
    const result = handleStripeEvent(store, event);
    return send(res, 200, { received: true, result });
  }

  async function newsletterSubscribe(req, res) {
    const ip = req.socket.remoteAddress || 'unknown';
    if (rateLimited('nl:' + ip)) throw new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please wait a moment.');
    const body = await readJson(req);
    const email = normalizeEmail(body?.email);
    if (!email) throw new ApiError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    store.newsletter.subscribe(email, newToken());
    return send(res, 200, { ok: true, message: 'You are on the list. Updates will be issued when there is something to issue.' });
  }

  async function newsletterUnsubscribe(req, res, query) {
    let token = query.get('token');
    if (!token && req.method === 'POST') { const body = await readJson(req); token = body?.token; }
    const row = typeof token === 'string' && token ? store.newsletter.byToken(token) : null;
    const ok = row ? (store.newsletter.unsubscribeByToken(token), true) : false;
    const wantsHtml = (req.headers.accept || '').includes('text/html');
    if (wantsHtml && req.method === 'GET') return send(res, ok ? 200 : 404, simplePage(ok ? 'Unsubscribed' : 'Link not recognised', ok ? 'You have been removed from the list. The calm continues without you.' : 'This unsubscribe link is not valid.'));
    if (!ok) throw new ApiError(404, 'INVALID_TOKEN', 'This unsubscribe token is not valid.');
    return send(res, 200, { ok: true, message: 'You have been removed from the list.' });
  }

  const server = http.createServer(async (req, res) => {
    res.cors = corsHeaders(req);
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname.replace(/\/+$/, '') || '/';
      const m = req.method;
      if (m === 'OPTIONS') { res.writeHead(204, res.cors); return res.end(); }

      if (m === 'GET' && (path === '/' )) return send(res, 200, { service: 'halcyon-backend', docs: 'See API.md', health: '/api/health', catalogue: '/api/catalogue' });
      if (m === 'GET' && (path === '/health' || path === '/api/health' || path === '/api/status')) return send(res, 200, health());
      if (m === 'GET' && (path === '/api/catalogue' || path === '/api/catalog' || path === '/api/products')) return send(res, 200, catalogueResponse());
      if (m === 'POST' && path === '/api/checkout') return await createCheckout(req, res);

      let mm;
      if (m === 'GET' && (mm = path.match(/^\/api\/checkout\/(ord_[a-f0-9]{24})$/))) {
        const o = store.orders.byId(mm[1]);
        if (!o) throw new ApiError(404, 'ORDER_NOT_FOUND', 'No order with that id.');
        return send(res, 200, publicOrder(o));
      }
      if (m === 'POST' && path === '/api/webhooks/stripe') return await stripeWebhook(req, res);
      if (m === 'POST' && path === '/api/newsletter') return await newsletterSubscribe(req, res);
      if ((m === 'POST' || m === 'GET') && path === '/api/newsletter/unsubscribe') return await newsletterUnsubscribe(req, res, url.searchParams);

      if ((mm = path.match(/^\/local-checkout\/(ord_[a-f0-9]{24})(?:\/(complete|cancel))?$/))) {
        const o = localOrder(mm[1], url.searchParams.get('token'));
        if (!o) return send(res, 404, simplePage('Checkout not found', 'This local test checkout link is not valid.'));
        if (!mm[2] && m === 'GET') return send(res, 200, localCheckoutPage(o, url.searchParams.get('token')));
        if (mm[2] && m === 'POST') {
          if (mm[2] === 'complete') store.orders.markPaid(o.id, 'local-test');
          else store.orders.setStatusIfPending(o.id, 'cancelled');
          const after = store.orders.byId(o.id);
          return redirect(res, mm[2] === 'complete' && after.status === 'paid' ? after.success_url : after.cancel_url);
        }
      }
      throw new ApiError(404, 'NOT_FOUND', 'No route for ' + m + ' ' + path + '.');
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 500;
      if (status === 500) console.error(e);
      const err = e instanceof ApiError ? { code: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) } : { code: 'INTERNAL_ERROR', message: 'Something went wrong.' };
      if (!res.headersSent) send(res, status, { error: err }); else res.end();
    }
  });

  return { server, config, db, store, state };
}
