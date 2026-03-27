# Benchmark Playbook

[English](./BENCHMARK_PLAYBOOK.md)

## 这页是干什么的

这页讲的是：怎么从当前 benchmark snapshot，诚实推进到**下一条真正想证明的 committed benchmark run**。

当你想把当前 evidence snapshot 往上推，但又不想拿草稿冒充真实证据时，就该看这页。

## 核心规则

只要 suite result 还没有反映**真实宿主输出**，就**不要**把草稿放进 `benchmarks/runs/`。

- 草稿放在 `benchmarks/drafts/`
- 已提交证据放在 `benchmarks/runs/`

## 升下一个成熟度最快的路径

当当前 evidence snapshot 还缺你下一步真正想要的 **宿主 / suite / 证据等级** 时，就走这条路径。

例如：

- 还缺第二个已实现宿主
- 还缺 workflow suite 覆盖
- 想把某个宿主从 `manual-transcript-review` 升级成 `semi-automated-host-run`

那最低摩擦路径通常是：

1. 先 scaffold 一个真实草稿 run
2. 用真实宿主行为把它填满
3. 再移动到 `benchmarks/runs/`
4. 重生成 scorecard 和 evidence docs

## 生成一个草稿 run

### 例子：给 Claude 建一个手工 run，覆盖 routing + workflow

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id claude-manual-routing-demo \
  --host claude \
  --suite core-routing-bilingual \
  --suite engineering-workflow
```

### 例子：给 Copilot 建一个 pack 级草稿 run

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id copilot-product-design-demo \
  --host copilot \
  --pack product-design
```

### 例子：给 Cursor 建一个 semi-automated 草稿 run

```bash
python scripts/scaffold_benchmark_run.py \
  --run-id cursor-semi-auto-routing-demo \
  --host cursor \
  --benchmark-type semi-automated-host-run \
  --suite core-routing-bilingual \
  --suite engineering-workflow
```

脚手架会生成：

- `benchmarks/drafts/<run-id>/manifest.json`
- 每个 suite 各自一份 result 文件
- `benchmarks/drafts/<run-id>/RUN_NOTES.md`

## 诚实地填写草稿

对每个 case：

- 在目标宿主里真实运行 prompt
- 如实记录 `passed`、`failed`、`partial` 或 `not-run`
- baseline 有就诚实填，没有就保持 `unknown`
- 有歧义或人工判断的地方写进中英双语 notes

不要因为结构已经齐了，就把草稿当成 committed evidence。

### 可选辅助：不用手改 JSON，直接更新单个 case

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

## 把草稿升级成已提交证据

当草稿已经反映真实执行后：

1. 先检查草稿是否已经准备好
2. 再提升到 `benchmarks/runs/`
3. 如果 `RUN_NOTES.md` 能解释方法论，就一起保留
4. 重生成公开证据产物

```bash
python scripts/draft_benchmark_doctor.py \
  --draft-dir benchmarks/drafts/<run-id>

python scripts/draft_benchmark_doctor.py \
  --draft-dir benchmarks/drafts/<run-id> \
  --promote-target benchmarks/runs
```

## 重生成报告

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

## 对外宣称前先校验

```bash
python scripts/benchmark_doctor.py
python scripts/release_doctor.py
```

## 推荐的成熟度爬坡顺序

1. 先补一个 **已实现的 first-class** 宿主 run：`claude` 或 `copilot`
2. 至少覆盖一套 **workflow** suite
3. 把 1 个 run 从 `manual-transcript-review` 提升到 `semi-automated-host-run`
4. 再补一个 **generated** 宿主 run：`cursor` 或 `gemini-cli`

这通常是从 `bronze` 走向 `silver`、再走向 `gold` 的最快路线。
