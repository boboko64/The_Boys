# Halcyon

One-page marketing site for Halcyon, a canned sparkling drink. Static HTML, CSS, and JavaScript. No build step, no analytics, no cookies.

## Preview

Serve the folder on a port the local API allows (`3000`, `5173`, or `4173`):

```bash
python3 -m http.server 5173 --bind 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Files

- `index.html` — hero, manifesto, flavours, where to buy, questions, footer
- `privacy.html`, `terms.html`, `imprint.html` — placeholder legal pages
- `css/site.css` — layout and type
- `js/config.js` — API base URL
- `js/site.js` — catalogue, checkout, newsletter, order status
- `assets/` — logos, cans, labels, favicon, social image, fonts

## Asset slots

| File | Use |
| --- | --- |
| `assets/hero-clear-skies.jpg` | Main hero. Clear Skies label on the can. |
| `assets/hero-low-static.jpg` | Larger can in the flavours spread. |
| `assets/hero-pleasant-forecast.jpg` | Smaller can in the flavours spread. |
| `assets/logo-colour.svg` | Colour logo for a porcelain ground. Yellow sun, carbon wordmark. Not used while the page ground is carbon. |
| `assets/logo-colour-reversed.svg` | Header and footer logo on carbon. Yellow sun, porcelain wordmark. |
| `assets/logo.svg`, `assets/logo-reversed.svg` | Mono logos. Horizon is knocked out. Not used in the header. |
| `assets/mark-colour.svg` | Sun mark alone. Not placed on the page; the colour logo already includes it. |
| `assets/favicon.svg`, `favicon-32.png`, `favicon-16.png`, `apple-touch-icon.png` | Icons. |
| `assets/og.png` | Social image, 1200×630. |
| `assets/label-clear-skies.png`, `label-low-static.png`, `label-pleasant-forecast.png` | Flat label art. Kept for a later swap. Not shown on the page, so the cans stay the pictures. |
| `assets/pattern.svg` | Seamless tile. Not applied. It should not compete with the can. |
| `assets/fonts/` | Self-hosted Barlow and Barlow Condensed (SIL Open Font License, see `OFL.txt`). |

Replace a hero file in place if the photograph changes. The page does not crop over the flavour name; the image is shown in full.

## Backend

`js/config.js` sets `window.HALCYON_API`:

```js
window.HALCYON_API = {
  baseUrl: "http://localhost:8788",
  cataloguePath: "/api/catalogue",
  checkoutPath: "/api/checkout",
  newsletterPath: "/api/newsletter",
  healthPath: "/api/health"
}
```

Order status is `checkoutPath` plus `/{orderId}`.

- `GET /api/catalogue` fills flavours and prices. If it fails, the page keeps the proposed prices: single €2.80, 4-pack €10.00, 12-pack €27.00.
- `POST /api/checkout` sends pack and flavour only. It does not send a price. The browser then opens `checkoutUrl`.
- A 12-pack is one `flavourId`, or a `mix` of at least two flavours whose cans add up to 12.
- `POST /api/newsletter` sends `{ "email": "..." }`.
- A return to `?checkout=success&order_id=...` or `cancelled` loads `GET /api/checkout/{orderId}` and shows that status. The return link alone is not treated as a completed order.
- Requests do not use cookies.
- If `payments.mode` is `local-test`, or `payments.stripeConnected` is false, the buy action and the confirmation say it is a local demo checkout and that no payment is taken.
- An empty `baseUrl` only shows the packs. It does not report an order or a signup.
- A page on HTTPS cannot call `http://localhost:8788`. The catalogue falls back to the proposed prices. Ordering and signup say they are only available in the local demo.

Set `baseUrl` to a public HTTPS API, and allow this site's origin on that API, before a deployed page can take a demo order.
