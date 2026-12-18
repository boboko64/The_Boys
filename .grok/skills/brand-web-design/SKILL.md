---
name: brand-web-design
description: Use when creating or changing any web page in this repo (web/index.html workspace UI, generated brand sites, prompts in packs/brand.py that shape design) so it looks designed, not AI-generated. Applies the brand archetype rules and the anti-vibecoding checks the fleet already enforces.
paths: web/**, packs/brand.py, packs/design_rules.md, runs/**/site/**
---

# Brand web design

The fleet already has researched design rules. This skill makes you (the coding agent) follow the same rules
when you edit pages by hand, so the workspace UI and the generated sites look like one product.

Source of truth: `packs/design_rules.md` (rules + sources) and `DESIGN_RULES` / `ARCHETYPES` / `SLOP_CHECKS`
in `packs/brand.py`. Read them before a design change. If you change a rule, change it in both places.

## Before you write markup

1. Name the archetype (see the table in `packs/design_rules.md`). For the workspace UI use **sage**: clean,
   strict type, blue and grey, evidence on screen. For a brand site use the archetype in its `brand.json`.
2. Write down the palette as three colours (dominant, secondary, one accent) and two fonts (a distinctive
   heading face, a readable body face). Every colour and font on the page comes from that list.
3. Decide what the first screen must show. Brand site: the product, its price, what you get, one action.
   Workspace UI: the client brief, which agent is working now, and the deliverables.

## Rules

- Colour 60-30-10. Saturated colour only on actions and the active state. Tinted dark text, tinted light
  background, never #000 on #fff. Body contrast at least 4.5:1.
- Type scale 14/16/18/24/30/36/48/60px, body line-height 1.5-1.7, headings 1.1-1.25, sentence case.
- Spacing scale 4/8/12/16/24/32/48/64/96px. Group with whitespace, not cards inside cards.
- Layout: no centred hero plus three identical icon cards. Use 60/40 splits, lists, a board, a quote.
  Left-align body text.
- Radius by role (inputs 4-6px, cards 8-12px, pills full). Quiet shadows: `0 1px 3px rgba(0,0,0,.1)`.
- Motion 150-250ms on transform and opacity only. No `transition: all`, no bounce or pulse.
- Copy: specific nouns and numbers. Buttons say what happens ("Call support", "Approve name"), never
  "Learn more" or "Get started". No emoji as icons, no lorem ipsum, no filler words (seamless, leverage,
  empower, unlock, elevate).
- Never: purple or indigo defaults, purple-to-blue gradients, gradient text, glassmorphism, neon glow,
  Inter/Roboto/system-ui as the only font.
- Accessibility: real `<button>` and `<a>`, visible focus ring, `alt` on every image, works at 375px wide.

## Workspace UI (Imploa-style shared workspace)

- Top: the client brief card (idea, client name, deadline) and a status line ("Legal agent is drafting terms").
- Middle: one card per agent (Identity, Design, Web, Legal, Growth, Support) with state: waiting, working,
  needs you, done. Colour only the "working" and "needs you" states.
- Right or bottom: deliverables as links (live site, Stripe link, legal pages, social plan, support line).
- Readable from the back of a room: body at least 18px on the projector, high contrast, no tiny grey text.

## Check before you finish

Run the same lint the fleet uses on the page you changed; score must be 3 or less:

```bash
python -c "from packs.brand import lint_design; print(lint_design(open('web/index.html', encoding='utf-8').read()))"
```

Then open the page at 375px and at full width and look at it. Fix what the lint finds and anything that breaks
the rules above.
