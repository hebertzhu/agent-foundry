# 对标框架

> 历史范围：本文描述旧版工作流，其中的分数、支持声明和发布文案没有为新时代改版重新验证。当前行为见[新版工作流](../workflows/new-era/COMMAND.zh-CN.md)。

[English](./COMPARISON.md)

## 范围

这份文档定义了如何把 Agent Foundry 和 `superpowers` 等公开 skill 合集做**产品质量层面**的对比，而不是只看社区声量。

统一使用 `benchmarks/comparison/product-rubric.json` 里的公开评分标尺。

## 产品质量与影响力要分开看

请把两类指标拆开：

- **产品质量**：benchmark 证据、安装能力、维护能力、覆盖深度、迁移能力、文档
- **影响力**：stars、社交传播、社区规模、生态心智

一个仓库完全可能在产品结构上更强，但在社区 adoption 上还没追上。

## 当前公开证据下的判断

基于当前公开仓形态：

- Agent Foundry 在可复用抽象、双语文档、pack 结构、安装流程、benchmark 意图，以及当前已实现的 workflow 宿主范围内的生成式 workflow packaging 上都已经很强
- `superpowers` 在 workflow 叙事密度、公开产品势能和当前社区势能上仍然更强

所以，如果把产品质量和社区势能分开计分，Agent Foundry 已经进入了**有底气的产品质量领先层级**；但它仍不该宣称自己已经赢下社区势能。

## 什么情况下才能更有底气说“整体更强”

如果想高置信度地说这个仓库已经强于另一个公开合集，至少要同时满足 5 件事：

1. **有真实 benchmark runs**，而不只是示例 scorecard
2. **workflow glue 已公开且可复用**，不只是 skill 描述
3. **主要已实现宿主的安装 / 升级路径可复现**
4. **覆盖面够广，同时不牺牲产品结构**
5. **证据会持续更新**，而不是停留在一次性快照

## 实际怎么用

当你要对标 `superpowers` 或其他合集时：

1. 按 `benchmarks/comparison/product-rubric.json` 给每个维度打分
2. 每个分数都附上文件级证据
3. 把影响力指标和产品指标分开
4. 把 rubric 结果和 benchmark 报告一起发布

这样对标才是可量化、可复核的，而不是一句“我觉得更强”。

## 生成报告

```bash
python scripts/build_comparison_report.py \
  --rubric benchmarks/comparison/product-rubric.json \
  --input benchmarks/comparison/examples/agent-foundry-vs-superpowers.example.json \
  --output benchmarks/comparison/examples/agent-foundry-vs-superpowers.example.md
```

仓库里提交的这个 example 只应被视为示例快照，而不是正式第三方审计结果。
