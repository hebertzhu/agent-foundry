# Workflow Session Run Notes

- Run id: `cursor-workflow-session-v2`
- Host: `cursor`
- Support level: `generated`
- Evidence type: `semi-automated-host-run`
- Run status: `committed-real-session`
- Repo version: `0.1.0`

## Included workflows

- `benchmark-refresh` · Refresh benchmark evidence from committed run manifests and regenerate reports. / 从已提交的 run manifests 刷新 benchmark 证据并重生成报告。

## Setup

- Host version / build: `Cursor Agent CLI 2026.03.25-933d5a6` in WSL Ubuntu, authenticated with login-backed tokens and executed with `--model auto`.
- Repo branch or snapshot: workspace snapshot at repository root `<repo-root>` (WSL mirror of the same repository root); no git branch metadata was used for this evidence run.
- Export path or surface used: `.cursor/rules/agent-foundry-workflow-benchmark-refresh.mdc`

## Transcript / trace references

- Transcript file, screenshot bundle, or trace URL: `workflows/runs/cursor-workflow-session-v2/TRANSCRIPT.md`

## Observations

- What triggered correctly: the live Cursor Agent session loaded the generated Cursor benchmark workflow rule, inspected the generated benchmark workflow skill, and executed the full `benchmark-refresh` command chain successfully.
- What drifted or required manual steering: the successful run relied on the preconfigured WSL Cursor environment from the previous setup work, but this benchmark session itself completed without needing retries or corrective command patches.
- Which files or outputs were produced: `benchmarks/results/sample-manual-codex-scorecard.json` and `benchmarks/results/sample-manual-codex-report.md` were rewritten at `2026-03-27 12:38` local time; the public repo keeps the sanitized transcript as the shareable evidence artifact.

## Promotion gate

- All scaffold placeholders have been replaced for this committed run.
- This run is already promoted into `workflows/runs/` and can be cited as real host evidence.
