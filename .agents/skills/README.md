# Skills

Grok Build and agent tooling read skills from this directory.

Each skill is one folder containing a `SKILL.md`:

```
.agents/skills/<skill-name>/SKILL.md
```

`<skill-name>` is a stable slug: lowercase words separated by hyphens. The folder name is the skill's id. Put the skill's instructions only in that `SKILL.md`.

This snapshot has no custom skills. Add one by creating the folder and file above, then record it in `CHANGELOG.md` and set `snapshotDate` in `team.json`. Remove a skill by deleting its folder and recording that in the changelog the same way.
