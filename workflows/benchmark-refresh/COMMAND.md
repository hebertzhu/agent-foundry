# Benchmark Refresh

## Use when

- benchmark suites changed
- run manifests changed
- you need to refresh public benchmark evidence before a release note or comparison update

## Recommended sequence

```bash
python scripts/benchmark_doctor.py
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
python scripts/build_benchmark_report.py --input benchmarks/results/sample-manual-codex-scorecard.json --output benchmarks/results/sample-manual-codex-report.md
```

## Output standard

Always produce:

- the updated scorecard path
- the updated Markdown report path
- the evidence class used: illustrative, manual, semi-automated, or automated
- any regressions or open gaps that still block a stronger quality claim
