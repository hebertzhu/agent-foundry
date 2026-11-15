# 使用、安装与升级

[English](./INSTALL.md)

## 不安装也能开始

阅读[新时代工作流](../workflows/new-era/COMMAND.zh-CN.md)。需要时将[简短项目指令示例](../examples/codex/AGENTS.zh-CN.md)融合进已有项目指令，不替换用户全局指令，也不复制其配置目录。

工作流可直接作为项目约定使用。导出宿主资产是可选操作，不代表已经验证对应宿主运行兼容性。

## 只导出需要的内容

现有导出器写入明确指定的项目。以下是供读者主动调用的命令，不是阅读或修改本仓库时会自动执行的步骤。

只导出工作流：

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

只导出一个 skill：

```bash
python scripts/install_pack.py --host codex --target /path/to/project --skill systematic-debugging
```

导出精简日常包：

```bash
python scripts/install_pack.py --host codex --target /path/to/project --pack engineering-workflow
```

日常包包含七项按需能力：头脑风暴、诊断、提交、PR 创建、PR 审查、CI 故障处理和 PR 评论处理，各自保留触发条件和授权边界。规划、worktree、TDD、最终验证、委派和合并可单独使用，不是强制实现阶段。

使用 `--list-packs`、`--list-hosts` 或 `--list-workflows` 查看目录。`--skill` 和 `--workflow` 可重复指定。`--include-workflows` 会把所有维护工作流一起导出，日常使用只需显式选定目标工作流。

## 现有导出路径

| 宿主 | Skills | 工作流输出 |
|---|---|---|
| Codex | `.codex/skills/` | `.codex/skills/agent-foundry-workflow-<workflow>/` |
| Claude Code | `.claude/skills/` | `.claude/commands/agent-foundry/` |
| GitHub Copilot | `.github/skills/` | `.github/agents/` |
| Cursor | 生成的 `.cursor/rules/` 文件 | 生成的工作流规则 |
| Gemini CLI | 生成的 `.gemini/GEMINI.md` | 合并到同一上下文文件 |

以上是本仓库导出器已实现的路径。本次不迁移路径，也不声称它们是所有宿主版本的最新推荐路径，详见[支持矩阵](./SUPPORT_MATRIX.zh-CN.md)。导出内容不含全局 hooks、MCP 凭据、模型或 provider 设置、认证状态和会话数据。

## 升级与回滚

目标存在时，导出器默认拒绝覆盖。明确使用 `--force` 替换时，才备份被覆盖目标，并在 `.agent-foundry/` 下写安装回执。这是覆盖保护，不是日常开发备份步骤。

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era --force
```

强制导出只替换选中的目标，不清理旧安装内容。Skill 移出 pack 只影响新导出，不改变已有用户安装。采用新行为前，单独核对旧项目指令和导出；未经授权不删除文件。

成功安装后，可按回执回滚：

```bash
python scripts/rollback_install.py --receipt /path/to/project/.agent-foundry/receipts/codex-ad-hoc-export.json
```

指定 pack 时，回执文件名使用 pack 名而不是 `ad-hoc-export`。仍识别旧 `.skills-public/` 回执。回执和备份属于本地安装状态，可能带绝对路径，不应进入公开提交。

本分支重构公开源资产，不在用户机器上执行以上安装或升级命令。
