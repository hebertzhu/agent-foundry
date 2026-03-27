# Benchmark Playbook

[简体中文](./BENCHMARK_PLAYBOOK.zh-CN.md)

## What this page is for

This page shows the honest path from the current benchmark snapshot to the **next committed benchmark run** you actually want to prove.

Use it when you want to move from the current evidence snapshot to the next maturity level without pretending draft data is real evidence.

## The rule

Do **not** put a draft run under `benchmarks/runs/` until the suite result files reflect real host output.

Drafts belong under `benchmarks/drafts/`.

Committed evidence belongs under `benchmarks/runs/`.

## Fastest path to the next maturity level

Use this path when the current evidence snapshot still lacks the **specific host / suite / evidence class** you want next.

Examples:

- you still need a second implemented host
- you still need workflow-suite coverage
- you want to upgrade one host from `manual-transcript-review` to `semi-automated-host-run`

Then the lowest-friction move is:

1. scaffold a real draft run
2. fill it from real host behavior
3. move it into `benchmarks/runs/`
4. regenerate scorecards and evidence docs

## Scaffold a draft run

### Example: Claude manual run with routing + workflow coverage

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id claude-manual-routing-demo \
  --host claude \
  --suite core-routing-bilingual \
  --suite engineering-workflow
```

### Example: Copilot draft run for one pack

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id copilot-product-design-demo \
  --host copilot \
  --pack product-design
```

### Example: Cursor semi-automated draft run

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id cursor-semi-auto-routing-demo \
  --host cursor \
  --benchmark-type semi-automated-host-run \
  --suite core-routing-bilingual \
  --suite engineering-workflow
```

This creates:

- `benchmarks/drafts/<run-id>/manifest.json`
- one suite result file per selected suite
- `benchmarks/drafts/<run-id>/RUN_NOTES.md`

## Fill the draft honestly

For each case:

- run the prompt in the target host
- record `passed`, `failed`, `partial`, or `not-run`
- record baseline honestly, or keep `unknown`
- explain ambiguity in bilingual notes

Do not upgrade a draft into committed evidence just because the structure is complete.

### Optional helper: update one case without hand-editing JSON

```bash
python scripts/update_benchmark_case.py \
  --run-dir benchmarks/drafts/claude-manual-routing-demo \
  --suite-id core-routing-bilingual \
  --case-id route-zh-01 \
  --result passed \
  --baseline-result failed \
  --observed-skill planning-with-files \
  --observed-pack engineering-workflow \
  --notes-en "Claude selected planning-with-files before execution." \
  --notes-zh "Claude 在执行前正确选择了 planning-with-files。"
```

## Move draft to committed evidence

After the draft reflects real execution:

1. check the draft readiness
2. promote it into `benchmarks/runs/`
3. keep `RUN_NOTES.md` if it helps explain the method
4. regenerate the public evidence outputs

```bash
python scripts/draft_benchmark_doctor.py \
  --draft-dir benchmarks/drafts/<run-id>

python scripts/draft_benchmark_doctor.py \
  --draft-dir benchmarks/drafts/<run-id> \
  --promote-target benchmarks/runs
```

## Regenerate reports

```bash
python scripts/aggregate_benchmark_runs.py \
  --manifest benchmarks/runs/sample-manual-codex/manifest.json \
  --manifest benchmarks/runs/<run-id>/manifest.json \
  --output benchmarks/results/<run-id>-scorecard.json

python scripts/build_benchmark_report.py \
  --input benchmarks/results/<run-id>-scorecard.json \
  --output benchmarks/results/<run-id>-report.md

python scripts/build_benchmark_evidence_report.py \
  --json-output benchmarks/results/evidence-index.json \
  --md-output docs/BENCHMARK_EVIDENCE.md \
  --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

## Validate before claiming progress

```bash
python scripts/benchmark_doctor.py
python scripts/release_doctor.py
```

## Recommended order for climbing maturity

1. Add one more **implemented first-class** host run: `claude` or `copilot`
2. Cover at least one **workflow** suite
3. Promote one run from `manual-transcript-review` to `semi-automated-host-run`
4. Add one **generated** host run: `cursor` or `gemini-cli`

That path is usually the fastest route from `bronze` toward `silver`, then toward `gold`.
