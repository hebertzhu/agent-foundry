# Agent Foundry

Build better agents with reusable skills, workflow glue, install packs, and benchmarks.

A cross-host, benchmarkable skill system for AI IDEs and CLIs.

![Hosts](https://img.shields.io/badge/hosts-cross--host-black)
![Benchmarks](https://img.shields.io/badge/benchmarks-evidence--driven-blue)
![Docs](https://img.shields.io/badge/docs-bilingual-green)
![Status](https://img.shields.io/badge/status-public--ready-success)

[简体中文](./README.zh-CN.md) · [Install](./docs/INSTALL.md) · [Support Matrix](./docs/SUPPORT_MATRIX.md) · [Benchmark Evidence](./docs/BENCHMARK_EVIDENCE.md)

Agent Foundry turns scattered prompts and one-off workflows into a reusable public system for AI IDEs and CLIs.

It helps you build agents that are easier to:

- trigger
- reuse
- install
- evaluate
- improve over time

## Start here

- [Install a pack](./docs/INSTALL.md)
- [Check support levels](./docs/SUPPORT_MATRIX.md)
- [Review benchmark evidence](./docs/BENCHMARK_EVIDENCE.md)
- [Maintain an agent harness](./docs/AGENT_HARNESS.md)

## Why it exists

Most skill collections stop at “more prompts”.

Agent Foundry goes further with:

- **Reusable skills** for repeatable capability
- **Workflow glue** for multi-step execution
- **Install packs** for host-specific setup
- **Benchmark evidence** for measurable quality
- **Upgradeable structure** for long-term maintenance

## What you can use today

Current implemented hosts:

- **First-class install hosts**: `Codex`, `Claude Code`, `GitHub Copilot`
- **Generated adapter hosts**: `Cursor`, `Gemini CLI`

Current public product surfaces:

- `skills/`
- `packs/`
- `workflows/`
- `benchmarks/`
- `docs/`

The public agent harness model is documented in [`docs/AGENT_HARNESS.md`](./docs/AGENT_HARNESS.md). Use it when converting root instructions, skills, hooks, tool configuration, custom agents, or local workflow habits into portable public assets.

Current public-ready packs include:

- `engineering-workflow`
- `product-design`
- `context-systems`
- `release-quality`
- `platform-apps`
- `backend-ai-apps`
- `docs-data-core`
- `docs-media`
- `automation-and-testing`
- `deploy-ops`
- `knowledge-ops`
- `security-quality`
- `skill-authoring`

## Who this is for

- people building reusable agent workflows
- teams managing cross-host agent setup
- developers who want measurable skill quality
- maintainers who care about install and upgrade safety

## What this is not

- not a private prompt dump
- not a host-specific hack collection
- not a claim that every planned adapter is implemented
- not a benchmark story without evidence files

It does **not** publish private habits, private repo conventions, personal prompts, or private project context.

## Repository layout

```text
agent-foundry/
├── skills/                 # public-ready core skills
├── packs/                  # installable pack manifests
├── catalog/                # full abstraction map and host metadata
├── benchmarks/             # evidence-oriented routing and workflow cases
├── workflows/              # reusable repo-native workflow glue assets
├── docs/                   # bilingual product docs
└── scripts/                # install, maintenance, benchmark tooling
```

## Support model

Implemented hosts today:

- **First-class install hosts**: Codex, Claude Code, GitHub Copilot coding agent / CLI
- **Generated adapter hosts**: Cursor, Gemini CLI

Planned hosts:

- Windsurf
- JetBrains + Copilot agent workflows
- Cline / Roo Code style prompt systems

See the full matrix in [`docs/SUPPORT_MATRIX.md`](./docs/SUPPORT_MATRIX.md).

## Versioning

- Repo version lives in `VERSION`
- Stable pack versions are tracked in `release/release-manifest.json`
- Release history lives in `CHANGELOG.md` with a Simplified Chinese mirror in `CHANGELOG.zh-CN.md`
- Release readiness is checked by `scripts/release_doctor.py`

## Quick start

### Install a pack for Codex

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project
```

### Export workflow glue for Claude Code

```bash
python scripts/install_pack.py --host claude --pack engineering-workflow --target /path/to/project --include-workflows
```

### Export workflow glue for Codex

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --include-workflows
```

### Export workflow glue for Cursor

```bash
python scripts/install_pack.py --host cursor --pack engineering-workflow --target /path/to/project --include-workflows
```

### Export workflow glue for Gemini CLI

```bash
python scripts/install_pack.py --host gemini-cli --pack engineering-workflow --target /path/to/project --include-workflows
```

### Generate a benchmark report

```bash
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.md
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.zh-CN.md --language zh-CN
```

### Refresh the simulated benchmark surface

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

### Validate benchmark assets and aggregate a sample run

```bash
python scripts/benchmark_doctor.py
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
python scripts/build_benchmark_evidence_report.py --json-output benchmarks/results/evidence-index.json --md-output docs/BENCHMARK_EVIDENCE.md --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

### Scaffold the next real host run

```bash
python scripts/scaffold_benchmark_run.py --run-id <next-run-id> --host <host> --suite core-routing-bilingual --suite engineering-workflow
```

### Check release readiness

```bash
python scripts/release_doctor.py
```

### Build workflow glue evidence

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

### Maintain portable agent harness assets

```bash
python scripts/install_pack.py --list-workflows
python scripts/workflow_glue_doctor.py
```

### Scaffold the next real workflow session draft

```bash
python scripts/scaffold_workflow_session_run.py --run-id <next-run-id> --host <host> --workflow <workflow-id>
python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<next-run-id>
```

### Roll back a successful install

```bash
python scripts/rollback_install.py --target /path/to/project --host codex --pack engineering-workflow
```

### Run maintenance doctor

```bash
python scripts/maintenance_doctor.py --changed-skill planning-with-files --changed-skill using-git-worktrees
```

## Public evidence model

This project treats benchmark evidence as a product feature, not an afterthought.

We recommend every meaningful change to answer:

- Did routing improve?
- Did misfires decrease?
- Did bilingual prompts stay aligned?
- Did host adapters remain valid?

## Community standard

We want Agent Foundry to become **more useful**, **more measurable**, and **more reusable** as more developers use it.

That means:

- contributions must improve measurable quality
- packs must remain reusable
- adapters must be explicit about support level
- private context should never leak into public assets

## Source inspirations

This repo is informed by the current public ecosystem, including:

- [obra/superpowers](https://github.com/obra/superpowers)
- [anthropics/skills](https://github.com/anthropics/skills)
- [GitHub Copilot Agent Skills docs](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills)
- [Cursor Rules docs](https://docs.cursor.com/en/context/rules)
- [OpenAI Codex CLI getting started](https://help.openai.com/en/articles/11096431-openai-codex-ci-getting-started)
- [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli)

## Next steps

- widen public-ready skills coverage
- add more benchmark datasets
- strengthen generated adapters
- publish reusable release scorecards
- turn community feedback into measurable improvements
