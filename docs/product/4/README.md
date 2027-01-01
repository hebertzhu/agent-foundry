# Arcbolt 4 立项记录

**值得试一次的理由**　给两份名单和一封变价邮件，几分钟内知道该多订多少、预算会涨多少、哪几家店要复核。每个改变都能点回原件位置，最后能发出可编辑的工作簿和情况说明。只计算和审阅时，断网也能做。

**值得留下的理由**　下次材料、要求或执行者变了，可以沿着已有工作继续。看清影响、保留没变的结果、只重做需要的步骤。开发、运营和研究人员处理不同的对象，都能沿用这套习惯。

以上是待证伪的产品判断。现有证据足以决定开发顺序，尚不足以推断用户偏好和市场排名。

| 先做的决定 | 立项文档 |
| --- | --- |
| 今天换用 Arcbolt 有哪些理由，什么会劝退人 | [01 用户需求与对照](01-research.md) |
| 样本如何选，旧版实际做了什么 | [02 研究底稿与基线](02-baseline.md) |
| 哪些事一定要做好，哪些可以后移 | [03 产品需求与里程碑](03-requirements.md) |
| 从打开到交付，用户依次看到什么 | [04 交互、界面与文案](04-design.md) |
| 本地数据、代理、文件与版本如何协作 | [05 系统设计与接口约定](05-architecture.md) |
| 哪些源码值得拿，分发前要核对什么 | [06 复用决策与许可](06-reuse.md) |
| 哪些结果可以公开，怎样发现回归与撤回 | [07 评测与发布](07-validation.md) |

立项日期为 2026-12-31。调研用[代码基线](https://github.com/hebertzhu/arcbolt/tree/36ee484f0bb8f3c6aeb3bece14fc54cdf4b03d6b)和 [3.0.1 发行包](https://github.com/hebertzhu/arcbolt/releases/tag/v3.0.1)。本组文件在修改产品前冻结，落地偏差与新证据另记，以便追查原始取舍。[上一轮决策](../README.md)

## 落地与实测

这些记录保留了实现前的假设和运行后的数据。快速了解完成度可以先看[结论与反例](15-results.md)、[五个可操作实例](12-examples.md)、[UE 两种玩法](16-driftglass.md)，或[在本机复算](../../../records/4/README.md)。

| 关心的问题 | 运行前的选择 | 实际观察 |
|---|---|---|
| 办公、研究与可编辑成果 | [08 交付规则](08-output-decisions.md) | [13 表格、数据与文件](13-deliverables.md) |
| 与六个工具如何配合 | [09 同机对照](09-peer-trials.md) | [11 产品路径、接手和撤回](11-peer-results.md) |
| 从要求到完整程序 | [10 交付与分工](10-delivery.md) | [12 应用](12-examples.md) · [16 游戏](16-driftglass.md) · [20 真实修复](20-repairs.md) |
| 本机工具能否缩小差距 | [14 采购协议](14-order-protocol.md) | [15 对照和拆分实验](15-results.md) |
| 找原文和保留空缺 | [17 字段](17-field-protocol.md) | [18 首批阅读](18-reading.md) · [19 两次独立阅读](19-cross-read.md) |
| 从材料找到正确的数 | [21 单人列式](21-numbers.md) | [22 独立试算](22-independent.md) · [23 两份算式](23-two-formulas.md) |
| 在本机重复一笔订单 | [24 用自己的连接试跑](24-try.md) | [订单 02 的实际界面](../../../.github/trial-zh.webp) |
| 如何把失败交回同一款模型 | [25 先复现再修复](25-reproduce.md) | [五个仓库 40 次任务](../../../records/4/reproduction.json) · [复算](../../../records/4/reproduction.py) |
| 未练过的代码题还能提升多少 | [26 七道 Sphinx 任务](26-sphinx.md) | [同题五条路线](../../../records/4/sphinx.json) · [复算](../../../records/4/sphinx.py) |
| 换一个仓库，先复现有什么用 | [27 xarray 的 11 道真题](27-xarray.md) | [固定的题目和验收](../../../records/4/xarray-set.json) · [66 次实测](../../../records/4/xarray.json) · [复算](../../../records/4/xarray.py) |
| 写好补丁后要不要提前验收 | [28 中途验收与文件限制](28-early-check.md) | [22 次复验](../../../records/4/xarray-early.json) · [复算](../../../records/4/xarray-early.py) |
