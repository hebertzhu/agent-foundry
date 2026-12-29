# Agent Foundry

[简体中文](README.zh-CN.md) · [Try the workflow](workflows/agent-foundry/SKILL.md) · [Install or upgrade](docs/INSTALL.md) · [Supported layouts](docs/SUPPORT_MATRIX.md)

A project workflow for coding agents. Give an agent a clear stopping point, the relevant skills and a way to check the result. Start with a short project agreement, or export a complete skill folder to Codex, Claude Code, GitHub Copilot, Cursor or Gemini CLI.

> **Try this request**
>
> “The report hides zero totals. Reproduce it, fix it and check that blank cells still stay blank. Leave the change uncommitted.”

The [debugging example](workflows/agent-foundry/references/debug.md) shows what to look for. Ask for a diagnosis only and the workflow stops before editing. Ask for a review and the result starts with findings and their impact.

## Try it in a minute

**Without installing anything**, read the [project agreement](examples/codex/AGENTS.md) and adapt the relevant lines to your existing instructions. The [full workflow](workflows/agent-foundry/SKILL.md) includes examples for delivery, debugging, review, research and handoff.

**With Python 3.11+**, run the self-contained demo. It previews a project export, installs it twice, checks the result and rolls it back inside a temporary directory. It uses only the standard library.

```bash
git clone https://github.com/hebertzhu/agent-foundry.git
cd agent-foundry
python scripts/demo.py
```

**To use it in a project**, replace `../my-project` with the intended project directory. Inspect the preview, then remove `--dry-run` to write the files.

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --dry-run
```

The Codex export creates `.agents/skills/agent-foundry/SKILL.md` with its references and metadata. It leaves your `AGENTS.md`, global configuration, hooks and credentials alone. Select the installed skill in a compatible client or use the project agreement directly.

## Choose what to add

| Goal | Start here |
|---|---|
| Deliver a change | [Implementation](workflows/agent-foundry/references/delivery.md) · [Debugging](workflows/agent-foundry/references/debug.md) |
| Review a patch without changing it | [Review example](workflows/agent-foundry/references/review.md) |
| Compare options or resume a task | [Research](workflows/agent-foundry/references/research.md) · [Handoff](workflows/agent-foundry/references/handoff.md) |
| Maintain skills and project rules | [Maintenance workflow](workflows/agent-harness-maintenance/SKILL.md) |
| Check a deliverable before publishing | [Release assessment](workflows/release-evidence-check/SKILL.md) |

There are **64 skills in 13 optional packs**. The [engineering pack](packs/engineering-workflow/manifest.json) covers exploration, debugging, review and verification. Install as little as one skill. Git operations, deployment and other external changes remain subject to authorization.

```bash
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --host claude --target ../my-project --skill systematic-debugging --dry-run
```

Browse the [pack guide](docs/PACKS.md) or the [machine-readable catalog](catalog/skills-catalog.json). Some specialist helpers require separate tools or service access.

## Moving from 0.1

Version **0.2.0** uses complete project skill directories for all five export targets. Read the [migration table](docs/INSTALL.md#moving-from-01) before replacing old exports. Existing installations remain untouched until you act on a specific project. Each write gets its own receipt. Rollback checks for local edits first.

## What is tested

```bash
python scripts/catalog.py
python -m unittest discover -s tests
```

[CI](https://github.com/hebertzhu/agent-foundry/actions/workflows/validate-agent-foundry.yml) checks packaging, upgrades, rollback, fixtures and documentation. [Twelve bilingual scenarios](docs/BENCHMARKS.md) cover agent behavior separately. File tests alone cannot establish whether a client will select a skill or how a model will answer.

[Changes](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)
