# Changelog

Dates match `snapshotDate` in `team.json`.

## 2026-12-18

First snapshot of the Grok Bot team.

Roster:

- `head-bot` — Head Bot
- `brand-identity-manager` — Brand identity manager (formerly called Marketing Strategist)
- `website-builder` — Website Builder
- `backend-developer` — Backend Developer
- `vector-and-logo-designer` — Vector and logo designer
- `social-media-and-marketing-agent` — social media and marketing agent

Updates:

- Restored `brand-web-design`. `.cursor/skills/brand-web-design/SKILL.md` contained only `404: Not Found`. It is now the skill from `boboko64/Hackathon-agents` at `.agents/skills/brand-web-design/SKILL.md` (frontmatter name `brand-web-design`). The same `SKILL.md` is at `.agents/skills/brand-web-design/SKILL.md`, `.grok/skills/brand-web-design/SKILL.md`, and `.claude/skills/brand-web-design/SKILL.md`. The source folder has no companion files.
- Set the `head-bot` `role` in `team.json` to the role paragraph in `bots/head-bot.md`. The other five bot roles already matched their `bots/<slug>.md` files.
- `.agents/skills/README.md` lists the skills in that directory.

## 2026-12-18 (demo template)

- Added `site/index.html`, a one-file site template the Website Builder fills from a `BRAND` block, or from `?name=` alone.
- `website-builder`: the role now starts from the template.
- README: added the pitch, a team diagram and the Mazed voice support section.
- Added `mazed-customer-support`, the Mazed customer support bot.
- `site/index.html`: the hero can is now 3D (Three.js) and takes the Vector designer's label through `BRAND.label`. `website-builder` demo mode sets `label` too.

## 2026-12-18 (Halcyon demo)

- Added `demo/halcyon/`, the guided run for Halcyon, a canned sparkling drink.
- Added [`demo/README.md`](demo/README.md) so a judge can find each bot's output.
- Root README links to that demo. The team explanation is unchanged.

## 2026-12-18 (Halcyon Stripe test links)

- The published pack buttons open Stripe test payment links. No live payment is taken.
- The on-page note says checkout uses Stripe test mode.

## 2026-12-18 (Halcyon cleanup)

- Removed `demo/halcyon/site/` and `demo/halcyon/site-dark/` and their screenshots. `site-publish/` is the one Halcyon site, live at halcyon-b4bc.apps.grok.bot.
- The live site is public, and the Mazed agent is configured and calls the customer. README, `demo/README.md` and the support file now say so.

## 2026-12-18 (general template)

- Added `site/brand.html`, a site template for any product or service with an interactive dot-field hero. Checked with Impeccable (no findings) and the brand-web-design lint (score 0).
- `website-builder`: demo mode picks `site/index.html` for drinks and `site/brand.html` for everything else.

## 2026-12-18 (one template)

- Removed the drink template. `site/brand.html` is now `site/index.html`, the only template.
- `website-builder`: demo mode sets `name`, `kind` and `logo` in `site/index.html`.
