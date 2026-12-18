# The Boys

**Say a brand name. Get a brand.** The Boys is a team of AI agents built on Grok. You tell the Head Bot one thing, such as "a sparkling drink called Static". The team then builds the brand identity, logo and vector art, a live website, a backend with payments, a social media launch plan, and a voice support agent on [Mazed](https://www.mazed.ai) that phones your customers.

You don't need a terminal, design skills or copywriting skills. You talk to one bot, and it runs the other six.

## Finished demo

A guided run for **Halcyon**, a canned sparkling drink, is in [`demo/`](demo/README.md). Start with [`demo/README.md`](demo/README.md). It links the brand proposal, the logo and label files, the site, the local backend, the Mazed support script, and the launch-campaign draft.

**Live site:** [halcyon-b4bc.apps.grok.bot](https://halcyon-b4bc.apps.grok.bot), deployed by the Website Builder. The pack buttons open Stripe test checkouts, and no live payment is taken. The Mazed voice agent runs the support script and calls the customer.

## How the team works

```mermaid
flowchart LR
    U([You: brand name + product]) --> H[Head Bot]
    H -->|name, product, creative freedom| B[Brand identity manager]
    B -->|colours, voice, audience, pricing| V[Vector and logo designer]
    B --> W[Website Builder]
    B --> D[Backend Developer]
    B --> M[Mazed customer support]
    W & D & S -->|facts| M
    V <-->|asset sizes and formats| W
    D -->|checkout link| W
    V -->|assets| S[Social media and marketing agent]
    B --> S
    M -->|call script| Z[(Mazed voice agent)]
    Z -.->|calls the customer| C([Customer])
    W & D & S & Z --> H
    H -->|one summary with every link| U
```

1. **Head Bot** asks how much creative freedom the team has: full, guided or strict. It then briefs every bot and reports back in one summary.
2. **Brand identity manager** decides the brand first. Nothing else starts until it's done.
3. **In parallel:** the Vector and logo designer draws the logo and art in code (no AI images), the Website Builder fills the site template, the Backend Developer sets up Stripe and Supabase on free tiers, and the **Mazed customer support** bot gathers their facts for the voice agent.
4. **Social media and marketing agent** turns the brand and its assets into a launch campaign.

## Mazed voice support

The Mazed customer support bot starts the moment the brand identity exists, without waiting for the website. It collects what the other agents produce (brand voice, products, prices, shipping, checkout) and answers customer questions from those facts only, so the voice agent can't make up an ingredient or a refund policy. It handles orders, ingredients, allergens and returns.

Mazed doesn't take inbound calls yet, so the agent calls the customer instead. In the demo, the Mazed agent phones the presenter's number and answers questions in the new brand's voice.

## The site templates

There are two, and demo mode picks one from the product:

| Template | For | Hero |
| --- | --- | --- |
| [`site/index.html`](site/index.html) | Canned or bottled drinks | A 3D can you can drag to turn, wrapped in the brand's label |
| [`site/brand.html`](site/brand.html) | Any other product or service | Full screen: the brand name as a giant dot matrix that flies into place on load and scatters under the pointer |

Preview either one without a bot: `site/index.html?name=Static` or `site/brand.html?name=Travely&kind=travel%20planner`.

The general template's `BRAND` block takes `name`, `kind`, `tagline`, `palette`, up to 3 `offer` items, `price`, `cta`, `ctaUrl`, up to 4 `faq` items and `logo`. Empty fields fall back to copy derived from the name and kind. It passes Impeccable's detector with no findings and scores 0 on the brand-web-design lint.

### Drink template

[`site/index.html`](site/index.html) is one self-contained file with no build step. The hero is a real 3D can (Three.js): a metal body you can drag to turn, wrapped in the brand's label. The flavor list uses code-drawn SVG cans, which also stand in for the 3D can if WebGL is unavailable. This is what makes the live demo fast. The Website Builder doesn't design from scratch. It fills one `BRAND` block, and everything else follows from it.

- **Demo mode (a few minutes instead of 30):** tell the Head Bot "demo mode". The Website Builder skips design and only sets `name`, `logo` and `label` in the template. `label` is the Vector designer's can artwork (2:1, centre faces front); if it's empty, a label is drawn from the name. The palette, can art, batch number and copy are derived from the name. To preview without any bot, open `site/index.html?name=Static`.
- **Full run:** the Website Builder pastes the Brand identity manager's output into the `BRAND` block at the top of the file: `name`, `tagline`, `palette`, up to 3 `flavors` with colours, `price`, `checkoutUrl` (the Stripe payment link from the Backend Developer), `supportUrl` (Mazed) and `logo` (the Vector designer's SVG).

The design follows [`brand-web-design`](.cursor/skills/brand-web-design/SKILL.md): a 60-30-10 colour split, a strict type scale, left-aligned 60/40 layouts, no purple gradients, no glassmorphism, no emoji icons and no "Get started" buttons. It scores 1 ("clean") on that skill's vibe-coding lint and works at 375 px wide.

## What's in the repo

| Path | What it is |
| --- | --- |
| [`demo/`](demo/README.md) | Halcyon, the finished guided run, with a guide for judges |
| [`bots/`](bots/) | Each bot's role, word for word as it runs in Grok |
| [`team.json`](team.json) | The same roster in machine-readable form |
| [`site/index.html`](site/index.html), [`site/brand.html`](site/brand.html) | The demo site templates the Website Builder fills: drinks, and everything else |
| [`.cursor/skills/brand-web-design/`](.cursor/skills/brand-web-design/SKILL.md) | Design rules every page must pass |
| `.agents/skills/`, `.grok/skills/` | Marketing skills used by the marketing agents ([coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills), pinned in `skills-lock.json`) |
| [`CHANGELOG.md`](CHANGELOG.md) | Snapshot history |

Nothing in this repository is a secret. Do not add tokens, internal ids or hosted-bot configuration.

## Roster

| Bot | Slug | File |
| --- | --- | --- |
| Head Bot | `head-bot` | [bots/head-bot.md](bots/head-bot.md) |
| Brand identity manager | `brand-identity-manager` | [bots/brand-identity-manager.md](bots/brand-identity-manager.md) |
| Website Builder | `website-builder` | [bots/website-builder.md](bots/website-builder.md) |
| Backend Developer | `backend-developer` | [bots/backend-developer.md](bots/backend-developer.md) |
| Vector and logo designer | `vector-and-logo-designer` | [bots/vector-and-logo-designer.md](bots/vector-and-logo-designer.md) |
| social media and marketing agent | `social-media-and-marketing-agent` | [bots/social-media-and-marketing-agent.md](bots/social-media-and-marketing-agent.md) |
| Mazed customer support | `mazed-customer-support` | [bots/mazed-customer-support.md](bots/mazed-customer-support.md) |

The table order matches the `bots` array in `team.json`. The Vector and logo designer's role still names the "marketing strategist", which is the old name of the Brand identity manager. That sentence is kept exactly as it runs in Grok.

## How to update

When a live description, the roster, or the skill set changes, drop the new snapshot in as follows.

### Change a bot's description or display name

1. Replace the role paragraph in `bots/<slug>.md`. Keep the wording identical to the live description.
2. Put that same string in the matching `role` field in `team.json`. If the display name changed, update `name` in both places.
3. Set `snapshotDate` in `team.json` to the date of this update (`YYYY-MM-DD`).
4. Add a dated entry to [`CHANGELOG.md`](CHANGELOG.md) naming the slug.

Leave `slug` alone when the display name changes. The slug is the filename and the stable id. Do not reuse a slug after a bot is removed.

### Add a bot

1. Choose a new slug: lowercase words separated by hyphens.
2. Add `bots/<slug>.md` with the same headings as the other bot files.
3. Append an object to the `bots` array in `team.json` with `name`, `slug`, and `role`.
4. Set `snapshotDate` and add a changelog entry.

### Remove a bot

1. Delete `bots/<slug>.md`.
2. Remove that object from the `bots` array in `team.json`.
3. Set `snapshotDate` and add a changelog entry. Leave the slug unused.

### Add or remove a skill

There are no custom skills in this snapshot. Skills live under [`.agents/skills/`](.agents/skills/README.md), separate from bot files. Add or remove a skill folder, set `snapshotDate`, and note it in the changelog.

## Files

| Path | Purpose |
| --- | --- |
| `team.json` | Manifest. `schemaVersion` is `1`. `snapshotDate` is the date the manifest matches the live team. Each bot has `name`, `slug`, and `role`. |
| `bots/` | One markdown file per bot. The role paragraph matches that bot's `role` in `team.json`. |
| `.agents/skills/` | Skill folders read by Grok Build and agent tooling. Each skill is `.agents/skills/<skill-name>/SKILL.md`. |
| `CHANGELOG.md` | History of snapshots. Dates match `snapshotDate`. |
