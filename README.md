# Agent Foundry

**New Era Agent Foundry Workflow** — a small operating layer for coding agents.

[简体中文](./README.zh-CN.md) · [Workflow](./workflows/new-era/COMMAND.md) · [Use it](./docs/INSTALL.md) · [Support](./docs/SUPPORT_MATRIX.md)

Read the context that matters, implement the requested change, and explain the result. Load a skill when the task needs it. Run acceptance work when requested or required by the project.

## Start with the workflow

1. Read the [new-era workflow](./workflows/new-era/COMMAND.md).
2. Adapt the short [project instruction example](./examples/codex/AGENTS.md) into the target project's instructions. Preserve its existing rules.
3. Add individual skills or a pack only when useful. Installing a pack makes capabilities available; it does not start a pipeline.

Reading this repository does not install anything or change a user's global Codex setup. The examples contain portable project guidance, not an export of a personal configuration directory.

## How work proceeds

| Request | Behavior |
|---|---|
| A clear change | Inspect the relevant files, implement within scope, summarize the result. |
| An unresolved product or design decision | Ask only questions that change the implementation or risk; continue independent work. |
| An actual error | Diagnose enough to remove the blocker. |
| Testing, review, acceptance, or delivery | Perform the relevant checks and report results and omissions. |
| Parallel work, a worktree, or a persistent plan | Use that capability when requested or required by project instructions. |
| Commit, push, merge, deployment, or external writes | Act within explicit authorization; preparing a change does not authorize publishing it. |

Applicable project checks remain binding. Reports distinguish changes made from behavior actually verified. Historical plans, skills, and previous runs do not silently add obligations to a new request.

## What changed from the earlier workflow

- The default is direct implementation rather than a mandatory planning, TDD, review, and release chain.
- The everyday engineering pack is smaller. Planning, worktrees, TDD, final verification, and delegation remain separate capabilities.
- Maintenance workflows no longer launch repository-wide doctors or generate evidence for every edit.
- GitHub validation is manually dispatched with one selected scope. It no longer rebuilds reports and runs every host export on each PR.
- Existing benchmark and session records describe the earlier workflow. They do not establish results for this revision.

## Use selected capabilities

Export just the workflow into an explicitly chosen project:

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

Or export an individual skill:

```bash
python scripts/install_pack.py --host codex --target /path/to/project --skill systematic-debugging
```

Both commands write to the selected project. Review [installation and upgrade behavior](./docs/INSTALL.md) before using them. No global settings, credentials, personal hooks, or MCP configuration are included.

## Repository map

| Location | Purpose |
|---|---|
| `workflows/new-era/` | Default operating contract, in English and Simplified Chinese. |
| `examples/codex/` | Short, neutral project instruction templates. |
| `skills/` | Focused capabilities selected by task. |
| `packs/` and `catalog/` | Optional bundles and host/export metadata. |
| `docs/` | Installation, harness boundaries, support, and historical evidence guidance. |
| `scripts/` | Explicitly invoked export and maintenance tools. |
| `benchmarks/` and `workflows/runs/` | Earlier evaluation assets and session records. |

## Public boundary

Publish reusable behavior and neutral examples. Exclude personal paths, private projects, account identifiers, credentials, authentication state, conversations, logs, and raw configuration files. Replacing a username alone does not sanitize a private export.

Support is described separately for direct installs, generated adapters, manual use, and planned hosts. See the [support matrix](./docs/SUPPORT_MATRIX.md); this branch makes no new claim of verified host compatibility or improved benchmark scores.

[Contribute](./CONTRIBUTING.md) · [Harness design](./docs/AGENT_HARNESS.md) · [Optional maintenance workflows](./docs/WORKFLOW_GLUE.md) · [Historical benchmarks](./docs/BENCHMARKS.md)
