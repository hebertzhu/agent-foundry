# Agent Foundry

**新时代 Agent Foundry 工作流**：面向编码 agent 的精简操作层。

[English](./README.md) · [工作流](./workflows/new-era/COMMAND.zh-CN.md) · [使用方式](./docs/INSTALL.zh-CN.md) · [支持范围](./docs/SUPPORT_MATRIX.zh-CN.md)

读必要上下文，实现用户要求的改动，说明结果。需要什么能力就加载什么 skill；用户要求验收或项目明确要求检查时，再做对应验证。

## 从工作流开始

1. 阅读[新时代工作流](./workflows/new-era/COMMAND.zh-CN.md)。
2. 将简短的[项目指令示例](./examples/codex/AGENTS.zh-CN.md)按需融入目标项目，保留项目原有规则。
3. 需要时再添加单个 skill 或 pack。安装能力包只代表能力可用，不代表自动启动流程链。

阅读本仓库不会安装内容，也不会修改用户的全局 Codex 配置。示例是可移植的项目约定，不是个人配置目录的导出。

## 如何执行

| 用户要求 | 对应行为 |
|---|---|
| 目标清楚的修改 | 读相关文件，在范围内实现，简短说明结果。 |
| 尚未确定的产品或设计决策 | 只问会改变实现或风险的问题，继续不依赖答案的工作。 |
| 真实报错 | 做解除当前阻塞所需的诊断。 |
| 测试、审查、验收或交付 | 执行相关检查，说明结果和未检查项。 |
| 并行、worktree 或持久计划 | 用户要求或项目指令明确需要时启用对应能力。 |
| 提交、push、合并、部署或外部写入 | 按明确授权执行；准备好改动不等于获准发布。 |

适用的项目检查仍须遵守。报告区分“已修改”和“已验证”。历史计划、skills 和旧运行记录不会自动给新任务追加要求。

## 相比旧版改了什么

- 默认直接实现，移除强制串联的规划、TDD、审查和发布链。
- 精简日常工程包；规划、worktree、TDD、最终验证和委派作为独立能力保留。
- 维护工作流不再因为普通修改就启动全仓 doctor 或生成证据。
- GitHub 验证改为手动触发，一次选择一个范围；PR 不再自动重建报告和遍历宿主导出。
- 现有 benchmark 和 session 记录属于旧工作流，不证明本次改版的效果。

## 按需使用能力

只向明确指定的项目导出工作流：

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

或只导出一个 skill：

```bash
python scripts/install_pack.py --host codex --target /path/to/project --skill systematic-debugging
```

命令会写入指定项目。使用前阅读[安装和升级说明](./docs/INSTALL.zh-CN.md)。内容不包含全局设置、凭据、个人 hooks 或 MCP 配置。

## 仓库结构

| 位置 | 用途 |
|---|---|
| `workflows/new-era/` | 中英双语的默认执行约定。 |
| `examples/codex/` | 简短、中性的项目指令模板。 |
| `skills/` | 按任务选择的专项能力。 |
| `packs/`、`catalog/` | 可选能力包及宿主、导出元数据。 |
| `docs/` | 安装、harness 边界、支持范围和历史证据说明。 |
| `scripts/` | 显式调用的导出与维护工具。 |
| `benchmarks/`、`workflows/runs/` | 旧版评测资产和会话记录。 |

## 公开边界

只公开可复用行为和中性示例。排除个人路径、私有项目、账号标识、凭据、认证状态、对话、日志及原始配置文件。只替换用户名不等于完成提纯。

直接安装、生成适配、手动使用和计划支持分别说明，详见[支持矩阵](./docs/SUPPORT_MATRIX.zh-CN.md)。本分支不新增已验证的宿主兼容性或 benchmark 提升声明。

[贡献说明](./CONTRIBUTING.zh-CN.md) · [Harness 设计](./docs/AGENT_HARNESS.zh-CN.md) · [按需维护工作流](./docs/WORKFLOW_GLUE.zh-CN.md) · [历史评测](./docs/BENCHMARKS.zh-CN.md)
