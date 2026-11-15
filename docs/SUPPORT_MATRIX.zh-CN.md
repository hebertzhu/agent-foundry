# 支持矩阵

[English](./SUPPORT_MATRIX.md)

## 新时代工作流的范围

[新时代约定](../workflows/new-era/COMMAND.zh-CN.md)可阅读后手动适配。下列路径说明现有导出器实现，不代表本次改版重新完成了宿主运行验证。本次不改变全局 Codex 设置，不安装 hooks、MCP 或凭据。旧会话证据只适用于旧工作流，本次不新增宿主支持声明。

直接安装能力包和生成工作流资产分别说明，两者都不自动启动工作流。计划支持的宿主仍为计划状态。

## 支持等级

- **First-class**：已经有原生或直接 pack 安装流程
- **Generated**：仓库可以生成宿主所需的派生配置 / prompt 资产
- **Planned**：已经纳入目标，但当前还没实现

## 宿主矩阵

| 宿主 | 等级 | 当前路径 / 输出 | 说明 |
|---|---|---|---|
| Codex | First-class | `.codex/skills` | 原生 pack 复制流 |
| Claude Code | First-class | `.claude/skills` | 原生目录式安装 |
| GitHub Copilot coding agent / CLI | First-class | `.github/skills` | 对齐 GitHub Agent Skills 结构 |
| Cursor | Generated | `.cursor/rules/*.mdc` | 从 public skills 生成规则文件 |
| Gemini CLI | Generated | `.gemini/GEMINI.md` | 从 pack 摘要生成 context file |
| Windsurf | Planned | TBD | 公开 adapter 还未提交 |
| JetBrains + Copilot agent workflows | Planned | TBD | 等待更稳定的公开适配模式 |
| Cline / Roo Code | Planned | TBD | 计划通过 prompt/rule 导出层支持 |

## Workflow 打包矩阵

| 宿主 | Workflow 打包等级 | 当前路径 / 输出 | 说明 |
|---|---|---|---|
| Codex | Generated | `.codex/skills/agent-foundry-workflow-<workflow>` | 导出为生成式 Codex workflow skills，并包含 `SKILL.md` 与 `agents/openai.yaml` |
| Claude Code | Generated | `.claude/commands/agent-foundry/*.md` | 从 `workflows/` 导出为项目级 slash commands |
| GitHub Copilot coding agent / CLI | Generated | `.github/agents/*.agent.md` | 导出为可复用 custom agent profiles |
| Cursor | Generated | `.cursor/rules/agent-foundry-workflow-<workflow>.mdc` | 从 `workflows/` 导出为 workflow 专用的 Cursor rules |
| Gemini CLI | Generated | `.gemini/GEMINI.md` | 把 workflow 指引和所选 skills 一起导出到 Gemini 上下文文件 |
| Windsurf | Planned | TBD | 暂未公开实现 |
| JetBrains + Copilot agent workflows | Planned | TBD | 等待更稳定的公开适配模式 |
| Cline / Roo Code | Planned | TBD | 计划通过后续导出层支持 |

## 参考来源

- Codex skills：<https://developers.openai.com/codex/skills>
- Codex AGENTS.md：<https://developers.openai.com/codex/guides/agents-md>
- Claude Code slash commands：<https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- GitHub Copilot Agent Skills：<https://docs.github.com/en/copilot/concepts/agents/about-agent-skills>
- GitHub Copilot CLI：<https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-copilot-cli>
- Cursor Rules：<https://docs.cursor.com/en/context/rules>
- Codex CLI getting started：<https://help.openai.com/en/articles/11096431-openai-codex-ci-getting-started>
- Gemini CLI 官方仓库：<https://github.com/google-gemini/gemini-cli>

## Workflow glue 说明

仓库还额外提供了 `workflows/` 下的一组可复用工作流资产。

这组资产可以跨宿主复用，但只有上表里已经有提交导出路径的宿主，才应被视为 Generated workflow packaging。
