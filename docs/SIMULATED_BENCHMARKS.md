# Simulated Benchmarks

[简体中文](./SIMULATED_BENCHMARKS.zh-CN.md)

## What simulated benchmarks are

Simulated benchmarks are **explicitly non-real** benchmark bundles used for:

- validating scorecard and report structure
- documenting benchmark surface area before real host output exists
- supporting public product demos without overstating evidence quality

They are useful, but they are not the same as committed host evidence.

## What they can prove

- the schema is coherent
- reports render correctly
- suite and pack aggregation shape is stable
- the benchmark product surface is understandable to contributors and users

## What they cannot prove

- real Claude / Copilot / Cursor / Codex behavior
- true routing accuracy on a live host
- adapter reproducibility
- evidence maturity progress

## Current simulated bundle

- `benchmarks/simulated/example-scorecard-bundle/manifest.json`

It points at:

- `benchmarks/results/example-scorecard.json`
- `benchmarks/results/example-report.md`
- `benchmarks/results/example-report.zh-CN.md`

## Scaffold a new simulated bundle

```bash
python scripts/scaffold_simulated_bundle.py --bundle-id demo-simulated-bundle --all-suites --scorecard benchmarks/results/example-scorecard.json --report benchmarks/results/example-report.md --report-zh benchmarks/results/example-report.zh-CN.md
```

Use `--suite` or `--pack` if you only want part of the benchmark surface.

## Refresh the full simulated benchmark surface

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

This refreshes:

- `benchmarks/results/example-report.md`
- `benchmarks/results/example-report.zh-CN.md`
- `benchmarks/simulated/example-scorecard-bundle/manifest.json`
- `benchmarks/results/evidence-index.json`
- `docs/BENCHMARK_EVIDENCE.md`
- `docs/BENCHMARK_EVIDENCE.zh-CN.md`

and then reruns the benchmark / release / workflow doctors.

## Rules

1. Always mark simulated bundles with `evidence_class: illustrative-example`
2. Keep simulated bundles outside `benchmarks/runs/`
3. Never describe simulated bundles as real host evidence
4. Keep claims and non-claims explicit in the bundle manifest
5. Keep bundle hosts / suite refs aligned with the referenced scorecard and report so the asset stays self-consistent

## Relationship to evidence maturity

Simulated bundles help the product, docs, and tooling feel complete.

They do **not** count toward:

- bronze
- silver
- gold

Those levels only advance when committed host evidence exists.
