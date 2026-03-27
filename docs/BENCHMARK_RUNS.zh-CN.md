# Benchmark Runs

[English](./BENCHMARK_RUNS.md)

## 这一页补的是什么

`docs/BENCHMARKS.md` 讲的是**测什么**。这一页讲的是**怎么把宿主运行结果沉淀成可复用 benchmark 证据**。

## 证据等级

在 run manifest 里，请明确标注以下等级之一：

1. **示例样本**：只用于说明 schema 或报告格式
2. **手工转录评审**：由人工审阅宿主输出后逐 case 打分
3. **半自动宿主运行**：执行可脚本化，但评分仍包含人工判断
4. **全自动适配器运行**：执行和评分都可复现

不要把 1、2 级包装成“全自动 benchmark 证据”。

如果你要看 simulated bundle 的产品规则，请看 [`docs/SIMULATED_BENCHMARKS.zh-CN.md`](./SIMULATED_BENCHMARKS.zh-CN.md)。

## 目录结构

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

## 数据模型

### 1. Run manifest

以 `benchmarks/templates/suite-run-manifest.template.json` 为起点。

这个 manifest 负责声明：

- 评测的是哪个 host
- 这次运行属于哪种证据等级
- 这次运行包含哪些 suite result 文件

### 2. Suite result file

以 `benchmarks/templates/run-result.template.json` 为起点。

每个 suite result 文件都应该覆盖该 suite 的**全部 case**，并记录：

- `case_id`
- `result`：`passed`、`failed`、`partial` 或 `not-run`
- 如果有基线对比，就填 `baseline_result`
- 可选的实际路由字段和中英文备注

## 校验与聚合

### 校验 benchmark 资产

```bash
python scripts/benchmark_doctor.py
```

这个脚本会检查：

- suite schema 是否一致
- skill / pack 引用是否存在
- run manifest 是否完整
- 对标 rubric 是否已提交
- benchmark 资产里是否还残留占位符或乱码

如果你想低摩擦地搭下一个真实宿主 run，请看 [`docs/BENCHMARK_PLAYBOOK.zh-CN.md`](./BENCHMARK_PLAYBOOK.zh-CN.md)。

### 聚合一个已提交的样例 run

```bash
python scripts/aggregate_benchmark_runs.py \
  --manifest benchmarks/runs/sample-manual-codex/manifest.json \
  --output benchmarks/results/sample-manual-codex-scorecard.json
```

### 把聚合后的 scorecard 转成 Markdown 报告

```bash
python scripts/build_benchmark_report.py \
  --input benchmarks/results/sample-manual-codex-scorecard.json \
  --output benchmarks/results/sample-manual-codex-report.md
```

### 生成公开 benchmark 证据快照

```bash
python scripts/build_benchmark_evidence_report.py \
  --json-output benchmarks/results/evidence-index.json \
  --md-output docs/BENCHMARK_EVIDENCE.md \
  --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

## 发布口径

更强的 release，最终应该同时带上三层东西：

- benchmark suites
- benchmark run manifests 或自动运行结果
- 生成好的 scorecard 与可读报告

只有这样，仓库才能说自己具备了**真实 benchmark 证据**，而不只是“有 benchmark 意图”。

最新的公开成熟度快照见 [`docs/BENCHMARK_EVIDENCE.zh-CN.md`](./BENCHMARK_EVIDENCE.zh-CN.md)。
