# Benchmark Runs

[简体中文](./BENCHMARK_RUNS.zh-CN.md)

## What this adds

`docs/BENCHMARKS.md` explains **what** to measure. This document explains **how** to turn a host run into reusable benchmark evidence.

## Evidence levels

Use one of these labels in a run manifest:

1. **Illustrative example**: schema or reporting example only
2. **Manual transcript review**: a human reviewed the host output and marked each case
3. **Semi-automated host run**: host execution is scripted, but scoring still includes manual judgment
4. **Automated adapter run**: execution and scoring are both reproducible

Do not present level 1 or 2 as if they were fully automated evidence.

If you need the explicit product rules for simulated bundles, see [`docs/SIMULATED_BENCHMARKS.md`](./SIMULATED_BENCHMARKS.md).

## File layout

```text
benchmarks/
├── cases/                      # benchmark suites
├── templates/
│   ├── suite-run-manifest.template.json
│   └── run-result.template.json
├── runs/
│   └── sample-manual-codex/
│       ├── manifest.json
│       ├── core-routing-bilingual.json
│       └── product-design-bilingual.json
└── results/
```

## Data model

### 1. Run manifest

Use `benchmarks/templates/suite-run-manifest.template.json` as the starting point.

The manifest declares:

- which host was evaluated
- what evidence class the run belongs to
- which suite result files belong to the run

### 2. Suite result file

Use `benchmarks/templates/run-result.template.json` as the starting point.

Each suite result file should cover **every case** in the suite and record:

- `case_id`
- `result`: `passed`, `failed`, `partial`, or `not-run`
- `baseline_result` when a baseline comparison exists
- optional observed routing fields and short bilingual notes

## Validation and aggregation

### Validate benchmark assets

```bash
python scripts/benchmark_doctor.py
```

This checks:

- suite schema consistency
- referenced skills and packs
- run manifest integrity
- committed comparison rubric
- placeholder or corrupted benchmark text

If you need a low-friction way to create the next honest host run, use [`docs/BENCHMARK_PLAYBOOK.md`](./BENCHMARK_PLAYBOOK.md).

### Aggregate a committed sample run

```bash
python scripts/aggregate_benchmark_runs.py \
  --manifest benchmarks/runs/sample-manual-codex/manifest.json \
  --output benchmarks/results/sample-manual-codex-scorecard.json
```

### Turn the aggregated scorecard into Markdown

```bash
python scripts/build_benchmark_report.py \
  --input benchmarks/results/sample-manual-codex-scorecard.json \
  --output benchmarks/results/sample-manual-codex-report.md
```

### Build the public benchmark evidence snapshot

```bash
python scripts/build_benchmark_evidence_report.py \
  --json-output benchmarks/results/evidence-index.json \
  --md-output docs/BENCHMARK_EVIDENCE.md \
  --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

## Release expectation

A stronger release should eventually ship all three layers:

- benchmark suites
- benchmark run manifests or automated run outputs
- a generated scorecard and human-readable report

That is the threshold for saying the repo has **real benchmark evidence**, not just benchmark intent.

The latest public maturity snapshot lives in [`docs/BENCHMARK_EVIDENCE.md`](./BENCHMARK_EVIDENCE.md).
