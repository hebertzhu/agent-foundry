# Agent Harness

[English](./AGENT_HARNESS.md)

Agent harness 指 AI coding agent 外围的小型操作层：根指令、skills、rules、hooks、custom agents、tool 配置和验证证据。

目标不是公开某个人的私有工作习惯，而是把可重复的 agent 操作方式转成公开、可移植、可测试的资产。

## 设计规则

| 规则 | 含义 |
|---|---|
| 根入口保持短小 | 根指令文件只放稳定边界和 repo 级规则。 |
| 渐进披露 | 详细指南、示例、脚本和 references 只在任务需要时加载。 |
| 区分信任层级 | hooks、MCP servers、scripts、custom agents 和第三方 skills 都是高权限面。 |
| 优先窄检查 | Guardrail 应使用限定 matcher、短 timeout、可解析输出和确定性逻辑。 |
| 新鲜验证 | Ready 声明必须基于当前 doctor 输出、dry-run、smoke test 或真实 session 证据。 |
| 公开资产保持中性 | 不发布私有路径、个人习惯、密钥、私有 repo 事实，或没有证据的宿主能力声明。 |

## 产品面地图

| 产品面 | 最适合放什么 | 维护检查 |
|---|---|---|
| `AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、repository custom instructions | 稳定 repo 级约束和公开边界。 | 每条规则是否都足够通用，适合大多数任务加载？ |
| Skills 和 rules | 特定任务的路由、workflow 指令和可复用能力包。 | 触发条件是否短、清晰，并有正反样例支撑？ |
| `references/`、`scripts/`、`assets/` | 详细指南、确定性 helper、模板和示例。 | `SKILL.md` 是否保持短小，而深层材料仍可发现？ |
| Hooks 和 guardrails | 风险动作、格式门禁、审计日志和完成检查。 | Matcher 是否足够窄，输出是否可解析，失败模式是否明确？ |
| MCP 和 tool config | 带明确信任边界和作用域的外部能力。 | 凭证是否排除，工具范围是否写清，写入路径是否有意为之？ |
| Custom agents 和 subagents | 面向探索、review、实现、文档或验证的聚焦角色。 | 角色是否足够窄，工具访问是否受限，fan-out 是否可控？ |
| Workflow glue | 可跨宿主导出的多步骤命令链。 | Workflow 是否定义了使用场景、命令和输出契约？ |
| Evidence | Doctor 输出、dry-run、benchmark runs、workflow sessions 和已知缺口。 | 声明是否基于当前证据，而不是过期记忆？ |

## 更新闭环

| 步骤 | 动作 | 输出 |
|---|---|---|
| 1. 盘点 | 列出当前根指令、skills / rules、hooks、host adapters、workflow glue 和 evidence。 | 受影响产品面清单。 |
| 2. 过滤 | 将候选改动分为 `Adopt`、`Adapt` 或 `Reject`。 | 只有通用、安全、可复用的想法继续。 |
| 3. 路由 | 把每条规则放到最小正确产品面。 | 短根规则、聚焦 skills、深层 references 或确定性 scripts。 |
| 4. 小批次编辑 | 一次只改一个产品面家族。 | 可 review 的 diff 和清晰回滚点。 |
| 5. 验证 | 按需运行宿主解析器、doctor、dry-run、hook 模拟或真实 session。 | 带精确命令的新鲜证据。 |
| 6. 诚实发布 | 只把 docs、catalog 和支持声明更新到已验证层级。 | 清晰状态：first-class、generated、manual、planned 或 unverified。 |

## 公开安全过滤器

| 应拒绝或改写 | 更安全的公开形态 |
|---|---|
| 个人写作偏好或私有团队习惯 | 中性的输出契约或贡献规则。 |
| 机器专属路径 | `/path/to/project`、`<repo-root>` 或文档化安装目标。 |
| 私有项目事实 | 不暴露产品、客户或内部架构的通用示例。 |
| 带宽泛 shell 权限的 hook 脚本 | 带限定 matcher、timeout 和明确 decision 的窄 command hook。 |
| 直接安装第三方 skills | 先做来源审查，再抽取成局部可复用 skill 或 reference。 |
| 宣称某个 host 完全支持 | 用实现或已记录 manual workflow 支撑的支持级别措辞。 |

## 宿主映射

| 宿主 | 根指令 | Skills 或 rules | Hooks 或 guards | 本仓库 workflow 导出 |
|---|---|---|---|---|
| Codex | `AGENTS.md` | `.agents/skills` 或导出的 `.codex/skills` | 可用时使用 Codex hooks 与 config | Generated workflow skill |
| Claude Code | `CLAUDE.md` 和 rules | `.claude/skills` | settings 中的 lifecycle hooks | Generated slash command |
| GitHub Copilot | Repository instructions 与 `AGENTS.md` 支持 | `.github/skills` | 通过 custom agents、tools 和 CI 做 guardrail | Generated custom agent profile |
| Cursor | Project rules | `.cursor/rules/*.mdc` | 使用 project rules 与外部验证 scripts | Generated workflow rule |
| Gemini CLI | `GEMINI.md` | Context export | 外部验证 scripts | Merged context export |

## 最小验证命令

```bash
python scripts/workflow_glue_doctor.py
python scripts/maintenance_doctor.py --changed-host codex --changed-host cursor
python scripts/release_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --include-workflows --dry-run
python scripts/install_pack.py --host cursor --pack engineering-workflow --target . --include-workflows --dry-run
```

如果 hooks 或 host config 发生变化，还要验证对应宿主的原生配置格式，并模拟一个允许案例和一个阻断案例。

## 相关 workflow

更新公开 agent harness 资产时，使用 [`workflows/agent-harness-maintenance/COMMAND.zh-CN.md`](../workflows/agent-harness-maintenance/COMMAND.zh-CN.md)。

## 官方参考

- Codex AGENTS.md：<https://developers.openai.com/codex/guides/agents-md>
- Codex skills：<https://developers.openai.com/codex/skills>
- Codex hooks：<https://developers.openai.com/codex/hooks>
- Claude Code hooks：<https://docs.anthropic.com/en/docs/claude-code/hooks>
- GitHub Copilot custom agents：<https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>
- GitHub Copilot agent skills：<https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills>
- Cursor rules：<https://docs.cursor.com/en/context/rules>
- Gemini CLI：<https://github.com/google-gemini/gemini-cli>
