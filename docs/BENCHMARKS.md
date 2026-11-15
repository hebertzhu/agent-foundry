# Benchmarks

[简体中文](./BENCHMARKS.zh-CN.md)

## Scope after the new-era refactor

The suites and runs below describe the earlier workflow. They are optional evaluation assets, not required steps for everyday changes. No benchmark was executed or score refreshed for this refactor, and earlier scores do not establish quality or speed improvements for the new workflow.

The smaller `engineering-workflow` pack has no current benchmark suite attached; its previous suite links are retained as `historical_benchmark_suites`. Old cases may expect capabilities now exported separately. Evaluate revised routing explicitly before making a new performance claim. Do not rewrite historical run results to match changed triggers.

## Why benchmarks matter

This repo treats skill quality as something that should be **measured**, not just described.

## Benchmark layers

### 1. Routing benchmarks

Checks whether prompts map to the right skill or pack.

### 2. Workflow benchmarks

Checks whether multi-step engineering workflows stay on the right path.

### 3. Bilingual consistency

Checks whether Chinese-first and English-incidental phrasing still route consistently.

## Benchmark assets

- `benchmarks/cases/core-routing-bilingual.json`
- `benchmarks/cases/engineering-workflow.json`
- `benchmarks/cases/product-design-bilingual.json`
- `benchmarks/cases/context-systems-bilingual.json`
- `benchmarks/cases/release-quality-bilingual.json`
- `benchmarks/cases/platform-apps-bilingual.json`
- `benchmarks/cases/backend-ai-apps-bilingual.json`
- `benchmarks/cases/automation-and-testing-bilingual.json`
- `benchmarks/cases/docs-data-core-bilingual.json`
- `benchmarks/cases/docs-media-bilingual.json`
- `benchmarks/cases/deploy-ops-bilingual.json`
- `benchmarks/cases/knowledge-ops-bilingual.json`
- `benchmarks/cases/security-quality-bilingual.json`
- `benchmarks/cases/skill-authoring-bilingual.json`
- `benchmarks/results/example-scorecard.json`
- `benchmarks/results/evidence-index.json`
- `benchmarks/runs/sample-manual-codex/manifest.json`
- `benchmarks/simulated/example-scorecard-bundle/manifest.json`
- `benchmarks/comparison/product-rubric.json`

## Validate benchmark assets

```bash
python scripts/benchmark_doctor.py
```

## Aggregate a sample run

```bash
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
```

## Report generation

```bash
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.md
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.zh-CN.md --language zh-CN
```

## Generate the benchmark evidence index

```bash
python scripts/build_benchmark_evidence_report.py --json-output benchmarks/results/evidence-index.json --md-output docs/BENCHMARK_EVIDENCE.md --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

## Scaffold a simulated benchmark bundle

```bash
python scripts/scaffold_simulated_bundle.py --bundle-id demo-simulated-bundle --all-suites
```

## Refresh the simulated benchmark product surface

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

For committed run-manifest based evidence, see [`docs/BENCHMARK_RUNS.md`](./BENCHMARK_RUNS.md).
If you want to scaffold the next honest host run, see [`docs/BENCHMARK_PLAYBOOK.md`](./BENCHMARK_PLAYBOOK.md).
If you want the explicit rules for simulated benchmark assets, see [`docs/SIMULATED_BENCHMARKS.md`](./SIMULATED_BENCHMARKS.md).

For the current public evidence maturity snapshot, see [`docs/BENCHMARK_EVIDENCE.md`](./BENCHMARK_EVIDENCE.md).

For public repo-to-repo comparison criteria, see [`docs/COMPARISON.md`](./COMPARISON.md).

## Minimum evidence standard

A meaningful release should be able to show:

- what changed
- which benchmark cases were checked
- what improved, regressed, or stayed stable
