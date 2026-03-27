# Workflow Session Run Notes

- Run id: `copilot-workflow-session-v1`
- Host: `copilot`
- Support level: `generated`
- Evidence type: `manual-transcript-review`
- Run status: `committed-real-session`
- Repo version: `0.1.0`

## Included workflows

- `release-evidence-check` · Run the public release proof loop before saying a pack or repo change is ready. / 在宣称 pack 或仓库改动 ready 之前，执行公开 release 证据闭环。

## Setup

- Host version / build: `GitHub Copilot CLI installed via npm on 2026-03-27; exact host backend build was not exposed in CLI output.`
- Repo branch or snapshot: `Workspace snapshot at <repo-root> on 2026-03-27.`
- Export path or surface used: `.github/agents/agent-foundry-release-evidence-check.agent.md`

## Transcript / trace references

- Transcript file, screenshot bundle, or trace URL: `workflows/runs/copilot-workflow-session-v1/TRANSCRIPT.md`

## Observations

- What triggered correctly: `release-evidence-check` exported a workflow-specific Copilot agent profile, the generated `.agent.md` file was readable, and a live `copilot -p` request reached the host and produced structured policy output.
- What drifted or required manual steering: The live Copilot request was denied by policy before workflow execution, so this run captures a real environment blocker instead of a successful execution path.
- Which files or outputs were produced: `.github/agents/agent-foundry-release-evidence-check.agent.md`, `.agent-foundry/receipts/copilot-ad-hoc-export.json`

## Consistency notes

- All scaffold placeholders are removed.
- The workflow result file must continue to reflect observed host behavior and keep transcript/output paths aligned with the promoted location.
