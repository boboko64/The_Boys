# The Boys

Versioned snapshot of the Grok Bot team. The current snapshot date is **2026-12-18**, recorded as `snapshotDate` in [`team.json`](team.json).

Each bot's live description is copied exactly, in two places that must stay identical:

- [`team.json`](team.json) is the machine-readable manifest (`name`, `slug`, `role`, plus the snapshot date).
- [`bots/<slug>.md`](bots/) is the same role text, one file per bot, so a wording change shows up as a diff against that file.

Nothing in this repository is a secret. Do not add tokens, internal ids, or hosted-bot configuration.

## Roster

The table order matches the `bots` array in `team.json`.

| Bot | Slug | File |
| --- | --- | --- |
| Head Bot | `head-bot` | [bots/head-bot.md](bots/head-bot.md) |
| Brand identity manager | `brand-identity-manager` | [bots/brand-identity-manager.md](bots/brand-identity-manager.md) |
| Website Builder | `website-builder` | [bots/website-builder.md](bots/website-builder.md) |
| Backend Developer | `backend-developer` | [bots/backend-developer.md](bots/backend-developer.md) |
| Vector and logo designer | `vector-and-logo-designer` | [bots/vector-and-logo-designer.md](bots/vector-and-logo-designer.md) |
| social media and marketing agent | `social-media-and-marketing-agent` | [bots/social-media-and-marketing-agent.md](bots/social-media-and-marketing-agent.md) |

## Names that still say Marketing Strategist

**Brand identity manager** was formerly called Marketing Strategist. Two descriptions still use the old name, and this snapshot keeps those sentences exact:

- Head Bot still lists "Marketing Strategist" as a teammate, and still routes marketing plans, content, SEO, and campaigns to that name.
- Vector and logo designer still says it takes information from the "marketing strategist".

Both refer to the bot now named Brand identity manager (`brand-identity-manager`). Change those sentences only when the live bot descriptions change.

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
