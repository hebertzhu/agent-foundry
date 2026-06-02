# Workflow Glue

[English](./WORKFLOW_GLUE.md)

## 这一层是什么

仓库现在在 `workflows/` 下补了一层小型的 **workflow glue** 资产。

它的作用，是把仓库从“skill pack 合集”往“可复用操作面”推进一步。

## 重要范围说明

这些 workflow 资产当前是：

- **public-ready**
- **可复制迁移**
- **当前已实现的 workflow 宿主都可导出**

目前这指的是：Codex、Claude Code、GitHub Copilot、Cursor、Gemini CLI 都已有明确的 workflow 导出目标。

它们**不会**自动把某个 host 从 `planned` 升级成 `first-class` 支持。它们是带明确导出层的可复用工作流资产，不代表每个宿主都拥有同等级的原生命令面。

## 当前包含的工作流

- `agent-harness-maintenance`
- `benchmark-refresh`
- `release-evidence-check`
- `skill-pack-maintenance`

机器可读索引见 `catalog/workflows.json`。

## 校验命令

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

## 当前导出路径

- Codex：`.codex/skills/agent-foundry-workflow-<workflow>/`
- Cursor：`.cursor/rules/agent-foundry-workflow-<workflow>.mdc`
- Gemini CLI：`.gemini/GEMINI.md`
- Claude Code：`.claude/commands/agent-foundry/*.md`
- GitHub Copilot：`.github/agents/*.agent.md`

旧的 `skills-public` workflow 前缀仍然保留回滚兼容，但新的导出路径统一使用 `agent-foundry`。

另见：[`WORKFLOW_GLUE_EVIDENCE.zh-CN.md`](./WORKFLOW_GLUE_EVIDENCE.zh-CN.md) 与 [`WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md`](./WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md)

## 官方依据

- Codex skills：<https://developers.openai.com/codex/skills>
- Codex AGENTS.md：<https://developers.openai.com/codex/guides/agents-md>
- Claude Code slash commands：<https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- GitHub Copilot custom agents：<https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>

## 为什么这一步重要

和更强调 workflow 的公开仓相比，这一层补上了部分差距：

- 可复用的命令序列
- 更明确的维护闭环
- 更清晰的公开证据刷新路径
- 覆盖根指令、skills、hooks、tools、workflow glue 与 evidence 的可移植 agent harness 维护循环
- 生成式 Codex workflow skills
- 独立的 workflow glue 证据页面

下一步应该是把 generated 支持扩到更多 planned 宿主，并补更强的真实会话级证据，而不是继续只堆 Markdown。
