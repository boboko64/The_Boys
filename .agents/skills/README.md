# Skills

Grok Build and agent tooling read skills from this directory.

Each skill is one folder containing a `SKILL.md`:

```
.agents/skills/<skill-name>/SKILL.md
```

`<skill-name>` is a stable slug: lowercase words separated by hyphens. The folder name is the skill's id. Put the skill's instructions only in that `SKILL.md`.

These skills are in this directory. The same folders are copied under `.grok/skills/` and `.claude/skills/`.

- `ab-testing`
- `ad-creative`
- `ads`
- `ai-seo`
- `analytics`
- `aso`
- `attribution`
- `brand-web-design`
- `churn-prevention`
- `co-marketing`
- `cold-email`
- `community-marketing`
- `competitor-profiling`
- `competitors`
- `content-strategy`
- `conversion-tracking`
- `copy-editing`
- `copywriting`
- `cro`
- `customer-research`
- `directory-submissions`
- `emails`
- `events`
- `free-tools`
- `image`
- `impeccable`
- `influencer-marketing`
- `launch`
- `lead-magnets`
- `link-building`
- `marketing-council`
- `marketing-ideas`
- `marketing-loops`
- `marketing-plan`
- `marketing-psychology`
- `offers`
- `onboarding`
- `paywalls`
- `popups`
- `pricing`
- `product-marketing`
- `programmatic-seo`
- `prospecting`
- `public-relations`
- `referrals`
- `reverse-engineer-marketing`
- `revops`
- `sales-enablement`
- `schema`
- `seo-audit`
- `signup`
- `site-architecture`
- `sms`
- `social`
- `video`

Add a skill by creating the folder and file above, then record it in `CHANGELOG.md` and set `snapshotDate` in `team.json`. Remove a skill by deleting its folder and recording that in the changelog the same way.
