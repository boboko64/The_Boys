# Halcyon backend API

For Website Builder. Product catalogue, checkout (Stripe test mode, with a local test fallback), and newsletter signup.

- **Base URL (local):** `http://localhost:8788`
- **Format:** JSON in, JSON out (`Content-Type: application/json`). No authentication, no cookies.
- **Dependencies:** none. Node.js with built-in SQLite. Free.

## Payments mode right now

The running server is in **`local-test`** mode. **Stripe is NOT connected**, because no Stripe test key is configured.
`GET /api/health` always tells you the current mode. Check `payments.mode` and `payments.stripeConnected`.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` (also `/health`, `/api/status`) | Health and payments mode |
| GET | `/api/catalogue` (also `/api/catalog`, `/api/products`) | Flavours, packs, prices, limits |
| POST | `/api/checkout` | Create a checkout, returns `checkoutUrl` to redirect to |
| GET | `/api/checkout/{orderId}` | Order status for the success page |
| POST | `/api/webhooks/stripe` | Stripe webhook (server to server, not called by the site) |
| POST | `/api/newsletter` | Newsletter signup |
| GET/POST | `/api/newsletter/unsubscribe?token=...` | Optional unsubscribe by token |
| GET | `/local-checkout/{orderId}?token=...` | Local test checkout page (local-test mode only) |
| POST | `/local-checkout/{orderId}/complete` or `/cancel` | Buttons on that page |

## Error shape

Every error uses this shape:

```json
{ "error": { "code": "UNKNOWN_FLAVOUR", "message": "items[0].flavourId must be one of: clear-skies, low-static, pleasant-forecast.", "details": { "flavourId": "cola" } } }
```

`details` is optional. Codes: `INVALID_JSON`, `INVALID_BODY`, `INVALID_ITEMS`, `INVALID_ITEM`, `TOO_MANY_LINES`, `TOO_MANY_CANS`, `UNKNOWN_PACK`, `UNKNOWN_FLAVOUR`, `FLAVOUR_REQUIRED`, `AMBIGUOUS_FLAVOUR`, `MIX_NOT_ALLOWED`, `INVALID_MIX`, `MIX_MUST_TOTAL_12`, `INVALID_QUANTITY`, `INVALID_EMAIL`, `INVALID_REDIRECT_URL`, `REDIRECT_ORIGIN_NOT_ALLOWED`, `RATE_LIMITED` (429), `ORDER_NOT_FOUND`, `NOT_FOUND`, `BODY_TOO_LARGE` (413), `LIVE_KEY_REJECTED` (503), `PAYMENT_PROVIDER_ERROR` / `PAYMENT_PROVIDER_UNREACHABLE` (502), `WEBHOOK_NOT_CONFIGURED` (503), `INVALID_SIGNATURE`, `INTERNAL_ERROR` (500).

## GET /api/health

```json
{
  "ok": true,
  "service": "halcyon-backend",
  "time": "2026-12-18T13:45:00.000Z",
  "payments": {
    "mode": "local-test",
    "stripeConnected": false,
    "stripeTestKeyConfigured": false,
    "stripeKeyStatus": "absent",
    "stripeLastSuccessfulCallAt": null,
    "webhookSecretConfigured": false,
    "note": "Local test mode. NOT connected to Stripe. Checkout uses a local demo page served by this backend; no payment is taken."
  }
}
```

- `payments.mode`: `"stripe-test"` when `STRIPE_SECRET_KEY` starts with `sk_test_`, otherwise `"local-test"`.
- `payments.stripeConnected`: `true` only after a call to Stripe's API actually succeeded since the server started. It is `false` now.
- `stripeKeyStatus`: `absent`, `test`, `live-rejected` or `unrecognized`.

## GET /api/catalogue

```json
{
  "brand": "Halcyon",
  "currency": "eur",
  "priceNote": "Prices are in EUR cents, set by the server. Checkout ignores any price sent by the client.",
  "flavours": [
    { "id": "clear-skies", "name": "Clear Skies", "profile": "sparkling citrus", "description": "Sparkling citrus. Bright, the optimistic default.", "volumeMl": 330 },
    { "id": "low-static", "name": "Low Static", "profile": "sparkling cucumber and mint", "description": "Sparkling cucumber and mint. The quiet one.", "volumeMl": 330 },
    { "id": "pleasant-forecast", "name": "Pleasant Forecast", "profile": "sparkling stone fruit", "description": "Sparkling stone fruit. Soft, a little sweet, announced as good news.", "volumeMl": 330 }
  ],
  "packs": [
    { "id": "single", "name": "Single can", "cans": 1, "canVolumeMl": 330, "priceCents": 280, "priceFormatted": "€2.80",
      "flavourSelection": { "mode": "single", "fields": ["flavourId"], "allowsMixed": false, "description": "Choose exactly one flavour." } },
    { "id": "four-pack", "name": "4-pack", "cans": 4, "canVolumeMl": 330, "priceCents": 1000, "priceFormatted": "€10.00",
      "flavourSelection": { "mode": "single", "fields": ["flavourId"], "allowsMixed": false, "description": "Choose exactly one flavour for all 4 cans." } },
    { "id": "twelve-pack", "name": "12-pack", "cans": 12, "canVolumeMl": 330, "priceCents": 2700, "priceFormatted": "€27.00",
      "flavourSelection": { "mode": "single-or-mixed", "fields": ["flavourId", "mix"], "allowsMixed": true, "mixMustTotalCans": 12,
        "description": "Choose one flavour with flavourId, or send mix: [{ flavourId, cans }] with at least two flavours whose cans sum to 12." } }
  ],
  "limits": { "minQuantityPerLine": 1, "maxQuantityPerLine": 20, "maxLinesPerOrder": 10, "maxCansPerOrder": 240 }
}
```

Prices are per pack (per line unit), not per can. Display `priceFormatted` or format `priceCents / 100`.

## POST /api/checkout

Request, cart with several lines:

```json
{
  "items": [
    { "packId": "single", "flavourId": "clear-skies", "quantity": 2 },
    { "packId": "four-pack", "flavourId": "low-static" },
    { "packId": "twelve-pack", "mix": [ { "flavourId": "clear-skies", "cans": 6 }, { "flavourId": "pleasant-forecast", "cans": 6 } ] }
  ],
  "email": "optional@example.com",
  "successUrl": "http://localhost:5173/?checkout=success&order_id={ORDER_ID}",
  "cancelUrl": "http://localhost:5173/?checkout=cancelled&order_id={ORDER_ID}"
}
```

A single line can also be sent at the top level: `{ "packId": "four-pack", "flavourId": "low-static", "quantity": 1 }`.

Rules:
- `quantity` is optional, defaults to 1, whole number 1 to 20 per line. At most 10 lines and 240 cans per order.
- `single` and `four-pack`: `flavourId` is required. `mix` is rejected.
- `twelve-pack`: send `flavourId` (one flavour) **or** `mix`. In `mix`, each `cans` is a whole number 1 to 12, each flavour appears once, and the counts must sum to 12.
- Any price or amount in the request is ignored. The server prices every line from the catalogue.
- `email` is optional and pre-fills the email on Stripe Checkout.
- `successUrl` / `cancelUrl` are optional. `{ORDER_ID}` is replaced with the order id. Their origin must be an allowed origin (see CORS), otherwise `400 REDIRECT_ORIGIN_NOT_ALLOWED`. Defaults come from `CHECKOUT_SUCCESS_URL` / `CHECKOUT_CANCEL_URL`, or `FRONTEND_URL` + `/?checkout=success&order_id={ORDER_ID}` and `/?checkout=cancelled&order_id={ORDER_ID}`.

Response `201` in **local-test** mode (current):

```json
{
  "orderId": "ord_3f0c…",
  "mode": "local-test",
  "checkoutUrl": "http://localhost:8788/local-checkout/ord_3f0c…?token=…",
  "stripeSessionId": null,
  "amountCents": 4260,
  "currency": "eur",
  "items": [
    { "packId": "single", "packName": "Single can", "cans": 1, "quantity": 2, "mixed": false,
      "selection": [ { "flavourId": "clear-skies", "name": "Clear Skies" } ],
      "description": "Single can, Clear Skies", "unitAmountCents": 280, "lineTotalCents": 560 }
  ],
  "notice": "NOT connected to Stripe. This is a local test checkout page served by the Halcyon backend. No payment is taken."
}
```

Response `201` in **stripe-test** mode (only when an `sk_test_` key is configured):

```json
{
  "orderId": "ord_3f0c…",
  "mode": "stripe-test",
  "checkoutUrl": "https://checkout.stripe.com/c/pay/cs_test_…",
  "stripeSessionId": "cs_test_…",
  "amountCents": 4260,
  "currency": "eur",
  "items": [ "…same as above…" ],
  "notice": "Stripe test mode. Redirect the customer to checkoutUrl. Use Stripe test cards only."
}
```

### Checkout flow

1. The site calls `POST /api/checkout` with the cart.
2. The site redirects the browser with `window.location.href = response.checkoutUrl`. The same code works in both modes; only the destination differs.
3. **Stripe test mode:** the customer pays on Stripe's hosted page with a test card (for example `4242 4242 4242 4242`, any future date, any CVC). Stripe redirects to `successUrl` (Stripe also adds `session_id`) or `cancelUrl`. Stripe then calls `POST /api/webhooks/stripe`, which verifies the signature and marks the order `paid`.
4. **Local test mode:** `checkoutUrl` is a page served by this backend, clearly labelled "Not connected to Stripe". It lists the items and total and has two buttons: "Simulate successful payment" (marks the order `paid`, redirects to `successUrl`) and "Cancel" (marks it `cancelled`, redirects to `cancelUrl`). No card details, no Stripe, no money.
5. On the success page, read `order_id` from the query string and call `GET /api/checkout/{orderId}` to show the real status. Do not trust the redirect alone: in Stripe mode the webhook can arrive a moment after the redirect, so the status may briefly still be `pending`. Poll once or twice if needed.

## GET /api/checkout/{orderId}

```json
{
  "orderId": "ord_3f0c…",
  "mode": "local-test",
  "stripeConnected": false,
  "status": "paid",
  "amountCents": 4260,
  "currency": "eur",
  "items": [ "…" ],
  "createdAt": "2026-12-18T13:45:00.000Z",
  "completedAt": "2026-12-18T13:45:20.000Z"
}
```

`status`: `pending`, `paid`, `cancelled`, `expired`. The order id is random and unguessable. The response has no email or tokens. Unknown id: `404 ORDER_NOT_FOUND`.

## POST /api/webhooks/stripe

For Stripe only. Requires `STRIPE_WEBHOOK_SECRET`; without it the endpoint returns `503 WEBHOOK_NOT_CONFIGURED`. Verifies the `Stripe-Signature` header (HMAC-SHA256, 5 minute tolerance). Handles `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`. Live-mode events are ignored. Recording is idempotent: repeated events do not change a paid order. Local: `stripe listen --forward-to localhost:8788/api/webhooks/stripe`.

## POST /api/newsletter

Request: `{ "email": "fan@example.com" }`

Response `200`, the same for a new address and an address already on the list:

```json
{ "ok": true, "message": "You are on the list. Updates will be issued when there is something to issue." }
```

Emails are trimmed and lowercased before storing. Invalid email: `400 INVALID_EMAIL`. More than 10 signups per minute from one IP: `429 RATE_LIMITED`. No confirmation email is sent. Signing up again after unsubscribing re-subscribes the address.

Unsubscribe (optional): `POST /api/newsletter/unsubscribe` with `{ "token": "…" }`, or `GET /api/newsletter/unsubscribe?token=…` which returns a small HTML page. Tokens are stored per subscriber but never returned by the API, because no emails are sent.

## CORS

- Allowed by default: `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`, and the `FRONTEND_URL` origin.
- Add more with `CORS_ORIGINS`, comma-separated full origins, for example `CORS_ORIGINS=https://halcyon.example,https://www.halcyon.example`. Restart the server after changing it.
- Preflight `OPTIONS` is answered with 204. Allowed methods: GET, POST. Allowed request header: `Content-Type`.
- No cookies are used, so call `fetch` **without** `credentials: 'include'`.
- A deployed site on another origin (for example Vercel or Netlify) can only reach this backend if the backend is publicly reachable too, over HTTPS, and the site's origin is in `CORS_ORIGINS`. A page served over HTTPS cannot call `http://localhost:8788` from a visitor's browser. For a deployed demo, either host this backend somewhere public and set `PUBLIC_URL` to that address, or keep the demo local.

## Frontend example

```js
const API = 'http://localhost:8788';
const catalogue = await fetch(API + '/api/catalogue').then(r => r.json());

const res = await fetch(API + '/api/checkout', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ items: [{ packId: 'four-pack', flavourId: 'clear-skies', quantity: 1 }] }),
});
const data = await res.json();
if (!res.ok) { console.error(data.error.code, data.error.message); }
else { window.location.href = data.checkoutUrl; } // Stripe test page or local test page, depending on data.mode

await fetch(API + '/api/newsletter', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email }),
}).then(r => r.json());
```
