# Workflow Glue 证据

> 历史范围：本文描述旧版工作流，其中的分数、支持声明和发布文案没有为新时代改版重新验证。当前行为见[新版工作流](../workflows/new-era/COMMAND.zh-CN.md)。

[English](./WORKFLOW_GLUE_EVIDENCE.md)

- 生成时间: `2026-06-02T13:52:03Z`
- 仓库版本: `0.1.0`
- 工作流数量: `4`
- doctor 状态: `ok`
- 已 smoke test 的 generated 宿主数: `5`
- 真实会话 runs: `7`
- 其中成功 runs: `6`
- 其中阻塞/失败 runs: `1`
- 其中混合结果 runs: `0`
- 草稿会话 runs: `0`

## 证据范围

这份页面展示的是 **workflow packaging dry-run smoke test** 证据：它证明公开仓能为哪些宿主生成 workflow 资产、生成到哪里、以及 doctor 是否通过。

它不是用户真实生产会话的替代品，但它能把 workflow glue 从“仓内能力”升级成“可展示、可回归、可辩护的公开产品面”。

这里的真实会话证据既可以是 **成功执行证据**，也可以是 **真实阻塞证据**。关键是宿主行为被真实观察并被诚实记录，而不是被脑补成成功。

## 验证摘要

| 宿主 | Workflow 层级 | 适配方式 | Smoke test | 输出位置 |
|---|---|---|---|---|
| `codex` | `generated` | `workflow-skill-export` | `ok` | `.codex/skills/agent-foundry-workflow-<workflow>` |
| `claude` | `generated` | `commands-markdown-export` | `ok` | `.claude/commands/agent-foundry` |
| `copilot` | `generated` | `custom-agent-export` | `ok` | `.github/agents` |
| `cursor` | `generated` | `workflow-rules-export` | `ok` | `.cursor/rules/agent-foundry-workflow-<workflow>.mdc` |
| `gemini-cli` | `generated` | `context-export` | `ok` | `.gemini/GEMINI.md` |
| `windsurf` | `planned` | `tbd` | `planned` | `n/a` |
| `jetbrains-copilot` | `planned` | `tbd` | `planned` | `n/a` |
| `cline-roo` | `planned` | `tbd` | `planned` | `n/a` |

## 已验证的 generated 宿主

### codex

- 适配方式: `workflow-skill-export`
- 导出目标: `.codex/skills/agent-foundry-workflow-<workflow>`
- Smoke test: `ok`
- 工作流数量: `4`
- 说明: 把 `workflows/` 里的工作流资产生成为 Codex workflow skills，并附带 `SKILL.md` 与可选的 `agents/openai.yaml` 元数据。

#### 示例导出路径

- `benchmark-refresh` → `.codex/skills/agent-foundry-workflow-benchmark-refresh` （生成 `SKILL.md, agents/openai.yaml`）
- `agent-harness-maintenance` → `.codex/skills/agent-foundry-workflow-agent-harness-maintenance` （生成 `SKILL.md, agents/openai.yaml`）
- `release-evidence-check` → `.codex/skills/agent-foundry-workflow-release-evidence-check` （生成 `SKILL.md, agents/openai.yaml`）
- `skill-pack-maintenance` → `.codex/skills/agent-foundry-workflow-skill-pack-maintenance` （生成 `SKILL.md, agents/openai.yaml`）

### claude

- 适配方式: `commands-markdown-export`
- 导出目标: `.claude/commands/agent-foundry`
- Smoke test: `ok`
- 工作流数量: `4`
- 说明: 把 workflow 资产生成为 `.claude/commands/agent-foundry` 下的项目级 slash commands。

#### 示例导出路径

- `benchmark-refresh` → `.claude/commands/agent-foundry/benchmark-refresh.md`
- `agent-harness-maintenance` → `.claude/commands/agent-foundry/agent-harness-maintenance.md`
- `release-evidence-check` → `.claude/commands/agent-foundry/release-evidence-check.md`
- `skill-pack-maintenance` → `.claude/commands/agent-foundry/skill-pack-maintenance.md`

### copilot

- 适配方式: `custom-agent-export`
- 导出目标: `.github/agents`
- Smoke test: `ok`
- 工作流数量: `4`
- 说明: 把 workflow 资产生成为 `.github/agents` 下可复用的 Copilot custom agent profiles。

#### 示例导出路径

- `benchmark-refresh` → `.github/agents/agent-foundry-benchmark-refresh.agent.md`
- `agent-harness-maintenance` → `.github/agents/agent-foundry-agent-harness-maintenance.agent.md`
- `release-evidence-check` → `.github/agents/agent-foundry-release-evidence-check.agent.md`
- `skill-pack-maintenance` → `.github/agents/agent-foundry-skill-pack-maintenance.agent.md`

### cursor

- 适配方式: `workflow-rules-export`
- 导出目标: `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`
- Smoke test: `ok`
- 工作流数量: `4`
- 说明: 把 `workflows/` 里的工作流资产生成为 `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`。

#### 示例导出路径

- `benchmark-refresh` → `.cursor/rules/agent-foundry-workflow-benchmark-refresh.mdc`
- `agent-harness-maintenance` → `.cursor/rules/agent-foundry-workflow-agent-harness-maintenance.mdc`
- `release-evidence-check` → `.cursor/rules/agent-foundry-workflow-release-evidence-check.mdc`
- `skill-pack-maintenance` → `.cursor/rules/agent-foundry-workflow-skill-pack-maintenance.mdc`

### gemini-cli

- 适配方式: `context-export`
- 导出目标: `.gemini/GEMINI.md`
- Smoke test: `ok`
- 工作流数量: `4`
- 说明: 把 workflow 指引和所选 skill 上下文一起导出到 `.gemini/GEMINI.md`。

#### 示例导出路径

- `engineering-workflow` → `.gemini/GEMINI.md`

## 其余宿主

- `windsurf` — `planned` — workflow 打包已列入计划，但还没有公开实现。
- `jetbrains-copilot` — `planned` — workflow 打包在等待更稳定的 JetBrains 公共 agent 模式。
- `cline-roo` — `planned` — workflow 打包计划通过后续导出层接入。

## 真实 session 证据

| Run | 宿主 | 结果 | 证据类型 | 工作流 | 路径 |
|---|---|---|---|---|---|
| `codex-workflow-session-v1` | `codex` | `passed` | `manual-transcript-review` | `benchmark-refresh:passed` | `runs/codex-workflow-session-v1` |
| `codex-workflow-session-v2` | `codex` | `passed` | `manual-transcript-review` | `release-evidence-check:passed` | `runs/codex-workflow-session-v2` |
| `codex-workflow-session-v3` | `codex` | `passed` | `manual-transcript-review` | `skill-pack-maintenance:passed` | `runs/codex-workflow-session-v3` |
| `copilot-workflow-session-v1` | `copilot` | `failed` | `manual-transcript-review` | `release-evidence-check:failed` | `runs/copilot-workflow-session-v1` |
| `cursor-workflow-session-v1` | `cursor` | `passed` | `semi-automated-host-run` | `release-evidence-check:passed` | `runs/cursor-workflow-session-v1` |
| `cursor-workflow-session-v2` | `cursor` | `passed` | `semi-automated-host-run` | `benchmark-refresh:passed` | `runs/cursor-workflow-session-v2` |
| `cursor-workflow-session-v3` | `cursor` | `passed` | `semi-automated-host-run` | `skill-pack-maintenance:passed` | `runs/cursor-workflow-session-v3` |

## 草稿会话证据

当前还没有 workflow 草稿 run。

## 下一步的诚实动作

先在 `workflows/drafts/` 下搭一条新的草稿 run，用真实宿主行为回填，再提升到 `workflows/runs/`，最后重生成本页。

- `python scripts/scaffold_workflow_session_run.py --run-id <next-run-id> --host <host> --workflow <workflow-id>`
- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id>`
- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id> --promote-target workflows/runs`
- `python scripts/build_workflow_glue_evidence_report.py`

- `docs/WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md`

## 官方参考

- <https://developers.openai.com/codex/skills>
- <https://developers.openai.com/codex/guides/agents-md>
- <https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- <https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>
- <https://docs.cursor.com/en/context/rules>
- <https://github.com/google-gemini/gemini-cli>

## 重生成

- `python scripts/workflow_glue_doctor.py`
- `python scripts/build_workflow_glue_evidence_report.py`
