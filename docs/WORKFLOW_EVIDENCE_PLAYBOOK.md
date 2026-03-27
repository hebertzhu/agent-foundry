# Workflow Evidence Playbook

[简体中文](./WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md)

## What this page is for

This page shows the honest path from **workflow packaging smoke evidence** to a **committed real-session workflow run**.

Use it when you want to strengthen the workflow glue story without pretending that dry-run exports are the same thing as real task execution.

## The rule

Do **not** put a run under `workflows/runs/` until the workflow result files reflect real host behavior.

Drafts belong under `workflows/drafts/`.

Committed real-session evidence belongs under `workflows/runs/`.

## Fastest path

Use this path when the workflow evidence page still lacks the **specific host / workflow / evidence type** you want to prove next.

Examples:

- you have no real run yet for a host you support
- a workflow has smoke evidence but no committed real-session proof
- you want to upgrade one host from `manual-transcript-review` to `semi-automated-host-run`

Then the lowest-friction move is:

1. scaffold a workflow session draft
2. fill it from real host behavior
3. validate it with the draft doctor
4. promote it into `workflows/runs/`
5. regenerate `WORKFLOW_GLUE_EVIDENCE`

## Scaffold a draft run

### Example: Codex draft for one workflow

```bash
python scripts/scaffold_workflow_session_run.py \
  --run-id codex-workflow-session-demo \
  --host codex \
  --workflow benchmark-refresh
```

### Example: Cursor semi-automated draft for all workflows

```bash
python scripts/scaffold_workflow_session_run.py \
  --run-id cursor-workflow-session-v1 \
  --host cursor \
  --evidence-type semi-automated-host-run \
  --all-workflows
```

This creates:

- `workflows/drafts/<run-id>/manifest.json`
- one workflow result file per selected workflow
- `workflows/drafts/<run-id>/RUN_NOTES.md`

## Fill the draft honestly

For each workflow result:

- capture a real task prompt excerpt
- record whether the workflow actually helped
- name the surface used (`SKILL.md`, slash command, rule, agent, or context file)
- capture the observed steps and resulting output paths
- sanitize local absolute paths, usernames, and machine-specific directories before committing public evidence
- keep raw host logs local when they contain machine-specific metadata; the public repo should keep a sanitized transcript instead
- keep ambiguity in bilingual notes instead of silently “rounding up”

Do not promote a draft just because the structure exists.

### Optional helper: update one workflow result without hand-editing JSON

```bash
python scripts/update_workflow_session_result.py \
  --run-dir workflows/drafts/codex-workflow-session-demo \
  --workflow-id benchmark-refresh \
  --result passed \
  --baseline-result failed \
  --task-prompt-excerpt-en "Refresh the benchmark evidence before release." \
  --task-prompt-excerpt-zh "发版前刷新 benchmark 证据。" \
  --asset-type generated-workflow-skill \
  --entry-path .codex/skills/agent-foundry-workflow-benchmark-refresh \
  --observed-step "Read workflow skill" \
  --observed-step "Run benchmark_doctor.py" \
  --output-path benchmarks/results/sample-manual-codex-scorecard.json \
  --notes-en "Codex used the generated workflow skill before refreshing evidence." \
  --notes-zh "Codex 在刷新证据前正确使用了生成式 workflow skill。"
```

## Validate and promote

```bash
python scripts/draft_workflow_session_doctor.py \
  --draft-dir workflows/drafts/<run-id>

python scripts/draft_workflow_session_doctor.py \
  --draft-dir workflows/drafts/<run-id> \
  --promote-target workflows/runs
```

## Regenerate the public workflow evidence page

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

## Validate before claiming progress

```bash
python scripts/release_doctor.py
python scripts/maintenance_doctor.py --changed-host codex
```

## Recommended order

1. Commit one **Codex** real-session run
2. Commit one **first-class** non-Codex host run (`claude` or `copilot`)
3. Add one **generated** host run (`cursor` or `gemini-cli`)
4. Move one run from `manual-transcript-review` to `semi-automated-host-run`

That is usually the cleanest path from “exportable and smoke-tested” to “workflow glue is publicly proven.”
