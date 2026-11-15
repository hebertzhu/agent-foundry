# Benchmark 说明

[English](./BENCHMARKS.md)

## 新时代改版后的范围

以下 suites 和 runs 描述旧工作流，是可选评测资产，不是日常修改必经步骤。本次重构没有运行 benchmark 或刷新分数，旧分数不证明新工作流的质量或速度提升。

精简后的 `engineering-workflow` 包暂不绑定当前评测套件，旧套件关系以 `historical_benchmark_suites` 保留。旧案例可能依赖现已独立导出的能力，作新的性能声明前应明确评测新路由，不重写历史运行结果来迎合新触发条件。

## 为什么 benchmark 很重要

这个仓库把 skill 质量当成**可衡量的东西**，而不是只靠描述来证明。

## Benchmark 分层

### 1. Routing benchmarks

检查 prompt 是否落到正确的 skill 或 pack。

### 2. Workflow benchmarks

检查多步骤工程工作流是否会跑偏。

### 3. 中英双语一致性

检查“中文主用 + 英文偶发输入”是否仍然能稳定落对。

## 当前 benchmark 资产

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

## 校验 benchmark 资产

```bash
python scripts/benchmark_doctor.py
```

## 聚合一个样例 run

```bash
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
```

## 生成报告

```bash
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.md
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.zh-CN.md --language zh-CN
```

## 生成 benchmark 证据索引

```bash
python scripts/build_benchmark_evidence_report.py --json-output benchmarks/results/evidence-index.json --md-output docs/BENCHMARK_EVIDENCE.md --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

## 生成 simulated benchmark bundle

```bash
python scripts/scaffold_simulated_bundle.py --bundle-id demo-simulated-bundle --all-suites
```

## 一键刷新 simulated benchmark 产品面

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

如果你要看基于 run manifest 的证据链，请看 [`docs/BENCHMARK_RUNS.zh-CN.md`](./BENCHMARK_RUNS.zh-CN.md)。
如果你要给下一个真实宿主 run 搭骨架，请看 [`docs/BENCHMARK_PLAYBOOK.zh-CN.md`](./BENCHMARK_PLAYBOOK.zh-CN.md)。
如果你要看 simulated benchmark 的明确规则，请看 [`docs/SIMULATED_BENCHMARKS.zh-CN.md`](./SIMULATED_BENCHMARKS.zh-CN.md)。

如果你要看当前公开证据成熟度快照，请看 [`docs/BENCHMARK_EVIDENCE.zh-CN.md`](./BENCHMARK_EVIDENCE.zh-CN.md)。

如果你要看公开仓之间的对标维度，请看 [`docs/COMPARISON.zh-CN.md`](./COMPARISON.zh-CN.md)。

## 最小证据标准

一次有意义的 release，至少应能说明：

- 改了什么
- 检了哪些 benchmark case
- 哪些变好了、变差了、没变化
