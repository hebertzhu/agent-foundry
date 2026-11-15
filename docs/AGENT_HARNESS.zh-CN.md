# Agent Harness

[English](./AGENT_HARNESS.md)

Harness 是编码 agent 外围的精简操作层。[新时代工作流](../workflows/new-era/COMMAND.zh-CN.md)定义默认行为：直接实现、按任务选择能力、明确授权、如实报告。

## 各产品面保持精简

| 产品面 | 职责 |
|---|---|
| 项目指令 | 稳定约束和授权边界，见[简短示例](../examples/codex/AGENTS.zh-CN.md)。 |
| `SKILL.md` | 明确触发条件、有效动作和停止边界。 |
| Skill references 与脚本 | 只在需要时加载的细节或确定性操作。 |
| `workflows/` | 可复用执行约定及明确请求的维护任务。 |
| Hooks、MCP、工具和 custom agents | 明确说明作用域的可选高权限集成。 |
| 评测资产 | 只证明实际评测过的版本与环境。 |

安装能力不等于安排执行。Skills 不凌驾于用户当前要求之上，项目要求和宿主安全边界仍然适用。

## 从私有到公开

抽取可复用行为，不复制配置目录。使用项目相对路径或占位符。移除个人语言偏好、账号与团队标识、私有服务地址、项目及客户事实、凭据和运行状态。

不导入认证文件、原始模型或 provider 设置、MCP 环境值、会话记录、记忆、日志或数据库。某台机器上存在工具，不代表公开支持该宿主。公开集成须有实际实现或明确的手动使用方法。

## 维护

阅读受影响源文件，直接修改，同步双语入口和目录元数据。仓库更新不改变用户现有安装。

测试、审查和发布评估按独立请求执行。用户要求时，选择与改动相关的检查并说明真实结果；不因指令改变就串行运行 doctors、dry-run、benchmark 或模拟会话。未跑的检查不能说通过。

此类任务使用[harness 维护](../workflows/agent-harness-maintenance/COMMAND.zh-CN.md)。只有真正的验收或发布请求才使用[发布证据检查](../workflows/release-evidence-check/COMMAND.zh-CN.md)。

## 宿主边界

[支持矩阵](./SUPPORT_MATRIX.zh-CN.md)说明已提交的导出路径。导出工具不安装全局 hooks、不配置 MCP、不改变模型选择，也不管理个人设置。旧版证据记录尚不能证明新时代工作流的运行兼容性。
