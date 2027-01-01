# 谁会换到 Arcbolt

## 先找今天不用它的理由

假设我是要交周报的运营人员。我会先用现成的表格软件。它能看原表、改公式，同事也会用。如果还要把数据搬到新工具，认识模型、账户、代理和调用配置，最后仍要我从头检查一遍，我不会换。假设我是程序员，离开编辑器的理由同样很少。能让我愿意回来的是，上一次失败的检查、已经修好的部分和下一步可以一起接手。

Arcbolt 4 已能比较文件、修订、交接和验收。我们亲自用第一次打开的网页做了[十个任务](02-baseline.md)。对普通使用者，最大的损失是它很快给出一个看起来完整、实际上没按要求算的结果。先解决这一点，才有理由推广。

## 调研方法和局限

- 交叉查看中英文官方文档、版本源码和公开反馈。2027 年 1 月 1 日用 GitHub 按仓库查询 2026 年 7 月至观察日创建、互动靠前的问题。十个成功返回的仓库每库最多八条，挑出 16 条与工作流直接有关的正文。四个额外仓库请求受搜索限额影响，未纳入这个样本。阅读报告的现象、状态和上下文，不能据此估算发生率。关闭的历史问题用于设计回归场景。
- 参考 [上一轮同机实测](../4/11-peer-results.md) 区分服务商、网关、执行器与交互外壳。这轮查阅的新版本源码和文档不等于对新版本进行了实机对照。Mira 使用公开帮助中心，身份依据是先前实际使用的 mira.pro。
- 检查[工作台](../../../studio/start.mjs)、[需求分流](../../../studio/studio.mjs)、[表格建议](../../../studio/analysis.mjs)、[材料整理](../../../studio/organize.mjs)、[任务计划](../../../src/plan.mjs)与导出。浏览器复现用自己的合成输入，在固定 4.0 上观察第一次可见结果，未修改默认选项。
- 区分独立研究、厂商承诺、程序行为与人的主观偏好。没有把模型扮演的用户或开发者自己的选择当作真人访谈。

## 用户行为和选择

[Stanford HAI 对 104 种职业的调查](https://hai.stanford.edu/news/what-workers-really-want-from-artificial-intelligence)讨论了约 1,500 名工作者及 52 名专家的观点。重复劳动是合适的切入口，如何认证结果、何时让人作主同样重要。另一份[覆盖九类场景的预印本](https://arxiv.org/abs/2611.09730)采用 289 名有过 AI 使用经验的美国成年人，任务之间的授权偏好不同。两者都不能代表中国企业或 Arcbolt 用户的留存。产品回应是把文件内的本地操作、把材料交给指定服务、写回项目、向别人发送内容分开处理。

[开发者授权行为研究](https://arxiv.org/abs/2611.10058)提示要关注人实际看了什么。把操作记录折叠起来可以减少打扰，但决定采用前，改了哪一行、付出了多少调用、哪些条件还没满足应能直接检查。

## 同一任务，使用者已经有哪些好选择

| 工作 | 值得保留的现成体验 | 进入 Arcbolt 的理由与限制 |
| --- | --- | --- |
| 交付一份可改的材料 | [ChatGPT 的文档与表格](https://help.openai.com/en/articles/20001278-creating-and-editing-documents-spreadsheets-and-presentations-with-chatgpt-work)、[Kimi Docs 和 Sheets](https://kimi.com/help/docs-and-sheets/docs-and-sheets-overview)可直接产出可编辑 Office 文件。[Manus](https://manus.im/docs/features/data-visualization)从文件和自然语言走到图表和报告 | 一次计算派生多个文件。结果要能重新打开，区分对外成品与含原件的交接文件。只交一个漂亮文件，原生工具已有优势 |
| 复用日常项目 | [Cowork](https://claude.com/docs/cowork/overview)统一交谈与执行。[项目](https://claude.com/docs/cowork/guide/projects)保留材料、说明和上下文。[OpenWork](https://github.com/different-ai/openwork/tree/v0.18.85)可复用技能和连接 | 第一次说目标即可，下次可沿用口径。不能因为用过一次就默认允许发送下一份文件。记录关联和授权分开 |
| 拆分任务 | [Manus 并行任务](https://manus.im/docs/features/parallel-tasks)共用项目上下文。[Eigent](https://github.com/eigent-ai/eigent/tree/v1.0.15)提供多智能体流程与技能。[Linear 分诊](https://linear.app/docs/triage)突出需人处理的工作 | 以工作成果而非进程数为主线。失败一路可单独处理，待人决定的事项有直接入口。避免让每次小任务都启动多个模型 |
| 更新报表 | [WPS AI](https://wps.cn/article/wps-ai-table-features-formula-pivot-analysis.html)用自然语言写公式与透视。[Excel 复查撤销](https://support.microsoft.com/en-au/excel/copilot/copilot-in-excel-review-undo)可回到改动位置，[录制技能](https://support.microsoft.com/en-us/excel/copilot/copilot-in-excel-record-a-skill)可带到下个工作簿 | 明确列、条件和分母，先查看再采用。换新表时沿用计算定义，不能默认复用旧数字。保留编辑及撤销 |
| 决策分析 | [Grist](https://support.getgrist.com/imports/)导入先匹配字段与键。[Tableau 的运算顺序](https://help.tableau.com/current/pro/desktop/en-us/order_of_operations.htm)说明过滤先后会影响占比 | 显示筛选前后多少行、分母由哪些行组成。缺列、无有效观测和真实零值需有不同结果 |
| 会议跟进 | [飞书纪要](https://feishu.cn/content/article/7600354912756681687)从会议到负责人和时间。[钉钉多维表](https://open.dingtalk.com/document/connection/multidimensional-introduction)能将记录变化带到其他应用 | 允许跨平台文本，勾选进度后跟进稿同步变化。未知负责人留待补充，邮件只生成草稿。完整的录音转写与组织通讯录仍是原应用的优势 |
| 研究和采访 | [Google 的笔记引用](https://support.google.com/notebooklm/answer/16179559?hl=en)可回到原文。[数据表导出](https://support.google.com/notebooklm/answer/16206563?hl=en)会保留引用。[Open WebUI](https://docs.openwebui.com/features/knowledge.md)区分全文与检索片段 | 同一组问题逐份对照，多条独立出处能听到差异。标注没找到原话和根本没读到的范围。不可把摘录数包装成共识 |

## 开发、切换模型、持久执行

| 工具与长处 | 读到的具体问题 | 设计响应 |
| --- | --- | --- |
| [T3 Code](https://t3.codes/docs/thread-sidebar)同任务分给多个工作树 | [工作中打开线程仍像空白](https://github.com/pingdotgg/t3code/issues/27443)和[用量高](https://github.com/pingdotgg/t3code/issues/7338)已关 | 启动时区分加载、空白、断开。可比较候选的进度、改动和花费 |
| [Orca](https://github.com/stablyai/orca/tree/v1.4.329)管理多工作树 | [并排看](https://github.com/stablyai/orca/issues/8377)、[项目绑定账户](https://github.com/stablyai/orca/issues/23227)仍开，[多仓库工作](https://github.com/stablyai/orca/issues/21118)已关 | 一个地方能看多项在做的事。记住被选方案，开始前仍显示目标。多仓并发不自动合并到同一项目 |
| [CC Switch](https://github.com/farion1231/cc-switch/tree/v4.0.67)切换连接 | [切换后旧会话](https://github.com/farion1231/cc-switch/issues/7257)、[历史与项目](https://github.com/farion1231/cc-switch/issues/9272)均已关 | 已有任务保留当时的连接信息。重新授权才允许带材料换去向 |
| [Magpie](https://github.com/yetone/magpie/tree/v0.1.8179)集中展示用量与预算 | [已用与剩余口径](https://github.com/yetone/magpie/issues/124)已关，[窗口位置](https://github.com/yetone/magpie/issues/2785)仍开 | 标明记录的是已用、上限还是估算。保留偏好。不能把没报用量显示为免费 |
| [Pi](https://github.com/earendil-works/pi/tree/v1.12.0)工具循环 | [长会话性能](https://github.com/earendil-works/pi/issues/7730)、[单轮上下文过长](https://github.com/earendil-works/pi/issues/6879)已关 | 长材料分段，取数和统计留在本机，限制请求量。只重做失败的部分 |
| [Codex](https://developers.openai.com/codex/app/worktrees/)项目与本机交接，[Mira](https://mira.pro/docs)选择执行器与用量来源 | [Windows 弹窗](https://github.com/openai/codex/issues/48074)已关。Mira 未进行本轮源码审查 | 代码任务从需求直接进入项目草稿，进度在统一入口可达。不触碰用户其他应用账户 |
| [Hugging Face 步骤记忆](https://huggingface.co/docs/smolagents/en/tutorials/memory) | [并行部分成果丢失](https://github.com/huggingface/smolagents/issues/3566)仍开，[Dify 故障归属](https://github.com/langgenius/dify/issues/39151)已关 | 区分失败、依赖未满足和人工取消。已成功部分能单独继续用 |
| 开源知识工具 | [Open WebUI 材料范围](https://github.com/open-webui/open-webui/issues/26708)与[AnythingLLM 空成果](https://github.com/Mintplex-Labs/anything-llm/issues/7298)已关 | 发送前可看具体材料。无产物、空表、真正的空结果需能区分，提供补救路径 |

## 怎样避免“赢了榜单，交不了工作”

[知识工作基准设计研究](https://arxiv.org/abs/2605.23262)强调把活动与可验证的结论对应。[SpreadsheetBench 2](https://arxiv.org/abs/2606.29955)扩展到端到端任务。[GDP.xlsx](https://huggingface.co/datasets/surgeai/GDP.xlsx)完整集有 70 项，公开页只提供 3 项。不能把样例通过写成全套成绩。[OfficeQA](https://huggingface.co/datasets/databricks/officeqa)把问题映射到文档，检索是否找到来源和找到后是否算对是两个不同环节。

因此同时看第一次正确率、人工补救、再来一批、找出处、交给别人以及失败恢复。开发用的十个案例与提前冻结的新材料分开。用户偏好和行业第一仍需外部证据。
