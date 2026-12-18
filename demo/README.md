# Halcyon demo

Guided-freedom run for **Halcyon**, a canned sparkling drink. The Head Bot chose the name. The team then wrote the brand, drew the logo and labels in code, built the site, a local catalogue and checkout, a Mazed support draft, and a launch-campaign draft.

Creative freedom for this run was **guided**: the brand file proposes the big choices, and the later briefs tell the other bots to stay inside that proposal.

Open the published pages first, then the brand file, then the can.

![Published Halcyon homepage on a carbon ground](halcyon/brief/screenshots/halcyon-publish-desktop-hero.png)

![Earlier Halcyon homepage on a porcelain ground](halcyon/brief/screenshots/halcyon-desktop-hero.png)

![Clear Skies can, from the mockup renders](halcyon/mockup/hero-clear-skies.jpg)

## Read this before the folders

- **The live site is private.** Website Builder reported [https://halcyon-b4bc.apps.grok.bot](https://halcyon-b4bc.apps.grok.bot). Fetching that URL without signing in returns a sign-in page.
- **The published site is the darker poster.** Files are in [`halcyon/site-publish/`](halcyon/site-publish/). The brand proposal specifies a porcelain ground. [`halcyon/site/`](halcyon/site/) follows that. [`halcyon/site-dark/`](halcyon/site-dark/) and `site-publish/` use a carbon ground. The briefs do not record a user approval of the darker layout.
- **Buy buttons open Stripe test checkout.** The published packs use payment links from the Stripe test sandbox "Cursor hackathon sandbox": [single can, €2.80](https://buy.stripe.com/test_9B69AM7Je6B07FK82NbMQ02), [4-pack, €10.00](https://buy.stripe.com/test_00w14g2oU3oO2lqerbbMQ00), [12-pack, €27.00](https://buy.stripe.com/test_14A3cofbGe3sf8c4QBbMQ01). No live payment is taken. Stripe Tax is not enabled. The backend's own checkout is still local-test and takes no payment until a Stripe test key is set.
- **Prices are proposed.** Single 330 ml can €2.80, 4-pack €10.00, 12-pack €27.00. The identity file marks them as suggested retail.
- **The Mazed file is a draft.** Nothing in [`halcyon/support/mazed-voice-agent.md`](halcyon/support/mazed-voice-agent.md) was configured on Mazed. No phone number was deployed and no call was placed.
- **The campaign is a draft.** [`halcyon/marketing/launch-campaign.md`](halcyon/marketing/launch-campaign.md) was not published or posted.
- **No store, shipping, or ingredient claims.** The support draft says those facts are not in the brand files.

Paths inside the original files that start with `/workspace/demo/halcyon/` are this folder: `demo/halcyon/`.

## What each bot produced

| Bot | Output | Where to look |
| --- | --- | --- |
| Head Bot | The request, and a brief for every other bot | [`briefs/head-bot-request.md`](halcyon/briefs/head-bot-request.md), [`briefs/`](halcyon/briefs/) |
| Brand identity manager | Proposal: voice, audience, palette, three flavours, proposed prices | [`brand-identity/proposal.md`](halcyon/brand-identity/proposal.md) |
| Vector and logo designer | Logo, marks, three can labels, pattern, social image, asset list | [`assets/README.md`](halcyon/assets/README.md), [`assets/contact-sheet.png`](halcyon/assets/contact-sheet.png) |
| Website Builder | Three static sites, plus screenshots and the asset agreement | [`site-publish/`](halcyon/site-publish/), [`brief/screenshots/`](halcyon/brief/screenshots/), [`brief/asset-agreement.md`](halcyon/brief/asset-agreement.md) |
| Backend Developer | Catalogue, local checkout, newsletter. No npm dependencies | [`backend/README.md`](halcyon/backend/README.md), [`backend/API.md`](halcyon/backend/API.md) |
| Mazed customer support | Voice prompt, greeting, prices, and a 10-question FAQ | [`support/mazed-voice-agent.md`](halcyon/support/mazed-voice-agent.md) |
| Social media and marketing agent | Tagline, SEO title and description, five launch posts | [`marketing/launch-campaign.md`](halcyon/marketing/launch-campaign.md) |

The identity file is still titled a proposal and ends with choices listed as open for approval. The briefs for the other bots say the user approved that proposal.

Tagline used on the site, the social image, and the campaign draft: **Sparkling calm, issued daily.**

Flavours, from the proposal:

| Flavour | Drink | Label ground |
| --- | --- | --- |
| Clear Skies | Sparkling citrus | Porcelain `#F3F0E8` |
| Low Static | Sparkling cucumber and mint | Carbon `#1A1A18` |
| Pleasant Forecast | Sparkling stone fruit | Signal yellow `#F0C21A` |

Palette for the whole brand: Porcelain `#F3F0E8`, Carbon `#1A1A18`, Signal yellow `#F0C21A`. Logos and labels are SVG drawn in Node, with PNG exports. No AI-generated images.

## Sites

All three are static HTML, CSS, and JavaScript. No build step. Legal pages (`privacy.html`, `terms.html`, `imprint.html`) are placeholders.

| Folder | What it is |
| --- | --- |
| [`site-publish/`](halcyon/site-publish/index.html) | Published pages. Darker poster on carbon. This is the folder named in the marketing brief, and the one behind the private URL above. |
| [`site-dark/`](halcyon/site-dark/index.html) | The darker poster before a small stacking fix. `site-publish/css/site.css` adds a `z-index` so the hero text sits above the can. |
| [`site/`](halcyon/site/index.html) | Porcelain ground, matching the proposal. Header logo is the colour lockup. |

Screenshots, so the pages can be judged without a server:

| Screenshot | Page |
| --- | --- |
| [Publish, desktop hero](halcyon/brief/screenshots/halcyon-publish-desktop-hero.png) | `site-publish/` |
| [Publish, mobile hero](halcyon/brief/screenshots/halcyon-publish-mobile-hero.png) | `site-publish/` |
| [Dark, desktop full page](halcyon/brief/screenshots/halcyon-dark-desktop-full.png) | `site-dark/` |
| [Dark, desktop hero](halcyon/brief/screenshots/halcyon-dark-desktop-hero.png) | `site-dark/` |
| [Dark, mobile hero](halcyon/brief/screenshots/halcyon-dark-mobile-hero.png) | `site-dark/` |
| [Porcelain, desktop hero](halcyon/brief/screenshots/halcyon-desktop-hero.png) | `site/` |
| [Porcelain, desktop full page](halcyon/brief/screenshots/halcyon-desktop-full.png) | `site/` |
| [Porcelain, flavours](halcyon/brief/screenshots/halcyon-desktop-flavours.png) | `site/` |
| [Porcelain, where to buy](halcyon/brief/screenshots/halcyon-desktop-buy.png) | `site/` |
| [Porcelain, mobile hero](halcyon/brief/screenshots/halcyon-mobile-hero.png) | `site/` |
| [Porcelain, mobile 375 px](halcyon/brief/screenshots/halcyon-mobile-375.png) | `site/` |
| [Porcelain, mobile buy](halcyon/brief/screenshots/halcyon-mobile-buy.png) | `site/` |

To preview the published site from the repo root:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory demo/halcyon/site-publish
```

Open `http://127.0.0.1:5173`. Swap `site-publish` for `site` or `site-dark` to see the other versions. Use port `3000`, `5173`, or `4173` if you also run the API. Those are the origins the backend allows.

The page calls `http://localhost:8788` for the catalogue and the newsletter. If that API is down, the page keeps the proposed prices. Pack buttons do not use that API. Each one opens a Stripe test payment link: a single can, a 4-pack, or a 12-pack. Stripe still asks for a flavour on its page. The flavour chosen on the Halcyon page is sent as `client_reference_id` when the browser allows it. Checkout opens even when that reference is missing. A page served over HTTPS cannot call `http://localhost:8788`.

## Backend

[`halcyon/backend/README.md`](halcyon/backend/README.md) is the runbook. [`API.md`](halcyon/backend/API.md) is the reference the site was written against.

```bash
cd demo/halcyon/backend
npm start
```

Node.js 22.13 or newer. No `npm install`. The server listens on `http://localhost:8788` and creates `data/halcyon.sqlite` locally. That database is gitignored. Copy `.env.example` to `.env` only on your own machine. Leave `STRIPE_SECRET_KEY` empty to stay in local-test mode. The code rejects live Stripe keys.

`GET /api/health` reports `mode: "local-test"` until a Stripe test key is configured. It was not configured for this demo.

## Logo, labels, and cans

The asset list, sizes, and the logo concept are in [`assets/README.md`](halcyon/assets/README.md). Useful files:

- [Contact sheet](halcyon/assets/contact-sheet.png) shows the set on one page.
- [Colour logo](halcyon/assets/logo-colour.svg) for a porcelain ground. [Reversed colour logo](halcyon/assets/logo-colour-reversed.svg) for carbon.
- Labels: [Clear Skies](halcyon/assets/label-clear-skies.svg), [Low Static](halcyon/assets/label-low-static.svg), [Pleasant Forecast](halcyon/assets/label-pleasant-forecast.svg). PNG exports sit beside the SVGs.
- [Social image](halcyon/assets/og.png), 1200×630.

Can renders are in [`mockup/`](halcyon/mockup/):

| File | What it is |
| --- | --- |
| [hero-clear-skies.jpg](halcyon/mockup/hero-clear-skies.jpg) | Clear Skies on the can |
| [hero-low-static.jpg](halcyon/mockup/hero-low-static.jpg) | Low Static on the can |
| [hero-pleasant-forecast.jpg](halcyon/mockup/hero-pleasant-forecast.jpg) | Pleasant Forecast on the can |
| [can-mockup-stock.jpg](halcyon/mockup/can-mockup-stock.jpg) | Unlabelled stock can |
| `hero-*-preview.jpg` | Smaller previews of the three labelled cans |

The four large JPEGs above are 1800×1350. They were resized to 1800 px on the long side so they could be stored here. The heroes inside each site folder (`assets/hero-*.jpg`) are separate files at 2000×1500, and those are what the pages show.

The cans were composited from an ls.graphics Can Mockup. The license allows use of the mockup and forbids reselling or redistributing the PSD source, so the PSD is not in this repo. [`brief/asset-agreement.md`](halcyon/brief/asset-agreement.md) records the sizes the two design bots agreed, including the 1759×2127 label artboard.

Rebuild notes for the vector files are at the bottom of [`assets/README.md`](halcyon/assets/README.md). The scripts need `fontkit` and `@resvg/resvg-js` installed locally. The finished SVG and PNG files are already in `assets/`.

## Briefs worth opening

- [`briefs/head-bot-request.md`](halcyon/briefs/head-bot-request.md) is the original ask: guided freedom, one-page site, code-drawn art, Stripe test checkout, a Mazed draft, five posts.
- [`brand-identity/brief.md`](halcyon/brand-identity/brief.md) is the same text as [`briefs/brand-identity-manager.md`](halcyon/briefs/brand-identity-manager.md).
- [`brief/`](halcyon/brief/) is the Website Builder packet: a copy of the proposal, the asset agreement, design-rule notes, and the screenshots. [`brief/proposal.md`](halcyon/brief/proposal.md) matches [`brand-identity/proposal.md`](halcyon/brand-identity/proposal.md).

## Left out on purpose

- **`site-assets/`.** It was a duplicate of the image files already inside `site/assets/`, `site-dark/assets/`, and `site-publish/assets/`. The site folders also include the self-hosted Barlow fonts. The asset agreement still mentions `site-assets/` as the web copies. Those copies are the hero, logo, label, and icon files in each site's `assets/` directory.
- **`assets/src/node_modules`.** It was a broken symlink to a path on the machine that built the logos. It is not here. Install `fontkit` and `@resvg/resvg-js` in `assets/src/` if you regenerate the art.
- **`backend/data/server.log`.** A local run log, not a product file.
- **Secrets, `.env`, and databases.** None were included. `.env.example` has empty Stripe fields. SQLite files are gitignored.
- **The ls.graphics PSD** (`Can Mockup.psd`) and its zip. The mockup license says not to redistribute the source. The JPEG renders and the flat label art are the files to review.
