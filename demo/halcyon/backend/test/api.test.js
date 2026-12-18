import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { signStripePayload, verifyStripeSignature } from '../src/webhooks.js';
import { priceOrder } from '../src/checkout.js';

function start(env = {}) {
  const config = loadConfig({ PORT: '0', DATABASE_PATH: ':memory:', ...env }, { loadEnvFile: false });
  const app = createApp({ config, databasePath: ':memory:' });
  return new Promise(resolve => app.server.listen(0, '127.0.0.1', () => resolve({ ...app, base: 'http://127.0.0.1:' + app.server.address().port })));
}
async function req(base, method, path, body, headers = {}) {
  const res = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)), redirect: 'manual' });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, headers: res.headers };
}
const close = (a) => new Promise(r => a.server.close(() => { a.db.close(); r(); }));

let local;
before(async () => { local = await start(); });
after(async () => { await close(local); });

test('health reports local-test and Stripe not connected', async () => {
  const r = await req(local.base, 'GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.json.payments.mode, 'local-test');
  assert.equal(r.json.payments.stripeConnected, false);
});

test('catalogue has three flavours and correct prices in cents', async () => {
  const r = await req(local.base, 'GET', '/api/catalogue');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.flavours.map(f => f.id), ['clear-skies', 'low-static', 'pleasant-forecast']);
  assert.deepEqual(Object.fromEntries(r.json.packs.map(p => [p.id, p.priceCents])), { single: 280, 'four-pack': 1000, 'twelve-pack': 2700 });
  assert.equal(r.json.packs.find(p => p.id === 'twelve-pack').flavourSelection.allowsMixed, true);
  assert.equal((await req(local.base, 'GET', '/api/catalog')).status, 200);
});

test('pricing is computed server-side and client prices are ignored', async () => {
  const r = await req(local.base, 'POST', '/api/checkout', { items: [
    { packId: 'single', flavourId: 'clear-skies', quantity: 2, priceCents: 1 },
    { packId: 'four-pack', flavourId: 'low-static' },
    { packId: 'twelve-pack', mix: [{ flavourId: 'clear-skies', cans: 6 }, { flavourId: 'pleasant-forecast', cans: 6 }] },
  ], amountCents: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.json.amountCents, 2 * 280 + 1000 + 2700);
  assert.equal(r.json.mode, 'local-test');
  assert.match(r.json.notice, /NOT connected to Stripe/);
  assert.equal(r.json.items[2].mixed, true);
});

test('single line at top level works', async () => {
  const r = await req(local.base, 'POST', '/api/checkout', { packId: 'twelve-pack', flavourId: 'low-static', quantity: 3 });
  assert.equal(r.status, 201);
  assert.equal(r.json.amountCents, 8100);
});

test('validation errors', async () => {
  const cases = [
    [{ items: [{ packId: 'single' }] }, 'FLAVOUR_REQUIRED'],
    [{ items: [{ packId: 'four-pack', mix: [{ flavourId: 'clear-skies', cans: 4 }] }] }, 'MIX_NOT_ALLOWED'],
    [{ items: [{ packId: 'twelve-pack', mix: [{ flavourId: 'clear-skies', cans: 5 }, { flavourId: 'low-static', cans: 5 }] }] }, 'MIX_MUST_TOTAL_12'],
    [{ items: [{ packId: 'twelve-pack', mix: [{ flavourId: 'clear-skies', cans: 6 }, { flavourId: 'clear-skies', cans: 6 }] }] }, 'INVALID_MIX'],
    [{ items: [{ packId: 'single', flavourId: 'cola' }] }, 'UNKNOWN_FLAVOUR'],
    [{ items: [{ packId: 'six-pack', flavourId: 'clear-skies' }] }, 'UNKNOWN_PACK'],
    [{ items: [{ packId: 'single', flavourId: 'clear-skies', quantity: 21 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ packId: 'single', flavourId: 'clear-skies', quantity: 0 }] }, 'INVALID_QUANTITY'],
    [{ items: [{ packId: 'single', flavourId: 'clear-skies', quantity: 1.5 }] }, 'INVALID_QUANTITY'],
    [{ items: [] }, 'INVALID_ITEMS'],
    [{}, 'INVALID_ITEMS'],
  ];
  for (const [body, code] of cases) {
    const r = await req(local.base, 'POST', '/api/checkout', body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.json.error.code, code, JSON.stringify(body));
  }
  const bad = await req(local.base, 'POST', '/api/checkout', '{nope');
  assert.equal(bad.json.error.code, 'INVALID_JSON');
});

test('redirect URLs must be on allowed origins', async () => {
  const ok = await req(local.base, 'POST', '/api/checkout', { packId: 'single', flavourId: 'clear-skies', successUrl: 'http://localhost:5173/thanks?o={ORDER_ID}' });
  assert.equal(ok.status, 201);
  const bad = await req(local.base, 'POST', '/api/checkout', { packId: 'single', flavourId: 'clear-skies', successUrl: 'https://evil.example/x' });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error.code, 'REDIRECT_ORIGIN_NOT_ALLOWED');
});

test('local checkout page, completion, status, idempotent', async () => {
  const c = await req(local.base, 'POST', '/api/checkout', { packId: 'four-pack', flavourId: 'pleasant-forecast' });
  const url = new URL(c.json.checkoutUrl);
  const page = await req(local.base, 'GET', url.pathname + url.search);
  assert.equal(page.status, 200);
  assert.match(page.text, /Not connected to Stripe/);
  assert.match(page.text, /€10\.00/);
  const noToken = await req(local.base, 'GET', url.pathname);
  assert.equal(noToken.status, 404);
  let s = await req(local.base, 'GET', '/api/checkout/' + c.json.orderId);
  assert.equal(s.json.status, 'pending');
  const done = await req(local.base, 'POST', url.pathname + '/complete' + url.search);
  assert.equal(done.status, 303);
  assert.match(done.headers.get('location'), /checkout=success/);
  assert.ok(done.headers.get('location').includes(c.json.orderId));
  s = await req(local.base, 'GET', '/api/checkout/' + c.json.orderId);
  assert.equal(s.json.status, 'paid');
  const again = await req(local.base, 'POST', url.pathname + '/cancel' + url.search);
  assert.equal(again.status, 303);
  s = await req(local.base, 'GET', '/api/checkout/' + c.json.orderId);
  assert.equal(s.json.status, 'paid', 'paid order is not cancelled afterwards');

  const c2 = await req(local.base, 'POST', '/api/checkout', { packId: 'single', flavourId: 'low-static' });
  const u2 = new URL(c2.json.checkoutUrl);
  const cancel = await req(local.base, 'POST', u2.pathname + '/cancel' + u2.search);
  assert.match(cancel.headers.get('location'), /checkout=cancelled/);
  assert.equal((await req(local.base, 'GET', '/api/checkout/' + c2.json.orderId)).json.status, 'cancelled');
});

test('newsletter signup validates, stores, and is idempotent with the same response', async () => {
  const a = await req(local.base, 'POST', '/api/newsletter', { email: '  Fan@Example.com ' });
  const b = await req(local.base, 'POST', '/api/newsletter', { email: 'fan@example.com' });
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  assert.deepEqual(a.json, b.json);
  assert.equal(local.db.prepare('SELECT COUNT(*) AS n FROM newsletter_subscribers').get().n, 1);
  for (const email of ['nope', '', 42, 'a@b', 'x y@z.com']) {
    const r = await req(local.base, 'POST', '/api/newsletter', { email });
    assert.equal(r.status, 400); assert.equal(r.json.error.code, 'INVALID_EMAIL');
  }
  const token = local.db.prepare('SELECT unsubscribe_token FROM newsletter_subscribers').get().unsubscribe_token;
  const u = await req(local.base, 'POST', '/api/newsletter/unsubscribe', { token });
  assert.equal(u.status, 200);
  assert.equal(local.db.prepare('SELECT status FROM newsletter_subscribers').get().status, 'unsubscribed');
  await req(local.base, 'POST', '/api/newsletter', { email: 'fan@example.com' });
  assert.equal(local.db.prepare('SELECT status FROM newsletter_subscribers').get().status, 'subscribed');
  assert.equal((await req(local.base, 'POST', '/api/newsletter/unsubscribe', { token: 'bad' })).status, 404);
});

test('CORS allows configured localhost origins and rejects others', async () => {
  for (const o of ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173']) {
    const r = await req(local.base, 'OPTIONS', '/api/checkout', undefined, { Origin: o });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('access-control-allow-origin'), o);
  }
  const r = await req(local.base, 'GET', '/api/catalogue', undefined, { Origin: 'https://evil.example' });
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  const extra = await start({ CORS_ORIGINS: 'https://halcyon.example' });
  const e = await req(extra.base, 'GET', '/api/catalogue', undefined, { Origin: 'https://halcyon.example' });
  assert.equal(e.headers.get('access-control-allow-origin'), 'https://halcyon.example');
  await close(extra);
});

test('unknown route returns error shape', async () => {
  const r = await req(local.base, 'GET', '/api/nope');
  assert.equal(r.status, 404);
  assert.equal(r.json.error.code, 'NOT_FOUND');
});

test('live keys are rejected and never enable Stripe', async () => {
  for (const k of ['sk_live_abc', 'rk_live_abc']) {
    const a = await start({ STRIPE_SECRET_KEY: k });
    const h = await req(a.base, 'GET', '/api/health');
    assert.equal(h.json.payments.mode, 'local-test');
    assert.equal(h.json.payments.stripeKeyStatus, 'live-rejected');
    const c = await req(a.base, 'POST', '/api/checkout', { packId: 'single', flavourId: 'clear-skies' });
    assert.equal(c.status, 503);
    assert.equal(c.json.error.code, 'LIVE_KEY_REJECTED');
    await close(a);
  }
  const rk = await start({ STRIPE_SECRET_KEY: 'rk_test_abc' });
  assert.equal((await req(rk.base, 'GET', '/api/health')).json.payments.mode, 'local-test');
  await close(rk);
});

test('webhook signature verification', () => {
  const body = '{"id":"evt_1"}';
  const sig = signStripePayload(body, 'whsec_test');
  assert.equal(verifyStripeSignature(body, sig, 'whsec_test'), true);
  assert.equal(verifyStripeSignature(body + ' ', sig, 'whsec_test'), false);
  assert.equal(verifyStripeSignature(body, sig, 'whsec_other'), false);
  assert.equal(verifyStripeSignature(body, signStripePayload(body, 'whsec_test', 1000), 'whsec_test'), false, 'stale timestamp');
});

test('webhook endpoint: not configured, bad signature, paid idempotently', async () => {
  const off = await req(local.base, 'POST', '/api/webhooks/stripe', '{}');
  assert.equal(off.status, 503);

  // Fake Stripe API so the stripe-test path can be exercised without a real key or network.
  const fake = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', c => b += c); rq.on('end', () => {
      fake.lastBody = new URLSearchParams(b); fake.lastAuth = rq.headers.authorization;
      rs.writeHead(200, { 'Content-Type': 'application/json' });
      rs.end(JSON.stringify({ id: 'cs_test_fake123', url: 'https://checkout.stripe.com/c/pay/cs_test_fake123', livemode: false }));
    });
  });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  const a = await start({ STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: 'whsec_test', STRIPE_API_BASE: 'http://127.0.0.1:' + fake.address().port });
  try {
    let h = await req(a.base, 'GET', '/api/health');
    assert.equal(h.json.payments.mode, 'stripe-test');
    assert.equal(h.json.payments.stripeConnected, false, 'not connected until a call succeeds');
    const c = await req(a.base, 'POST', '/api/checkout', { items: [{ packId: 'twelve-pack', mix: [{ flavourId: 'clear-skies', cans: 4 }, { flavourId: 'low-static', cans: 8 }], quantity: 2 }] });
    assert.equal(c.status, 201);
    assert.equal(c.json.mode, 'stripe-test');
    assert.equal(c.json.stripeSessionId, 'cs_test_fake123');
    assert.equal(fake.lastAuth, 'Bearer sk_test_fake');
    assert.equal(fake.lastBody.get('mode'), 'payment');
    assert.equal(fake.lastBody.get('line_items[0][price_data][currency]'), 'eur');
    assert.equal(fake.lastBody.get('line_items[0][price_data][unit_amount]'), '2700');
    assert.equal(fake.lastBody.get('line_items[0][quantity]'), '2');
    assert.match(fake.lastBody.get('success_url'), /session_id=\{CHECKOUT_SESSION_ID\}/);
    h = await req(a.base, 'GET', '/api/health');
    assert.equal(h.json.payments.stripeConnected, true);

    const event = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_fake123', payment_status: 'paid', amount_total: 5400, livemode: false, metadata: { order_id: c.json.orderId } } } });
    const badSig = await req(a.base, 'POST', '/api/webhooks/stripe', event, { 'Stripe-Signature': 't=1,v1=00' });
    assert.equal(badSig.status, 400);
    const w1 = await req(a.base, 'POST', '/api/webhooks/stripe', event, { 'Stripe-Signature': signStripePayload(event, 'whsec_test') });
    assert.equal(w1.json.result, 'paid');
    const w2 = await req(a.base, 'POST', '/api/webhooks/stripe', event, { 'Stripe-Signature': signStripePayload(event, 'whsec_test') });
    assert.equal(w2.json.result, 'duplicate event');
    const event2 = event.replace('"evt_1"', '"evt_2"');
    const w3 = await req(a.base, 'POST', '/api/webhooks/stripe', event2, { 'Stripe-Signature': signStripePayload(event2, 'whsec_test') });
    assert.equal(w3.json.result, 'duplicate');
    const s = await req(a.base, 'GET', '/api/checkout/' + c.json.orderId);
    assert.equal(s.json.status, 'paid');
  } finally {
    await close(a);
    await new Promise(r => fake.close(r));
  }
});

test('priceOrder directly: mixed 12-pack with one entry is accepted as that flavour count', () => {
  const p = priceOrder({ items: [{ packId: 'twelve-pack', mix: [{ flavourId: 'low-static', cans: 12 }] }] });
  assert.equal(p.amountCents, 2700);
});
