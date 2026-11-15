# Workflow Glue Evidence

> Historical scope: this document describes the earlier workflow revision. Its scores, support claims, and launch copy have not been revalidated for the new-era refactor. See [the current workflow](../workflows/new-era/COMMAND.md).

[简体中文](./WORKFLOW_GLUE_EVIDENCE.zh-CN.md)

- Generated at: `2026-06-02T13:52:03Z`
- Repo version: `0.1.0`
- Workflow count: `4`
- Doctor status: `ok`
- Smoke-tested generated hosts: `5`
- Real session runs: `7`
- Successful real runs: `6`
- Blocked or failed real runs: `1`
- Mixed-result real runs: `0`
- Draft session runs: `0`

## Evidence scope

This page shows **workflow packaging dry-run smoke test** evidence: which hosts can receive generated workflow assets, where those assets land, and whether the doctor passes.

It is not a substitute for real production sessions, but it turns workflow glue from an internal capability into a public surface that is visible, regression-testable, and defensible.

Real session evidence here can include both **successful execution evidence** and **real blocked evidence**. The key is that host behavior was genuinely observed and recorded honestly, not imagined into a success.

## Verification summary

| Host | Workflow level | Adapter | Smoke test | Output target |
|---|---|---|---|---|
| `codex` | `generated` | `workflow-skill-export` | `ok` | `.codex/skills/agent-foundry-workflow-<workflow>` |
| `claude` | `generated` | `commands-markdown-export` | `ok` | `.claude/commands/agent-foundry` |
| `copilot` | `generated` | `custom-agent-export` | `ok` | `.github/agents` |
| `cursor` | `generated` | `workflow-rules-export` | `ok` | `.cursor/rules/agent-foundry-workflow-<workflow>.mdc` |
| `gemini-cli` | `generated` | `context-export` | `ok` | `.gemini/GEMINI.md` |
| `windsurf` | `planned` | `tbd` | `planned` | `n/a` |
| `jetbrains-copilot` | `planned` | `tbd` | `planned` | `n/a` |
| `cline-roo` | `planned` | `tbd` | `planned` | `n/a` |

## Smoke-tested generated hosts

### codex

- Adapter type: `workflow-skill-export`
- Export target: `.codex/skills/agent-foundry-workflow-<workflow>`
- Smoke test: `ok`
- Workflow count: `4`
- Notes: Generates workflow-specific Codex skills from `workflows/`, including `SKILL.md` and optional `agents/openai.yaml` metadata.

#### Sample exported paths

- `benchmark-refresh` → `.codex/skills/agent-foundry-workflow-benchmark-refresh` (generates `SKILL.md, agents/openai.yaml`)
- `agent-harness-maintenance` → `.codex/skills/agent-foundry-workflow-agent-harness-maintenance` (generates `SKILL.md, agents/openai.yaml`)
- `release-evidence-check` → `.codex/skills/agent-foundry-workflow-release-evidence-check` (generates `SKILL.md, agents/openai.yaml`)
- `skill-pack-maintenance` → `.codex/skills/agent-foundry-workflow-skill-pack-maintenance` (generates `SKILL.md, agents/openai.yaml`)

### claude

- Adapter type: `commands-markdown-export`
- Export target: `.claude/commands/agent-foundry`
- Smoke test: `ok`
- Workflow count: `4`
- Notes: Generates project slash commands from workflow assets into `.claude/commands/agent-foundry`.

#### Sample exported paths

- `benchmark-refresh` → `.claude/commands/agent-foundry/benchmark-refresh.md`
- `agent-harness-maintenance` → `.claude/commands/agent-foundry/agent-harness-maintenance.md`
- `release-evidence-check` → `.claude/commands/agent-foundry/release-evidence-check.md`
- `skill-pack-maintenance` → `.claude/commands/agent-foundry/skill-pack-maintenance.md`

### copilot

- Adapter type: `custom-agent-export`
- Export target: `.github/agents`
- Smoke test: `ok`
- Workflow count: `4`
- Notes: Generates reusable Copilot custom agent profiles from workflow assets into `.github/agents`.

#### Sample exported paths

- `benchmark-refresh` → `.github/agents/agent-foundry-benchmark-refresh.agent.md`
- `agent-harness-maintenance` → `.github/agents/agent-foundry-agent-harness-maintenance.agent.md`
- `release-evidence-check` → `.github/agents/agent-foundry-release-evidence-check.agent.md`
- `skill-pack-maintenance` → `.github/agents/agent-foundry-skill-pack-maintenance.agent.md`

### cursor

- Adapter type: `workflow-rules-export`
- Export target: `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`
- Smoke test: `ok`
- Workflow count: `4`
- Notes: Generates workflow-specific Cursor rules from `workflows/` into `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`.

#### Sample exported paths

- `benchmark-refresh` → `.cursor/rules/agent-foundry-workflow-benchmark-refresh.mdc`
- `agent-harness-maintenance` → `.cursor/rules/agent-foundry-workflow-agent-harness-maintenance.mdc`
- `release-evidence-check` → `.cursor/rules/agent-foundry-workflow-release-evidence-check.mdc`
- `skill-pack-maintenance` → `.cursor/rules/agent-foundry-workflow-skill-pack-maintenance.mdc`

### gemini-cli

- Adapter type: `context-export`
- Export target: `.gemini/GEMINI.md`
- Smoke test: `ok`
- Workflow count: `4`
- Notes: Exports workflow guidance into `.gemini/GEMINI.md` together with the selected skill context.

#### Sample exported paths

- `engineering-workflow` → `.gemini/GEMINI.md`

## Remaining hosts

- `windsurf` — `planned` — Workflow packaging is planned but not publicly implemented.
- `jetbrains-copilot` — `planned` — Workflow packaging is waiting for a stable public JetBrains agent pattern.
- `cline-roo` — `planned` — Workflow packaging is planned through a future export layer.

## Real session evidence

| Run | Host | Outcome | Evidence type | Workflows | Path |
|---|---|---|---|---|---|
| `codex-workflow-session-v1` | `codex` | `passed` | `manual-transcript-review` | `benchmark-refresh:passed` | `runs/codex-workflow-session-v1` |
| `codex-workflow-session-v2` | `codex` | `passed` | `manual-transcript-review` | `release-evidence-check:passed` | `runs/codex-workflow-session-v2` |
| `codex-workflow-session-v3` | `codex` | `passed` | `manual-transcript-review` | `skill-pack-maintenance:passed` | `runs/codex-workflow-session-v3` |
| `copilot-workflow-session-v1` | `copilot` | `failed` | `manual-transcript-review` | `release-evidence-check:failed` | `runs/copilot-workflow-session-v1` |
| `cursor-workflow-session-v1` | `cursor` | `passed` | `semi-automated-host-run` | `release-evidence-check:passed` | `runs/cursor-workflow-session-v1` |
| `cursor-workflow-session-v2` | `cursor` | `passed` | `semi-automated-host-run` | `benchmark-refresh:passed` | `runs/cursor-workflow-session-v2` |
| `cursor-workflow-session-v3` | `cursor` | `passed` | `semi-automated-host-run` | `skill-pack-maintenance:passed` | `runs/cursor-workflow-session-v3` |

## Draft session runs

No workflow draft runs yet.

## Next honest step

Scaffold a new draft run under `workflows/drafts/`, fill it from real host behavior, promote it into `workflows/runs/`, then regenerate this page.

- `python scripts/scaffold_workflow_session_run.py --run-id <next-run-id> --host <host> --workflow <workflow-id>`
- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id>`
- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id> --promote-target workflows/runs`
- `python scripts/build_workflow_glue_evidence_report.py`

- `docs/WORKFLOW_EVIDENCE_PLAYBOOK.md`

## Official references

- <https://developers.openai.com/codex/skills>
- <https://developers.openai.com/codex/guides/agents-md>
- <https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- <https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>
- <https://docs.cursor.com/en/context/rules>
- <https://github.com/google-gemini/gemini-cli>

## Regenerate

- `python scripts/workflow_glue_doctor.py`
- `python scripts/build_workflow_glue_evidence_report.py`
