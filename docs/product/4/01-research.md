# 01　用户需求与对照

[返回目录](README.md) · [样本与复现](02-baseline.md)

## 人为什么要来

只做聊天，用户已有常用模型。只切换供应商，已有专门的路由和配置工具。只对照两张表，daff 在本次测试中已经能准确找出 2,098 条修订。把这些能力排成一堵图标墙，用户仍要自己在多个地方核对结果。

一个更有说服力的起点是 **“临交付突然改了，哪些工作还能用？”** 一位订货员收到最新店铺清单，另一封邮件又说组件涨价。原表店号为数值，终版是四位文本。同一间店会被计算成一次退出和一次新增。核对店号后，还得把影响写进预算和邮件。第一次用 Arcbolt 就应该做完这件事。第二次换一份文件，规则可复用，旧结论待复核，原版随时可查。

类似情境也出现在其他岗位。研究人员要分清历史数据改版和新观测，编剧要找出脚本里撤回的承诺，工程师要知道哪一条验收还卡着。在这些情境里，**同一条证据能从原件走到交付，对发生改变的工作有明确处理方式**，才有持续使用的理由。

## 四层证据

1. **直接观察**　同一 Windows 机器、隔离 Chrome 上对照旧版、本地参考计算和开源专用工具。结果指向匹配、误判、容量和交付等具体缺口。[原始记录与条件](02-baseline.md)
2. **工作任务**　[OpenAI GDPval](https://huggingface.co/datasets/openai/gdpval) 有工作目标、附件与交付标准。[SpreadsheetBench](https://huggingface.co/datasets/KAKA22/SpreadsheetBench) 取自表格论坛。本次先读需求和输入，再用独立程序算预期并核对公开评分表。它们能验证某项工作，不代表真实团队长期使用后的偏好。
3. **行为研究**　[企业 AI 使用时机研究](https://arxiv.org/abs/2612.39877) 包含 251 人调查、103 人实验，持续辅助对产出质量和主观投入感有不同影响。[Perplexity 工作会话分析](https://arxiv.org/abs/2606.07489) 观察到委派执行后，后续提问向核验与扩展转移。两者均为预印本，涉及特定任务或产品。设计响应是允许先自己看、按需请模型、逐项确认。
4. **维护者与用户信号**　九库各十条高讨论 issue，浏览标题，挑选与工作流最直接的案例读正文，并查看对应版本的源码和文档。热门问题和已关闭问题都只作为测试线索。没有统计受影响用户比例，也没有全量实机对比这九款产品。

## 保留对手优势，针对具体代价设计

| 产品 | 已经做得好的事 | 触发设计的证据 | 我们要做到 |
| --- | --- | --- | --- |
| T3 Code | [项目内会话与独立工作树](https://t3.codes/docs/thread-sidebar)降低并行成本 | [启动时历史为空](https://github.com/pingdotgg/t3code/issues/27443)、[大型仓库快照](https://github.com/pingdotgg/t3code/issues/26227) 均已关闭 | 回到任务能看到真实进度及下一步。区分空结果、仍在读、读取失败 |
| Magpie | 模型网关集中做供给和价格治理 | [容量耗尽](https://github.com/yetone/magpie/issues/1418)、[配置理解成本](https://github.com/yetone/magpie/issues/1399) | 显示失败类别、可重试时机与已同意的备用目标，价目不明保留未知 |
| CC Switch | 预设、地区与方案让连接可以复用 | [展示和实际写入不同步](https://github.com/farion1231/cc-switch/issues/7791)、[项目和历史不一致](https://github.com/farion1231/cc-switch/issues/9272) 均已关闭 | 连接修改要回读。把计划、实际请求、代理背后不可见的部分区分开 |
| Orca | 多个后台任务可并行处理 | [后台状态残留](https://github.com/stablyai/orca/issues/64896) 已关，[账户池需求](https://github.com/stablyai/orca/issues/47954) | 让排队、运行、等人、需要处理和结束清楚可见。设置并发边界 |
| Pi | 可组合的工具与模型适配器 | [扩展回调后缓存行为](https://github.com/earendil-works/pi/issues/10956) | 将“已配置”和“实际跑过”分开。显式展示执行记录 |
| Codex | [交给工作树、转回本地](https://developers.openai.com/codex/app/worktrees/)与项目内执行 | [容量等待很久](https://github.com/openai/codex/issues/64618) | 继续上下文，保留成功结果。重试前知道调用数、目标和权限 |
| Mira | [分支隔离与成员接手](https://mira.pro/docs/team-guides/work-side-by-side) | 有人在另一环境接手，不能假定他了解上一次的取舍 | 交接能带上规则与复核意见，公开交付默认只带必要内容。实时多人并行仍有差距 |
| Hugging Face | [任务与数据](https://huggingface.co/datasets/openai/gdpval)、[工具执行记忆](https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/memory.py) | [并行操作一项失败，成功结果可能丢失](https://github.com/huggingface/smolagents/issues/3566) | 每步独立保存，再决定哪些下游需要重做。涉及副作用必须另行确认 |

## 跳出开发者工具圈

- **业务和分析。** [Power Query](https://support.microsoft.com/en-us/excel/append-queries-power-query) 可按列名追加，[Grist](https://support.getgrist.com/imports/) 可匹配已有记录并更新。两个动作的意图不同。表头自动识别要可修正，预览需告诉用户有多少记录找不到对应项。[Grist 的筛选导出反馈](https://github.com/gristlabs/grist-core/issues/2895) 提醒我们，导出范围要写清。[OpenRefine 的备注诉求](https://github.com/OpenRefine/OpenRefine/issues/8201) 提醒我们记录理由。
- **资料审阅。** [Word](https://support.microsoft.com/en-us/word/compare-document-differences-using-the-legal-blackline-option) 和 [Acrobat](https://helpx.adobe.com/acrobat/using/compare-documents.html) 有成熟的差异审阅。[Notebook 来源说明](https://support.google.com/notebooklm/answer/16215270?hl=en) 说明更新来源后，已生成的作品保持原状。Arcbolt 应明确“这段说明依据的材料变了”，并保留旧版。
- **研究。** [Elicit](https://support.elicit.com/en/articles/14759154-systematic-reviews-in-elicit) 将筛选标准和审阅放在工作过程里。观测数据有多来源、多时间和缺失值。数据版本、分组和分母都影响解读，不能随意把不同来源的均值相加。
- **长期项目。** [Claude 项目](https://support.claude.com/en/articles/14116274)、[可重复委派](https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-claude-cowork)、[OpenAI 销售准备案例](https://developers.openai.com/cookbook/articles/chatgpt-agents-sales-meeting-prep) 提示应接续上次材料和目标。优先按需更新和人工批准。云端无人值守、跨企业系统同步仍是这些专门平台的优势。
- **运行可靠性。** [Anthropic 的长任务经验](https://anthropic.com/engineering/effective-harnesses-for-long-running-agents) 讨论增量进展与验收，[LiteLLM](https://docs.litellm.ai/docs/router/learn/reliability.md) 将重试、冷却、备用路由分开。Arcbolt 应显示为什么停、如何继续，防止盲重试和隐式换供应商。

## 如果假设是错的

需要像素级审阅 PDF 的人仍会用 Acrobat。重度建模人员可能只要在 Excel 内工作。大型团队还会看权限、实时协作和托管能力。只做代码、追求原生会话状态的用户有充分理由留在现有 IDE。即便一项任务做对了，如果新手找不到“继续”、不信任配对、导出后仍要重新抄写，核心判断就没有成立。按[验收协议](07-validation.md)分别测首次成功和重复使用。
