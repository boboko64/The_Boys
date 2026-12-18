// Configuration from environment variables. Free defaults; no external accounts required.
import fs from 'node:fs';

const stripSlash = (s) => String(s).replace(/\/+$/, '');

export function loadConfig(env = process.env, { loadEnvFile = true } = {}) {
  if (loadEnvFile) {
    const p = new URL('../.env', import.meta.url).pathname;
    if (fs.existsSync(p) && typeof process.loadEnvFile === 'function') {
      const before = { ...process.env };
      process.loadEnvFile(p);
      // Real environment variables win over .env.
      for (const [k, v] of Object.entries(before)) process.env[k] = v;
      env = process.env;
    }
  }
  const port = Number(env.PORT || 8788);
  const stripeSecretKey = (env.STRIPE_SECRET_KEY || '').trim();
  const liveKey = /^(sk|rk)_live_/.test(stripeSecretKey);
  const testKey = stripeSecretKey.startsWith('sk_test_');
  let paymentsMode = 'local-test';
  let keyStatus = 'absent';
  if (liveKey) keyStatus = 'live-rejected';
  else if (testKey) { keyStatus = 'test'; paymentsMode = 'stripe-test'; }
  else if (stripeSecretKey) keyStatus = 'unrecognized';
  const publicUrl = stripSlash(env.PUBLIC_URL || 'http://localhost:' + port);
  const frontendUrl = stripSlash(env.FRONTEND_URL || 'http://localhost:5173');
  const defaultOrigins = [
    'http://localhost:3000', 'http://127.0.0.1:3000',
    'http://localhost:5173', 'http://127.0.0.1:5173',
    'http://localhost:4173', 'http://127.0.0.1:4173',
    frontendUrl,
  ];
  const extra = (env.CORS_ORIGINS || '').split(',').map(s => stripSlash(s.trim())).filter(Boolean);
  return {
    port,
    host: env.HOST || '0.0.0.0',
    databasePath: env.DATABASE_PATH || new URL('../data/halcyon.sqlite', import.meta.url).pathname,
    publicUrl,
    frontendUrl,
    successUrl: env.CHECKOUT_SUCCESS_URL || frontendUrl + '/?checkout=success&order_id={ORDER_ID}',
    cancelUrl: env.CHECKOUT_CANCEL_URL || frontendUrl + '/?checkout=cancelled&order_id={ORDER_ID}',
    corsOrigins: [...new Set([...defaultOrigins.map(stripSlash), ...extra])],
    stripeSecretKey: testKey ? stripeSecretKey : '',
    stripeWebhookSecret: (env.STRIPE_WEBHOOK_SECRET || '').trim(),
    stripeApiBase: stripSlash(env.STRIPE_API_BASE || 'https://api.stripe.com'),
    paymentsMode,
    keyStatus,
    liveKey,
  };
}
