# 安装、升级与回滚

[English](./INSTALL.md)

## 支持的安装方式

- **Pack 安装**：把一组经过整理的技能包安装到目标宿主
- **单独导出 skill**：只导出部分 skill
- **生成式 adapter 输出**：对没有原生 skill 机制的宿主，生成派生文件

## 当前可安装的稳定 packs

- `engineering-workflow`
- `product-design`
- `context-systems`
- `release-quality`
- `platform-apps`
- `backend-ai-apps`
- `docs-data-core`
- `docs-media`
- `automation-and-testing`
- `deploy-ops`
- `knowledge-ops`
- `security-quality`
- `skill-authoring`

## 当前已实现的宿主目标

- **First-class 安装宿主**：`codex`、`claude`、`copilot`
- **Generated 适配宿主**：`cursor`、`gemini-cli`

## 安装一个 pack

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project
```

## 给已实现的 workflow 宿主导出 workflow glue

Codex：

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --include-workflows
```

Claude Code：

```bash
python scripts/install_pack.py --host claude --pack engineering-workflow --target /path/to/project --include-workflows
```

GitHub Copilot：

```bash
python scripts/install_pack.py --host copilot --pack engineering-workflow --target /path/to/project --include-workflows
```

Cursor：

```bash
python scripts/install_pack.py --host cursor --pack engineering-workflow --target /path/to/project --include-workflows
```

Gemini CLI：

```bash
python scripts/install_pack.py --host gemini-cli --pack engineering-workflow --target /path/to/project --include-workflows
```

如果你只想导出 workflow 资产，不导出 skills：

```bash
python scripts/install_pack.py --host claude --target /path/to/project --workflow benchmark-refresh
```

## 升级一个 pack

使用同一命令，加上 `--force`：

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --force
```

现在强制升级会先把被覆盖目标备份到 `.agent-foundry/backups/<host>-<pack>/`，并把备份路径写进 install receipt。

旧的 `.skills-public/...` 回执和备份路径仍然支持回滚兼容。

## 回滚一次成功安装

可以直接用 install receipt：

```bash
python scripts/rollback_install.py --receipt /path/to/project/.agent-foundry/receipts/codex-engineering-workflow.json
```

`.agent-foundry/` 应视为本地安装状态目录，用来保存 receipt 和备份。除非你明确要发布已经脱敏的样例，否则不要把它提交到公开仓库。

也可以用 host + pack 自动推断 receipt：

```bash
python scripts/rollback_install.py --target /path/to/project --host codex --pack engineering-workflow
```

## 查看可用 packs 与 hosts

```bash
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --list-hosts
```

## 各宿主说明

### Codex

- 把 skill 目录安装到 `.codex/skills`
- 会把 workflow 生成为 `.codex/skills/agent-foundry-workflow-<workflow>/`
- 生成的 workflow skill 包含 `SKILL.md` 和面向 Codex app 的 `agents/openai.yaml` 元数据

### Claude Code

- 把 skill 目录安装到 `.claude/skills`

### GitHub Copilot

- 把 skill 目录安装到 `.github/skills`

### Cursor

- 从 public skills 生成 `.cursor/rules/*.mdc`
- 从 workflow glue 生成 `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`

### Gemini CLI

- 从选中 skills 生成 `.gemini/GEMINI.md` 片段
- 也可以把选中的 workflow glue 合并导出到 `.gemini/GEMINI.md`

## 安全升级原则

- 不加 `--force` 就不覆盖
- 先打印将创建哪些文件
- 优先生成派生产物，不去修改无关配置
- 成功的非 dry-run 安装会写入 install receipt
- `--force` 覆盖前先做备份
- 回滚以 install receipt 为唯一可信来源
