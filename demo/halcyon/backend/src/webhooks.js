// Stripe webhook signature verification: header "t=<unix>,v1=<hex HMAC-SHA256 of '<t>.<rawBody>'>" signed with the endpoint secret.
import crypto from 'node:crypto';

export function verifyStripeSignature(rawBody, header, secret, toleranceSec = 300, nowMs = Date.now()) {
  if (!header || !secret) return false;
  const parts = Object.create(null); const v1 = [];
  for (const kv of String(header).split(',')) {
    const idx = kv.indexOf('='); if (idx < 0) continue;
    const k = kv.slice(0, idx).trim(), v = kv.slice(idx + 1).trim();
    if (k === 'v1') v1.push(v); else parts[k] = v;
  }
  const t = Number(parts.t);
  if (!Number.isFinite(t) || t <= 0 || v1.length === 0) return false;
  if (Math.abs(nowMs / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac('sha256', secret).update(t + '.' + rawBody).digest();
  return v1.some(sig => {
    if (!/^[0-9a-f]+$/i.test(sig) || sig.length !== expected.length * 2) return false;
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), expected);
  });
}

export function signStripePayload(rawBody, secret, t = Math.floor(Date.now() / 1000)) {
  return 't=' + t + ',v1=' + crypto.createHmac('sha256', secret).update(t + '.' + rawBody).digest('hex');
}

// Applies a verified event to orders. Idempotent: events are recorded by id, and markPaid only moves pending -> paid.
export function handleStripeEvent(store, event) {
  if (!event || typeof event.id !== 'string' || typeof event.type !== 'string') return 'ignored: malformed event';
  if (store.events.seen(event.id)) return 'duplicate event';
  const obj = event.data?.object || {};
  let result = 'ignored: unhandled type';
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'checkout.session.expired'].includes(event.type)) {
    if (obj.livemode === true) result = 'ignored: live-mode event';
    else {
      const order = (obj.id && store.orders.byStripeSession(obj.id)) || (obj.metadata?.order_id && store.orders.byId(obj.metadata.order_id)) || (obj.client_reference_id && store.orders.byId(obj.client_reference_id));
      if (!order) result = 'ignored: unknown order';
      else if (order.mode !== 'stripe-test') result = 'ignored: not a stripe order';
      else if (event.type === 'checkout.session.expired') { result = store.orders.setStatusIfPending(order.id, 'expired') ? 'expired' : 'no change'; }
      else if (event.type === 'checkout.session.async_payment_failed') { store.orders.setPaymentStatus(order.id, 'failed'); result = 'payment failed'; }
      else if (!['paid', 'no_payment_required'].includes(obj.payment_status)) { store.orders.setPaymentStatus(order.id, obj.payment_status); result = 'pending: not paid yet'; }
      else if (obj.amount_total != null && obj.amount_total !== order.amount_cents) { result = 'ignored: amount mismatch'; }
      else result = store.orders.markPaid(order.id, obj.payment_status) ? 'paid' : 'duplicate';
    }
  }
  store.events.record(event.id, event.type);
  return result;
}
