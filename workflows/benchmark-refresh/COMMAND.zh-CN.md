# Benchmark Refresh

## 什么时候用

- benchmark suites 发生变更
- run manifests 发生变更
- 发版本说明或做对标更新前，需要刷新公开 benchmark 证据

## 推荐流程

```bash
python scripts/benchmark_doctor.py
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
python scripts/build_benchmark_report.py --input benchmarks/results/sample-manual-codex-scorecard.json --output benchmarks/results/sample-manual-codex-report.md
```

## 输出标准

至少要产出：

- 更新后的 scorecard 路径
- 更新后的 Markdown 报告路径
- 这次证据属于哪一类：illustrative、manual、semi-automated 或 automated
- 还有哪些回归或缺口，仍然阻止仓库做出更强质量声明
