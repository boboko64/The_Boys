# Halcyon backend

Product catalogue, checkout, and newsletter signup for the Halcyon canned sparkling drink. Node.js with built-in SQLite (`node:sqlite`). Zero npm dependencies, no external accounts, free.

**Payments right now: `local-test`. Stripe test checkout is NOT connected**, because no Stripe test key is configured. Checkout returns a local test page served by this backend, clearly labelled "Not connected to Stripe".

## Run

```bash
cd /workspace/demo/halcyon/backend
npm start          # http://localhost:8788
npm run dev        # with --watch
npm test           # automated tests
```

No `npm install` needed. Requires Node.js 22.13+ (built and tested on Node 24). Optional settings: copy `.env.example` to `.env`. Real environment variables override `.env`.

Data is stored in `data/halcyon.sqlite` (orders, webhook events, newsletter subscribers).

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8788` | Listen port |
| `HOST` | `0.0.0.0` | Listen address |
| `PUBLIC_URL` | `http://localhost:8788` | Public URL of this backend, used for local checkout links |
| `FRONTEND_URL` | `http://localhost:5173` | Frontend origin for default redirects and CORS |
| `CORS_ORIGINS` | empty | Extra allowed browser origins, comma-separated |
| `CHECKOUT_SUCCESS_URL` / `CHECKOUT_CANCEL_URL` | `FRONTEND_URL/?checkout=success|cancelled&order_id={ORDER_ID}` | Default redirects |
| `STRIPE_SECRET_KEY` | empty | Stripe **test** secret key (`sk_test_…`). Empty means local-test. Live keys (`sk_live_`, `rk_live_`) are rejected and checkout returns 503. Other key types are ignored. |
| `STRIPE_WEBHOOK_SECRET` | empty | Webhook signing secret. Without it the webhook returns 503. |
| `DATABASE_PATH` | `data/halcyon.sqlite` | SQLite file |

## Enabling Stripe test mode later

1. Put a Stripe **test** secret key in the environment or `.env`: `STRIPE_SECRET_KEY=sk_test_…`. Never use a live key.
2. Optionally set `STRIPE_WEBHOOK_SECRET` from `stripe listen --forward-to localhost:8788/api/webhooks/stripe` or a dashboard test webhook endpoint.
3. Restart. `GET /api/health` shows `mode: "stripe-test"`. `stripeConnected` turns `true` only after a checkout session was successfully created at Stripe.

The backend creates Stripe Checkout Sessions through Stripe's REST API with inline `price_data` (currency `eur`, `mode=payment`), so no Stripe Price IDs or SDK are needed.

## Try it

```bash
curl -s localhost:8788/api/health
curl -s localhost:8788/api/catalogue
curl -s -X POST localhost:8788/api/newsletter -H 'Content-Type: application/json' -d '{"email":"fan@example.com"}'
curl -s -X POST localhost:8788/api/checkout -H 'Content-Type: application/json'   -d '{"items":[{"packId":"twelve-pack","mix":[{"flavourId":"clear-skies","cans":6},{"flavourId":"low-static","cans":6}]}]}'
```

Open the returned `checkoutUrl` in a browser to see the local test checkout.

## Files

- `src/server.js` start, `src/app.js` HTTP routes and CORS, `src/config.js` settings and key checks
- `src/catalogue.js` flavours, packs, prices, limits
- `src/checkout.js` order validation, server-side pricing, Stripe session creation
- `src/webhooks.js` Stripe signature verification and event handling
- `src/db.js` SQLite schema and queries, `src/pages.js` local checkout page
- `test/api.test.js` tests, `API.md` API reference for Website Builder

## Limits and notes

- Quantity 1 to 20 per line, at most 10 lines and 240 cans per order.
- No shipping, tax, stock, fulfilment, or order emails.
- Newsletter rate limit is in memory and resets on restart.
- Prices are the proposed brand prices.
