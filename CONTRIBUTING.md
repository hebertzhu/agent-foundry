# Contributing to Agent Foundry

[简体中文](CONTRIBUTING.zh-CN.md)

Start with a concrete task, a nearby request that should behave differently and an observable result. Include only reusable examples cleared for publication. Preserve existing licenses. Keep credentials, private instructions, raw conversations and project-specific paths out of contributions.

## Where to edit

- Add a skill in `skills/<name>/SKILL.md`. Use lowercase words joined by hyphens. Match the folder with a plain `name` and a single JSON-quoted `description` on one line each. Keep optional resources beside the entry. See [a small example](skills/systematic-debugging/SKILL.md).
- Edit membership in `packs/<name>/manifest.json`. Edit a workflow in `workflows/<name>/` and its listing in [the workflow catalog](catalog/workflows.json).
- For a new client layout, cite the project-level directory in [the host catalog](catalog/hosts.json), add a round-trip test and update both [support tables](docs/SUPPORT_MATRIX.md).
- Add or revise a [scenario](benchmarks/scenarios.json) for a new behavior boundary. Keep English and Simplified Chinese prompts equivalent. Report observed outcomes separately.

## Before submitting

Run the relevant commands from the repository root with Python 3.11 or newer.

```bash
python scripts/catalog.py --write
python -m unittest discover -s tests
python scripts/demo.py
```

Commit the regenerated indexes alongside source changes. Describe the actual checks and any migration impact. Do not include private receipts, backups or observations. See [the project instructions](AGENTS.md) for scope.
