# Agent Foundry

[English](README.md) · [直接看工作流](workflows/agent-foundry/SKILL.md#简体中文) · [安装与升级](docs/INSTALL.zh-CN.md) · [支持范围](docs/SUPPORT_MATRIX.zh-CN.md)

一套给编码助手用的项目工作流。先明确要交付什么、做到哪里停，再按任务选技能和验证方式。可以直接采用几行项目约定，也可以导出到 Codex、Claude Code、GitHub Copilot、Cursor 或 Gemini CLI。

> **试试这样提需求**
>
> “报告里金额为 0 时不显示。先复现再修复，检查空白单元格仍然留空。不要提交代码。”

[排错示例](workflows/agent-foundry/references/debug.md)展示了如何从现象找到原因，再验证修复。如果只要求分析，就停在诊断。如果只要求评审，先列问题、位置和影响。

## 一分钟上手

**不安装也能用。** 打开[中文项目约定](examples/codex/AGENTS.zh-CN.md)，选择需要的几行并入已有项目说明。[完整工作流](workflows/agent-foundry/SKILL.md#简体中文)附有实现、排错、评审、调研和交接示例。

**想看实际效果，运行演示。** 需要 Python 3.11 或更新版本，只用标准库。演示会在临时项目里预览、安装、重复安装并回滚，结束后清理。

```bash
git clone https://github.com/hebertzhu/agent-foundry.git
cd agent-foundry
python scripts/demo.py
```

**要接入指定项目**，把 `../my-project` 换成实际项目目录。先看预览，去掉 `--dry-run` 才会写入。

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --dry-run
```

Codex 会得到 `.agents/skills/agent-foundry/SKILL.md` 和随附示例、元数据。安装器保留已有 `AGENTS.md`、全局配置、钩子和凭据。可以在兼容客户端选择该技能，也可以直接使用项目约定。

## 按目标选择

| 想做什么 | 从哪里开始 |
|---|---|
| 做出能用的功能 | [实现与交付](workflows/agent-foundry/references/delivery.md) · [复现与修复](workflows/agent-foundry/references/debug.md) |
| 只评审，先别改 | [只读评审示例](workflows/agent-foundry/references/review.md) |
| 比较方案或继续长任务 | [调研](workflows/agent-foundry/references/research.md) · [交接](workflows/agent-foundry/references/handoff.md) |
| 维护项目约定与技能 | [工作流维护](workflows/agent-harness-maintenance/SKILL.md#简体中文) |
| 上线前核对产物 | [交付评估](workflows/release-evidence-check/SKILL.md#简体中文) |

共有 **64 个技能、13 个可选包**。[日常工程包](packs/engineering-workflow/manifest.json)只包含需求澄清、排错、评审和验收。也可以只选一个技能。Git 操作、部署及其他外部写入仍需符合授权范围。

```bash
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --host claude --target ../my-project --skill systematic-debugging --dry-run
```

完整清单见[技能包说明](docs/PACKS.zh-CN.md)和[机器可读目录](catalog/skills-catalog.json)。部分专项工具需要额外软件或服务权限。

## 从 0.1 迁移

**0.2.0** 为五种目标统一导出完整技能目录。替换已有导出前先看[迁移对照表](docs/INSTALL.zh-CN.md#从-01-迁移)。仓库更新不会自动修改任何已安装项目。每次写入都有独立回执，回滚前会检查是否有后续编辑。

## 验证范围

```bash
python scripts/catalog.py
python -m unittest discover -s tests
```

[持续集成](https://github.com/hebertzhu/agent-foundry/actions/workflows/validate-agent-foundry.yml)检查打包、升级、回滚、样例和文档。模型行为另有 [12 组中英文场景](docs/BENCHMARKS.zh-CN.md)。文件测试只能说明导出的内容和恢复行为，客户端能否自动选中技能、模型实际如何回答需要单独验证。

[变更记录](CHANGELOG.zh-CN.md) · [参与贡献](CONTRIBUTING.zh-CN.md) · [MIT 许可证](LICENSE)
