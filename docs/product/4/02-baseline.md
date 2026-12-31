# 02　研究底稿与基线

[返回目录](README.md) · [研究判断](01-research.md)

## 对照条件

2026-12-31。在 Windows、Chrome 159、独立空白浏览器上下文里打开 [Arcbolt 3.0.1 离线版](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-demo.zip) 的中文工作台。按旧、新顺序一次性选文件，不填提示，保持自动识别，观察默认首个结果。记录默认路径的代价，手动选表、调口径和借助其他工具可以做到更多。文件名用短标签替代。没有上传材料给模型。

| 固定输入 | 旧版源文件 | 新版源文件 |
| --- | --- | --- |
| 月度气温距平 | [2026-12-12 · 299820b3](https://raw.githubusercontent.com/datasets/global-temp/299820b3fd75843d0f7e54d3761be9f34b0ee5d6/data/monthly.csv) | [2026-12-26 · 08b03492](https://raw.githubusercontent.com/datasets/global-temp/08b03492a76cbe25ed637eebfc5424880ac9d12b/data/monthly.csv) |
| VIX 日表 | [2026-12-29 · b9b45d99](https://raw.githubusercontent.com/datasets/finance-vix/b9b45d994f8badd13f4ff276ddd87e8d6bd6ba18/data/vix-daily.csv) | [2026-12-30 · 5fcfa941](https://raw.githubusercontent.com/datasets/finance-vix/5fcfa941692c0da0b4152d7912676c0a0691f15d/data/vix-daily.csv) |
| Node.js 24 更新记录 | [2026-11-30 · 0b83869f](https://raw.githubusercontent.com/nodejs/node/0b83869f0498691615b7e88e3aa27f8bfc39382d/doc/changelogs/CHANGELOG_V24.md) | [2026-12-09 · 710164f7](https://raw.githubusercontent.com/nodejs/node/710164f79965804e100cc8797da3377135d6cda3/doc/changelogs/CHANGELOG_V24.md) |
| H.10 汇率表 | [2026-12-22 · 9bb4add8](https://raw.githubusercontent.com/datasets/exchange-rates/9bb4add88addb6ed765a194bd59c47a5db37f0b0/data/daily.csv) | [2026-12-29 · d0c1bf78](https://raw.githubusercontent.com/datasets/exchange-rates/d0c1bf78d42daab9d5c57891272efd4489d6827c/data/daily.csv) |

| 场景 | 原工作台观察 | 独立参考值与限制 |
| --- | --- | --- |
| 月度气温距平 | 默认按来源求和，只取前表 3,882 行 | Python CSV 逐字段比，来源与年月联合标识。新表 3,885 行，新增 3、移除 0、变化 2,098、一致 1,784。GCAG 1939-11 从 0.0207 到 0.123。按[数据说明](https://github.com/datasets/global-temp/blob/08b03492a76cbe25ed637eebfc5424880ac9d12b/README.md)两系列基期不同，只在同系列内对照修订 |
| VIX 日表 | 前表的开盘值按月相加 | 日期唯一，9,346 条未变，只多 2026-12-29 |
| H.10 汇率 | 两份都触发每表 5 万行上限 | 274,801 → 274,911。日期加国家为键，新增 110，其余相同。自 2024 年起的子集为 17,050 → 17,160。整表和子集分别计 |
| Node 更新记录 | 产生 87 条待办，第一条是版本标题 | 原文去空行后 4,939 → 5,002。版本标题中的日期与作者并不构成委派。用新旧序列重建来验收，重复文本不能按集合去重 |
| 节日展架 | 选择原表、终表、邮件三份。旧版初选第一张表的项目说明做表头，显示 1,230 行 | 原表第 5 行、终表第 4 行才是表头。店号类型不同引出下面的匹配问题 |

## 把熟悉的专用工具作为强基线

本机运行 daff 1.4.2，使用 `diff --unordered --context 0`，按上表逐列传 `--id`，统计输出第一列。月表 2,098 个修改、3 个新增，VIX 1 个新增，汇率全表和子集各 110 个新增，与独立计算一致。Python csv-diff 1.2 指定单一 DATE 也正确找出 VIX 的新增。这里没有比较运行速度，也没有断言其他工具做不到。

再做一个刻意设计的歧义样本。表中 ID 为 18 的两行分别属于 Ada、Ben，旧版另有一个空编号和一行 H7。只改第一条 18 的状态和空编号的姓名。csv-diff 按 ID 索引后每边余 3 个键，报告 1 处变化。daff 给出 2 处变化。两者服务不同目标。**Arcbolt 采用保守规则**，如果用户只选 ID，六条缺失或重复编号的源记录都应能回查，H7 配对成功。只有选择更多有意义的字段或修正记录后才缩小歧义。这个样本是模拟，不能计入真实任务数。

## 办公场景的真实约束

[GDPval 固定版本](https://huggingface.co/datasets/openai/gdpval/tree/11e7900cdcac61bc4daf59e65feb238acda98fbf)，数据表含 220 项。本次阅读任务字段和附件，选择具有多来源需求的工作，避免把参考答案当模板。以下是子任务与目标，完成时另报范围。

- **订货分析 c3525d4d-2012-45df-853e-2d2a0e902991**　用 openpyxl 和 python-docx 读取两表和邮件。原表 1,228 个数值编号，终表 1,257 个四位字符串编号。按原文本移除 618、新增 647。统一纯数字编号后共同 1,226、移除 2、新增 31。3737、4099 均退出。按原件每店一套，预留 5%，单位数四舍五入，从 1,289 到 1,320。单价从 17.69 到 18.69 美元，原预算 22,802.41，新预算 24,670.80，增加 1,868.39。目标为可核对的成本表、标出新增的终名单和可编辑邮件草稿。没有给任何人发信。
- **收货 11dcc268-cb07-4d3a-a184-c6d7a19349bc**　按物料编号回填库位，检查部分移库与结余。仅完成匹配不等于按原模板完成交付。
- **零售计划 327fbc21-7d26-4964-bf7c-f4f41e55c54d**　要把营业状态、四周销售和季节趋势对齐，还有约束与舍入。多表合并只覆盖输入准备，若无可核算的完整计划不得算整题成功。

[SpreadsheetBench 验证集](https://huggingface.co/datasets/KAKA22/SpreadsheetBench/tree/ab0b742b0fc95b946f212d80ac7771b5531272e4) 400 项中选择两个结构脏乱的用例。283-32 在同一工作簿内对比一周前后两张快照，去掉说明行、余额及空行后检验双向差集。80-42 将三张来源表的选定列汇入统一表，保留来源表名。原题如指定宏、样式、写回单元格或额外业务规则，单独说明差距。作者数据集许可 CC BY-SA 4.0，原题与答案留在上游。

## 社区反馈样本

抓取时按 `repo:组织/项目 is:issue created:>=2026-10-01`，按评论数从高到低各取 10 条，共 90 条。下表固定抓取到的编号，排序可能随时间变化。版本列是同时查阅的发行版，不能由此认定问题针对该版本。标题初筛，重点问题细读，未逐条复现。Mira 使用已确认的产品文档，未用其他同名项目替代。

| 项目 | 同期版本 | 样本编号 |
| --- | --- | --- |
| [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | v0.1.18 | [41973](https://github.com/pingdotgg/t3code/issues/41973) · [27443](https://github.com/pingdotgg/t3code/issues/27443) · [14871](https://github.com/pingdotgg/t3code/issues/14871) · [16810](https://github.com/pingdotgg/t3code/issues/16810) · [50247](https://github.com/pingdotgg/t3code/issues/50247) · [22820](https://github.com/pingdotgg/t3code/issues/22820) · [26840](https://github.com/pingdotgg/t3code/issues/26840) · [27004](https://github.com/pingdotgg/t3code/issues/27004) · [26227](https://github.com/pingdotgg/t3code/issues/26227) · [41929](https://github.com/pingdotgg/t3code/issues/41929) |
| [yetone/magpie](https://github.com/yetone/magpie) | v0.1.8128 | [2260](https://github.com/yetone/magpie/issues/2260) · [3949](https://github.com/yetone/magpie/issues/3949) · [2932](https://github.com/yetone/magpie/issues/2932) · [1375](https://github.com/yetone/magpie/issues/1375) · [2785](https://github.com/yetone/magpie/issues/2785) · [1399](https://github.com/yetone/magpie/issues/1399) · [3392](https://github.com/yetone/magpie/issues/3392) · [694](https://github.com/yetone/magpie/issues/694) · [606](https://github.com/yetone/magpie/issues/606) · [1418](https://github.com/yetone/magpie/issues/1418) |
| [farion1231/cc-switch](https://github.com/farion1231/cc-switch) | v4.0.66 | [7962](https://github.com/farion1231/cc-switch/issues/7962) · [9272](https://github.com/farion1231/cc-switch/issues/9272) · [7948](https://github.com/farion1231/cc-switch/issues/7948) · [7791](https://github.com/farion1231/cc-switch/issues/7791) · [8172](https://github.com/farion1231/cc-switch/issues/8172) · [8143](https://github.com/farion1231/cc-switch/issues/8143) · [8400](https://github.com/farion1231/cc-switch/issues/8400) · [8465](https://github.com/farion1231/cc-switch/issues/8465) · [8431](https://github.com/farion1231/cc-switch/issues/8431) · [9379](https://github.com/farion1231/cc-switch/issues/9379) |
| [stablyai/orca](https://github.com/stablyai/orca) | v1.4.329 | [47597](https://github.com/stablyai/orca/issues/47597) · [41816](https://github.com/stablyai/orca/issues/41816) · [64896](https://github.com/stablyai/orca/issues/64896) · [60101](https://github.com/stablyai/orca/issues/60101) · [72150](https://github.com/stablyai/orca/issues/72150) · [49266](https://github.com/stablyai/orca/issues/49266) · [45701](https://github.com/stablyai/orca/issues/45701) · [47183](https://github.com/stablyai/orca/issues/47183) · [47954](https://github.com/stablyai/orca/issues/47954) · [42069](https://github.com/stablyai/orca/issues/42069) |
| [earendil-works/pi](https://github.com/earendil-works/pi) | v1.12.0 | [10314](https://github.com/earendil-works/pi/issues/10314) · [10956](https://github.com/earendil-works/pi/issues/10956) · [10480](https://github.com/earendil-works/pi/issues/10480) · [10300](https://github.com/earendil-works/pi/issues/10300) · [11021](https://github.com/earendil-works/pi/issues/11021) · [10605](https://github.com/earendil-works/pi/issues/10605) · [10497](https://github.com/earendil-works/pi/issues/10497) · [10895](https://github.com/earendil-works/pi/issues/10895) · [10628](https://github.com/earendil-works/pi/issues/10628) · [10953](https://github.com/earendil-works/pi/issues/10953) |
| [openai/codex](https://github.com/openai/codex) | rust-v0.180.0 | [59060](https://github.com/openai/codex/issues/59060) · [58530](https://github.com/openai/codex/issues/58530) · [51601](https://github.com/openai/codex/issues/51601) · [64618](https://github.com/openai/codex/issues/64618) · [51524](https://github.com/openai/codex/issues/51524) · [52407](https://github.com/openai/codex/issues/52407) · [57101](https://github.com/openai/codex/issues/57101) · [57641](https://github.com/openai/codex/issues/57641) · [56655](https://github.com/openai/codex/issues/56655) · [57084](https://github.com/openai/codex/issues/57084) |
| [gristlabs/grist-core](https://github.com/gristlabs/grist-core) | v1.7.24 | [2733](https://github.com/gristlabs/grist-core/issues/2733) · [2807](https://github.com/gristlabs/grist-core/issues/2807) · [2796](https://github.com/gristlabs/grist-core/issues/2796) · [2863](https://github.com/gristlabs/grist-core/issues/2863) · [2846](https://github.com/gristlabs/grist-core/issues/2846) · [2688](https://github.com/gristlabs/grist-core/issues/2688) · [2644](https://github.com/gristlabs/grist-core/issues/2644) · [2626](https://github.com/gristlabs/grist-core/issues/2626) · [2895](https://github.com/gristlabs/grist-core/issues/2895) · [2727](https://github.com/gristlabs/grist-core/issues/2727) |
| [OpenRefine/OpenRefine](https://github.com/OpenRefine/OpenRefine) | 3.10.1 | [8032](https://github.com/OpenRefine/OpenRefine/issues/8032) · [8092](https://github.com/OpenRefine/OpenRefine/issues/8092) · [8150](https://github.com/OpenRefine/OpenRefine/issues/8150) · [8156](https://github.com/OpenRefine/OpenRefine/issues/8156) · [8210](https://github.com/OpenRefine/OpenRefine/issues/8210) · [8201](https://github.com/OpenRefine/OpenRefine/issues/8201) · [8063](https://github.com/OpenRefine/OpenRefine/issues/8063) · [8157](https://github.com/OpenRefine/OpenRefine/issues/8157) · [8199](https://github.com/OpenRefine/OpenRefine/issues/8199) · [8048](https://github.com/OpenRefine/OpenRefine/issues/8048) |
| [huggingface/smolagents](https://github.com/huggingface/smolagents) | v1.26.2 | [3566](https://github.com/huggingface/smolagents/issues/3566) · [3188](https://github.com/huggingface/smolagents/issues/3188) · [3368](https://github.com/huggingface/smolagents/issues/3368) · [3048](https://github.com/huggingface/smolagents/issues/3048) · [3196](https://github.com/huggingface/smolagents/issues/3196) · [2873](https://github.com/huggingface/smolagents/issues/2873) · [3145](https://github.com/huggingface/smolagents/issues/3145) · [3210](https://github.com/huggingface/smolagents/issues/3210) · [3015](https://github.com/huggingface/smolagents/issues/3015) · [2951](https://github.com/huggingface/smolagents/issues/2951) |

[回到需求取舍](03-requirements.md)
