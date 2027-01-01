# 复用决定和来源

截至 2027 年 1 月 1 日，先查已发布版本和相应源文件。此表是选择清单。标为候选的项需在实际使用、构建和再分发检查后才能进入交付记录。版本以链接所指为准。

| 来源 | 核过的实现与许可 | 选择标准 |
| --- | --- | --- |
| T3 Code v0.1.18 | [容量格式](https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/formatBytes.ts)、[用量单位](https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/usageFormat.ts)、[MIT](https://github.com/pingdotgg/t3code/blob/v0.1.18/LICENSE) | 可直接移植容量和取整后单位转换。保留 [T3 Tools 声明](../../../licenses/T3Code.txt)，标明裁剪和本地化。沿用已有搜索和上下文代码 |
| Orca v1.4.329 | [引文边界](https://github.com/stablyai/orca/blob/v1.4.329/src/shared/quoted-text-fence.ts)、[列表区间统计](https://github.com/stablyai/orca/blob/v1.4.329/src/shared/sidebar-list/lineage-range-aggregate.ts)、[MIT](https://github.com/stablyai/orca/blob/v1.4.329/LICENSE) | 选用适合交接材料的边界处理，注明 [Lovecast](../../../licenses/Orca.txt)。新列表规模不需要时不引入区间树。继续用现有可停止等待和并发队列 |
| CC Switch v4.0.67 | [供应商能力判断](https://github.com/farion1231/cc-switch/blob/v4.0.67/src/utils/providerCapabilities.ts)、[MIT](https://github.com/farion1231/cc-switch/blob/v4.0.67/LICENSE) | 配置展示和可执行能力应区分。其官方账户的具体判断依赖自家存储，继续用已有的[预设映射来源](../../../licenses/CCSwitch.txt)，不复制其账号状态 |
| Magpie v0.1.8179 | [预算预留](https://github.com/yetone/magpie/blob/v0.1.8179/internal/budget/hold_price.go)、[近期请求文本](https://github.com/yetone/magpie/blob/v0.1.8179/internal/textkeep/textkeep.go)、[MIT](https://github.com/yetone/magpie/blob/v0.1.8179/LICENSE) | Go 服务与现有运行时不同。参考用量边界，复用已存在的适配和[声明](../../../licenses/Magpie.txt)。不引入假设价格，不重复保存请求原文 |
| Pi v1.12.0 | [代理循环](https://github.com/earendil-works/pi/blob/v1.12.0/packages/agent/src/agent-loop.ts)、[兼容入口](https://github.com/earendil-works/pi/blob/v1.12.0/packages/ai/src/compat.ts)、[许可](../../../licenses/Pi.txt) | 沿用现有 agent、AI、MCP SDK 和本机 CLI。运行前实际探测支持的任务。办公任务不借此取得项目写权限 |
| D3 Array v3.2.5 | [分位数](https://github.com/d3/d3-array/blob/v3.2.5/src/quantile.js)、[样本方差](https://github.com/d3/d3-array/blob/v3.2.5/src/variance.js)、[ISC](https://github.com/d3/d3-array/blob/v3.2.5/LICENSE) | 优先用发布包中的原函数。有限数字输入，使用通用统计样例与独立程序交叉核对。与 [simple-statistics](https://github.com/simple-statistics/simple-statistics) 比较时注意分位数约定不同 |
| chrono-node v2.10.4 | [中](https://github.com/wanasit/chrono/blob/v2.10.4/src/locales/zh/index.ts)、[英](https://github.com/wanasit/chrono/blob/v2.10.4/src/locales/en/index.ts)、[MIT](https://github.com/wanasit/chrono/blob/v2.10.4/LICENSE.txt) | 仅在语种覆盖、长输入和首屏体积合适时引入。没有年份的原话不根据运行日期自动赋值，中文空格日期先检查最小修正是否足够 |
| DuckDB-Wasm、Arquero | [浏览器运行与 Arrow](https://duckdb.org/docs/stable/clients/wasm/overview)、[Arquero BSD-3-Clause](https://github.com/uwdata/arquero/blob/main/LICENSE) | 如需浏览器大表联接可独立测量。现有可复用的逐行修正和审查逻辑应保留。不能为了简单分母再引入整套执行器 |
| Codex、Mira、OpenWork 和 HF | [Codex 工作树](https://developers.openai.com/codex/app/worktrees/)、[Mira](https://mira.pro/docs)、[OpenWork](https://github.com/different-ai/openwork/tree/v0.18.85)、[HF 记忆](https://huggingface.co/docs/smolagents/en/tutorials/memory) | 兼容用户已有工具和文件，参考服务边界。没有明确授权的商业代码、图标和界面资源不打包。引用不表示官方认可 |

## 可用设计材料

光际素材库已核对可检索范围和单项状态，沿用用户此前选定的三项。此次只看说明与预览。下列均标为可交付源码，无法据此推断允许在公开 MIT 项目中重新分发。未经许可不下载或纳入付费源码。当前项目使用原生模块和现有 Lucide 图标，优先用已有实现。

- [Prompt Input 5](https://site.txbai.com/reactbits/pro/prompt-input-5) 将文件与需求放在同一输入区域。
- [App Sidebar 1](https://site.txbai.com/reactbits/pro/app-sidebar-1) 侧栏分组折叠。
- [Command Menu 1](https://site.txbai.com/reactbits/pro/command-menu-1) 根据类别呈现检索结果。

## 发布前核对

直接取用的代码在模块头写清仓库、版本、源文件和改动。保留适用的版权和许可条文，检查静态站、离线包与本机发布包确有相应通知。依赖使用精确版本和锁文件，按实际构建结果核对传递依赖。原始数据与代码许可分开处理。公开资料不等于可重新分发全部附件，发布时使用原创案例、允许分发的样例和必要的来源索引。
