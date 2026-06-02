# Agent Harness Maintenance

## 什么时候用

- 可复用 agent 操作层发生变化，包括根指令、skills、rules、hooks、custom agents、MCP / tool 配置或 workflow glue
- 需要把私有或本地 agent workflow 转换成公开、可移植资产
- 某个 host adapter、导出的 workflow 或 guardrail 准备被描述为安全、可复用或 ready

不要用这个 workflow 发布个人偏好、私有 prompts、私有项目事实、密钥或机器专属路径。

## 推荐流程

1. 先盘点当前公开产品面：

```bash
git status --short
python scripts/install_pack.py --list-hosts
python scripts/install_pack.py --list-workflows
python scripts/workflow_glue_doctor.py
```

2. 对每个候选改动做分级：

| 决策 | 适用场景 |
|---|---|
| `Adopt` | 通用、低风险、可以直接进入公开文档的规则。 |
| `Adapt` | 有价值，但应转成短规则、workflow、reference、script 或验证清单的做法。 |
| `Reject` | 私有、过宽、不安全、重复、未经验证，或没有证据支撑的宿主专属做法。 |

3. 把内容放到最小正确产品面：

| 产品面 | 放什么 | 不放什么 |
|---|---|---|
| `AGENTS.md` 或同类根指令 | 稳定的 repo 级约束和公开边界。 | 长模板、一次性任务细节、私有上下文。 |
| `skills/<skill>/SKILL.md` | 短触发条件、范围和执行契约。 | 长 API 文档、大段示例、宽泛背景说明。 |
| `skills/<skill>/references/`、`scripts/`、`assets/` | 详细指南、确定性 helper、模板和示例。 | 每次任务都必须加载的内容。 |
| `workflows/<workflow>/COMMAND.md` | 可重复的多步骤命令链和输出契约。 | 没有 adapter 或证据支撑的宿主能力声明。 |
| Hooks 与 guardrails | 带限定 matcher、timeout 和可解析输出的窄确定性检查。 | 宽泛 shell 权限、密钥、不透明副作用或不可逆动作。 |
| Docs 与 evidence | 公开说明、支持级别、验证命令和诚实缺口。 | 私有路径、私有 repo 名、个人习惯、过期声明。 |

4. 验证受影响层：

```bash
python scripts/workflow_glue_doctor.py
python scripts/maintenance_doctor.py --changed-host codex --changed-host cursor
python scripts/release_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --include-workflows --dry-run
python scripts/install_pack.py --host cursor --pack engineering-workflow --target . --include-workflows --dry-run
```

如果 hooks 或 host config 文件发生变化，还要用对应宿主的原生格式解析配置，并至少模拟一个允许案例和一个阻断案例，再声明 guardrail 生效。

## 输出标准

至少要说明：

- 哪些 harness 产品面发生了变化
- 哪些内容被 adopted、adapted、rejected
- 哪些验证命令已执行，以及结果是什么
- 哪些支持声明仍属于 manual、generated、planned 或 unverified
- 哪些私有上下文风险已移除，或被明确排除在公开资产之外
