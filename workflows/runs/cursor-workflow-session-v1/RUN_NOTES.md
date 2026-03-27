# Workflow Session Run Notes

- Run id: `cursor-workflow-session-v1`
- Host: `cursor`
- Support level: `generated`
- Evidence type: `semi-automated-host-run`
- Run status: `committed-real-session`
- Repo version: `0.1.0`

## Included workflows

- `release-evidence-check` · Run the public release proof loop before saying a pack or repo change is ready. / 在宣称 pack 或仓库改动 ready 之前，执行公开 release 证据闭环。

## Setup

- Host version / build: `Cursor Agent CLI 2026.03.25-933d5a6` in WSL Ubuntu, authenticated with login-backed tokens and executed with `--model auto`.
- Repo branch or snapshot: workspace snapshot at repository root `<repo-root>` (WSL mirror of the same repository root); no git branch metadata was used for this evidence run.
- Export path or surface used: `.cursor/rules/agent-foundry-workflow-release-evidence-check.mdc`

## Transcript / trace references

- Transcript file, screenshot bundle, or trace URL: `workflows/runs/cursor-workflow-session-v1/TRANSCRIPT.md`

## Observations

- What triggered correctly: the live Cursor Agent session loaded the generated Cursor workflow rule, inspected the generated Codex workflow skill, and executed the full `release-evidence-check` command chain successfully.
- What drifted or required manual steering: the successful run happened after pre-run environment fixes for WSL authentication, `python` availability, and shell-safe prompt handoff; the final evidence run itself completed without further command retries.
- Which files or outputs were produced: the workflow rule surface `.cursor/rules/agent-foundry-workflow-release-evidence-check.mdc` plus dry-run receipt paths `.agent-foundry/receipts/codex-engineering-workflow.json`, `.agent-foundry/receipts/cursor-product-design.json`, and `.agent-foundry/receipts/gemini-cli-skill-authoring.json`; benchmark reports were not refreshed in this session.

## Promotion gate

- All scaffold placeholders have been replaced for this committed run.
- This run is already promoted into `workflows/runs/` and can be cited as real host evidence.
