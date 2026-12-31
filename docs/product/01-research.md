# 01 · 为什么换到 Arcbolt

[规划目录](README.md) · [下一篇　产品定义](02-product.md)

**可检验的选择理由是，用户交一份材料，拿回能改、能查出处、能交接的成品。下一次换一份数据还能沿用同一套做法。** 在自己的表格上点开一个数字，看到哪些行算进了它，修改结论后直接交付。开发者点开一个改动，看到通过的检查，采用后还能撤回。两种人用的是同一个决定过程。

研究截面为 2026-12-31。比较基线为 Arcbolt [fc3f701](https://github.com/hebertzhu/arcbolt/tree/fc3f70121e614bbd64ac608c449b54db2377deb7)。本文在开发前冻结，记录假设和证据。发布时以交付记录为准。

## 如何取证

1. 查看官方发行版、用户手册、许可和具体模块。锁定版本方便复查。Mira 以 mira.pro 的工作台为准，Pi 指 Earendil 的编码代理和 SDK。没有以同名项目替代。
2. 对五个公开仓库分别按 2026-05-01 以来的 issue、按反应数排序，取前六条，阅读其中与目标有关的报告。包含已关闭、功能请求和维护者公告。样本受语言、热度和项目体量影响，不代表问题频率，也不能推断当前版本仍有缺陷。
3. 对照知识工作产品和公开任务，寻找会阻止初次使用、影响交付或导致重复劳动的环节。参考产品文档只说明其提供的能力。未做竞品同机盲测，也没有访谈留存数据。
4. 对照本仓库既有可运行路径。用明确的输入、判定条件和失败例替代星数、截图数及宣传语。具体见[实验协议](05-evaluation.md)。

## 用户目前为什么会留下来用别家

| 产品及可复查版本 | 已经做好的事 | Arcbolt 2 的差距 | 新版必须证明的价值 |
| --- | --- | --- | --- |
| [T3 Code 0.1.18](https://github.com/pingdotgg/t3code/blob/v0.1.18/docs/user/README.md) | 主机管理本地工具，多端接入。项目、对话、源码审阅放在一起 | 只能从本机网页进入。跨项目搜索、对话连续性弱 | 输入几字能回到一个任务，知道当前步骤、失败点和下一步 |
| [Magpie 0.1.8106](https://github.com/yetone/magpie/tree/v0.1.8106) | 路由组、预算、用量、隐私处理，共用工具库 | 只连接现有代理地址，接力按整轮发生 | 选主用、备用及评审，展示每次用谁、传什么、为什么切换、费用是否有依据 |
| [CC Switch 4.0.66](https://github.com/farion1231/cc-switch/tree/v4.0.66) | 丰富预设，供应商、MCP、技能、提示词与用量可集中管理 | 新用户先学环境变量、地址、模型名。没有可迁移的完整工作方法 | 中文、英文、旧称能搜到供应商。配置可验证，可复用，不泄露值，不破坏外部客户端 |
| [Orca 1.4.328](https://github.com/stablyai/orca/tree/v1.4.328) | 并行工作区、审阅批注、聊天与终端、远程和移动端 | 同一题做多份。缺少把独立工作分开再合并的能力 | 两项不同工作可并行，结果归入一份可复核报告。失败只重做有关步骤 |
| [Pi 1.12.0](https://github.com/earendil-works/pi/tree/v1.12.0/packages) | 可组合的模型与代理 SDK、扩展和工具 | 已用核心与兼容接口，跨协议和控制上下文仍薄弱 | 保留 SDK，任务有边界，主动取消和超时可区分。轻任务不强上多代理 |
| [Mira 工作台](https://mira.pro/docs/concepts) · [多人接手](https://mira.pro/docs/team-guides/work-side-by-side) | 本地、团队和云空间分层，文件旁可评论，换人继续 | 没有共享主机、账号权限、团队空间 | 先做到不依赖同一台电脑或服务商就能传递成果和批注，明确离线协作的限制 |
| [Codex 非交互执行](https://developers.openai.com/codex/noninteractive/) | 临时会话、执行权限与结构化输出适合连接原有开发流程 | 能调用 CLI，但要求先选 Git 项目 | 已登录工具也能处理明确选中的日常材料，失败能看见，代码验收不降级 |

**取舍**　只想改全局供应商、使用云虚拟机、实时同屏或完整 IDE 时，上述专门产品仍然有吸引力。仅为高度可定制的命令行代理，Pi 已很强。迁移理由应当在用户第一次交付和第二次复用时成立，不能要求用户先迁移账户或中断原有工作。

## 把具体投诉转成回归场景

| 公开讨论 | 只提取可观察到的需求 | 要验证的场景 |
| --- | --- | --- |
| T3 [#27443](https://github.com/pingdotgg/t3code/issues/27443) · [#2736](https://github.com/pingdotgg/t3code/issues/2736) | 切回工作时能看到进展。知道哪些能力被发现 | 建任务后立即切走、重连，空列表说明检测范围 |
| Magpie [#4926](https://github.com/yetone/magpie/issues/4926) · [#4770](https://github.com/yetone/magpie/issues/4770) | 配置过密，长期运行的性能值得单独测 | 首屏只有一个主操作，解析和导出按需加载，空闲没有忙轮询 |
| CC Switch [#7932](https://github.com/farion1231/cc-switch/issues/7932) · [#3943](https://github.com/farion1231/cc-switch/issues/3943) | 老用户重视熟悉路径，有人已有中间网关 | 能继续用旧配置。自填兼容地址，看到协议和目标主机 |
| Orca [#23227](https://github.com/stablyai/orca/issues/23227) · [#7754](https://github.com/stablyai/orca/issues/7754) · [#3035](https://github.com/stablyai/orca/issues/3035) | 每个项目希望记住自己的选择。审阅时要能搜和改 | 两个项目来回切换不串配置。定位到文件、改动、强制复验。不要把编辑器称为完整 LSP |
| Pi [#4945](https://github.com/earendil-works/pi/issues/4945) · [#6879](https://github.com/earendil-works/pi/issues/6879) · [#13002](https://github.com/earendil-works/pi/issues/13002) | 卡住、上下文过长和启动干扰都消耗注意力 | 有取消和超时。材料选择与截断可见。打开后直接工作 |

## 跨领域产品改变了哪些决定

- [Google Notebook 的来源导航](https://support.google.com/notebooklm/answer/16179559?hl=en)让读者从回答返回原文。Arcbolt 要让汇总值也能回到参与计算的行，并明确排除项。引用存在不等于陈述准确。
- [Claude 的统一入口](https://support.claude.com/en/articles/16761823-claude-cowork-and-chat-are-one-claude)和[文件访问说明](https://support.claude.com/en/articles/13364135-getting-started-with-cowork)提示我们，用户首先关心目标和材料范围。默认只用选中的文件，不能把一个目录的权限隐藏在“帮我分析”背后。
- [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm)让本地知识和多模型成为可选基础设施。[Dify](https://github.com/langgenius/dify)及其[人工输入节点](https://docs.dify.ai/en/use-dify/nodes/human-input)展示可重复流程与人的决定如何结合。首用无需构建流程图，完成后才建议另存做法。
- [GDPval](https://openai.com/index/gdpval/)涉及 44 个职业，[公开集合](https://huggingface.co/datasets/openai/gdpval)提供任务和参考材料。真实交付有格式要求。因此同时检查 Office 文件可打开、数字类型正确、文字可改。引用其方法不等于获得官方评分。
- [SpreadsheetBench](https://github.com/RUCKBReasoning/SpreadsheetBench)的 912 道题提醒我们，一组数据上的答案不能证明方法正确。换行序、重复、空值和第二个文件再跑，答案应随之改变。
- [Nielsen Norman Group 的状态可见性](https://www.nngroup.com/articles/visibility-system-status/)与 [WAI 对话框模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)直接决定焦点、取消和错误恢复。不能只用颜色或一个旋转图标说明结果。

## 为何有时只用一个模型，甚至不用模型

[Anthropic 的工作流研究](https://www.anthropic.com/research/building-effective-agents)区分了预定步骤和自主决策。其[多代理研究报告](https://www.anthropic.com/engineering/multi-agent-research-system)记录了明显的额外用量，具体倍数不能外推到这里。Arcbolt [已有小样本](../evidence.md)中，两次接力总时长均高于直接交给完成者。过去的实验只能说明接手可行。

因此分三档。数字交给确定性计算，写作可让一个模型起草。确有独立子题或不同审阅视角时，再让多个角色协作，展示额外请求。失败补充差异和检查摘要，避免无限叠加全文。参考[长任务交接](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)、[上下文管理](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)及[执行评估](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)。

## 尚待验证

技术演练只能验证功能。财务运营是否愿意换掉透视表、研究员是否相信定位、团队是否接受文件交接、首次成功后是否复用，需要目标用户盲测。没有这些记录就不声称留存、市场优势或世界排名。
