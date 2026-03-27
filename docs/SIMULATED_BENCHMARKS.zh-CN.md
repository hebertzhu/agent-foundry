# Simulated Benchmarks

[English](./SIMULATED_BENCHMARKS.md)

## 什么是 simulated benchmark

simulated benchmark 是**明确不等于真实宿主证据**的一层公开资产，主要用于：

- 校验 scorecard 与 report 结构
- 在没有真实宿主输出前，先把 benchmark 产品面说明清楚
- 做公开展示时不夸大证据强度

它很有用，但它不是 committed host evidence。

## 它能证明什么

- schema 是自洽的
- 报告渲染链路是通的
- suite / pack 聚合结构是稳定的
- benchmark 产品面对贡献者和用户来说是可理解的

## 它不能证明什么

- Claude / Copilot / Cursor / Codex 的真实行为
- live host 上的真实路由准确率
- adapter 的可复现性
- evidence maturity 的推进

## 当前 simulated bundle

- `benchmarks/simulated/example-scorecard-bundle/manifest.json`

它当前指向：

- `benchmarks/results/example-scorecard.json`
- `benchmarks/results/example-report.md`
- `benchmarks/results/example-report.zh-CN.md`

## 生成一个新的 simulated bundle

```bash
python scripts/scaffold_simulated_bundle.py --bundle-id demo-simulated-bundle --all-suites --scorecard benchmarks/results/example-scorecard.json --report benchmarks/results/example-report.md --report-zh benchmarks/results/example-report.zh-CN.md
```

如果你只想覆盖部分 benchmark 面，可以改用 `--suite` 或 `--pack`。

## 一键刷新整套 simulated benchmark 产品面

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

它会刷新：

- `benchmarks/results/example-report.md`
- `benchmarks/results/example-report.zh-CN.md`
- `benchmarks/simulated/example-scorecard-bundle/manifest.json`
- `benchmarks/results/evidence-index.json`
- `docs/BENCHMARK_EVIDENCE.md`
- `docs/BENCHMARK_EVIDENCE.zh-CN.md`

然后再跑一遍 benchmark / release / workflow 三个 doctor。

## 规则

1. simulated bundle 必须标成 `evidence_class: illustrative-example`
2. simulated bundle 必须放在 `benchmarks/simulated/`，不能放进 `benchmarks/runs/`
3. 不能把 simulated bundle 描述成真实宿主证据
4. manifest 里必须同时写清楚 claims 和 non-claims
5. bundle 里声明的 hosts / suite refs 必须和它引用的 scorecard / report 保持一致，避免资产自相矛盾

## 它和 evidence maturity 的关系

simulated bundle 会让产品面、文档和工具链更完整。

但它**不计入**：

- bronze
- silver
- gold

这些等级只会被 committed host evidence 推进。
