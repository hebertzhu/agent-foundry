# 06　复用决策与许可

[返回目录](README.md) · [3.x 复用记录](../06-sources.md)

原则是复用能验证、能维护、能合法交付的最小单元。优先采用发布的包、稳定协议和小型独立函数。不要把整套桌面应用、账户配置和营销内容复制进工作台。下表列出实施前查看的候选，最终进入发行包的内容以锁文件、源文件头和随包许可为准。

| 上游切片 | 授权与版本 | 决策 |
| --- | --- | --- |
| [jsdiff](https://github.com/kpdecker/jsdiff) 的 `diffArrays` | [BSD-3-Clause](https://github.com/kpdecker/jsdiff/blob/master/LICENSE)，npm diff 10.0.1 候选 | 引入段落序列比较。保留署名、使用条件和免责条款。Arcbolt 负责源坐标、限额、展示与重建验收 |
| [T3 Code 的差异摘录](https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/diffExcerpt.ts) | [MIT](https://github.com/pingdotgg/t3code/blob/v0.1.18/LICENSE) | 评估摘取选中行给下次代码任务，保留行号、截断标记与输入边界。继续使用已有排序和旧编码检测 |
| [Orca 的可取消等待](https://github.com/stablyai/orca/blob/v1.4.329/src/shared/concurrency/abort-aware-delay.ts)和[优先级信号量](https://github.com/stablyai/orca/blob/v1.4.329/src/shared/concurrency/priority-semaphore.ts) | [MIT](https://github.com/stablyai/orca/blob/v1.4.329/LICENSE) | 移植匹配的并发与停止工具。取消后的重试还要检查信号。原有有界并发保留 |
| [CC Switch 预设族](https://github.com/farion1231/cc-switch/blob/v4.0.66/src/config/presetFamilies.ts) | [MIT](https://github.com/farion1231/cc-switch/blob/v4.0.66/LICENSE) | 复用现有别名，地区和方案只负责展示。连接地址和实际模型由用户选择，不复制整份供应商目录 |
| [Magpie 价格预留](https://github.com/yetone/magpie/blob/v0.1.8128/internal/budget/hold_price.go) | [MIT](https://github.com/yetone/magpie/blob/v0.1.8128/LICENSE) | 吸收“预留与实耗分开”的做法。未知价格不猜固定高价。已有日期处理与本机网关接入继续使用 |
| [Pi](https://github.com/earendil-works/pi/tree/v1.12.0/packages) | [MIT](https://github.com/earendil-works/pi/blob/v1.12.0/LICENSE) | 已有 SDK 与 MCP 继续用。持久化以本机已有步骤记录为准，避免强依赖仍在变化的运行时 |
| [Codex exec](https://github.com/openai/codex/tree/rust-v0.180.0/codex-rs/exec) 和 [HF smolagents](https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/memory.py) | [Apache-2.0](https://github.com/openai/codex/blob/rust-v0.180.0/LICENSE) / [Apache-2.0](https://github.com/huggingface/smolagents/blob/v1.26.2/LICENSE) | 接入用户现有 CLI，参考分步记忆。避免复制账号和凭据处理，也不增加整套 Python 运行环境 |
| [daff](https://github.com/paulfitz/daff/blob/v1.4.2/coopy/Index.hx) 与 [csv-diff](https://github.com/simonw/csv-diff/blob/main/csv_diff/__init__.py) | 直接运行发行包作外部参考 | 对照计数用。业务需要完整保留无法唯一匹配的双方、复合键边界和源坐标，核心业务匹配单独实现并交叉核对 |
| [Mira](https://mira.pro/docs/team-guides/work-side-by-side)、[Linear](https://linear.app/changelog/2021-12-02-workspace-templates) 和 Office | 查阅公开产品文档 | 借鉴工作步骤。无明确再分发许可时只设计通用交互，不复制源码、插画或商标 |

## 切片进入仓库的条件

- 标注来源链接、版本、版权与本地修改。核对现有许可证和实际版本的版权人，新增差异单独保留。包锁定版本，检查最终交付的浏览器包和本机包中也有通知。不得暗示任何上游认可本产品。
- 比较代码接受未知输入。引入前测无变化、长重复、极端编辑距离、超时、取消和错误回退。来自上游的字符串照常转义。
- 公开材料分开处理许可。内置示例使用原创虚构数据或已有 CC0 观测。其他数据集和论坛题默认只存标识、固定链接、校验值、复算步骤与汇总，避免把附件或参考答案上传到公开仓库。第三方 API 使用权与代码开源许可分开。
- 本轮设计素材检索涉及 Tool Calls 3、Agent Approval 2、Comments 3。只看预览，不将商业源码放入 MIT 仓库。保留已有商标工程与自制示例图。
