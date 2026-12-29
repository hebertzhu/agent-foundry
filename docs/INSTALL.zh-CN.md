# 安装、升级与回滚

[English](INSTALL.md) · [目标目录](SUPPORT_MATRIX.zh-CN.md) · [技能包](PACKS.zh-CN.md)

在 Agent Foundry 仓库根目录运行命令，需要 Python 3.11 或更新版本。导出器、测试和演示只用标准库。专项技能可能另需软件或服务。复制文件不会运行随附脚本。

## 先选范围

- **只看约定。** 参考[中文项目模板](../examples/codex/AGENTS.zh-CN.md)，把适用条目并入已有规则，不需要安装器。
- **临时体验。** 运行 `python scripts/demo.py`。演示创建独立的临时项目，结束后清理。
- **用于指定项目。** 指定客户端和项目目录。缺少的项目目录可以创建。导出器拒绝把用户主目录和卷根目录作为目标，不改根指令文件，也不配置账号、钩子、插件或 MCP 服务。

```bash
python scripts/install_pack.py --list-hosts
python scripts/install_pack.py --list-workflows
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --list-skills
```

## 预览与写入

把 `../my-project` 换成实际项目路径。含空格的路径加双引号。

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --dry-run
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry
```

在目标项目里核对 `.agents/skills/agent-foundry/SKILL.md` 和 `references/`。用支持该目录的客户端打开项目，选择这个技能。若看不到，检查项目是否受信任、客户端版本、是否存在同名副本，以及是否需要重新加载。

每条命令可选一个包，并重复使用 `--skill` 或 `--workflow` 追加单项。重复选择会去重。`--include-workflows` 一次加入三个工作流。复制技能包不会自动执行其中的操作。

```bash
python scripts/install_pack.py --host claude --target ../my-project --pack engineering-workflow --skill test-driven-development --workflow agent-foundry --dry-run
```

## 更新和恢复

写入前先检查全部选项。完全相同的目录会跳过。内容不同默认停止。先检查差异，再决定是否用 `--force`。它会先保存旧目录，然后替换**被选中的整个技能目录**，包括里面的自定义文件。缺少 `SKILL.md` 的已有目录、受管路径内的符号链接和目录联接都会被拒绝。未选文件和旧版路径保持原样。

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --force --dry-run
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --force
```

每次实际写入都会返回独立的 `receipt`。项目内的 `.agent-foundry/` 应保持私有。回执使用相对路径和内容摘要，原件位于 `.agent-foundry/transactions/<run>/before/`。没有变化时回执为 `null`。下方的 `RECEIPT.json` 需要换成目标安装返回的回执路径。

```bash
python scripts/rollback_install.py --receipt "RECEIPT.json" --dry-run
python scripts/rollback_install.py --receipt "RECEIPT.json"
```

也可按宿主和包名查找最新回执。省略 `--pack` 表示最近一次单项组合导出。最新记录已经回滚时会停止，不会自动继续撤销更早的安装。需要撤销多次重叠操作时，用各自回执从新到旧处理。

```bash
python scripts/rollback_install.py --host codex --target ../my-project --pack engineering-workflow --dry-run
```

回滚会先核对整批安装内容和备份。发现后续修改时，先另存并处理差异，再决定如何恢复。回执保留已回滚标记，空的父目录和本地状态可以留在项目中。

一般写入错误会撤销已完成的目录移动。断电或进程被强制终止可能中断恢复。如果还留有 `operation.lock`，先检查有无运行中的进程和对应事务目录。确认恢复前保留原件。只使用自己生成且可信的安装回执。

## 从 0.1 迁移

先保留项目自定义内容，把旧回执与备份放在一起。预览新目标后再决定是否替换。[旧版完整源码](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174)仍可查阅。

| 旧版输出或命令 | 0.2 的处理方式 |
|---|---|
| Codex 的 `.codex/skills/` | 改用 `.agents/skills/`，检查旧位置是否已有同名技能。 |
| Claude 命令、Copilot 自定义代理 | 工作流与其他技能使用同一项目目录。已有命令和代理保留。 |
| Cursor 的 `.mdc`、Gemini 的 `GEMINI.md` | 改为完整技能目录。原规则和上下文由项目自行核对。 |
| `--workflow new-era` | 兼容别名，指向 `--workflow agent-foundry`。 |
| `--workflow skill-pack-maintenance` | 兼容别名，指向 `agent-harness-maintenance`。 |
| `benchmark-refresh` 与旧成绩单脚本 | 改用[双语场景和可选的观察汇总](BENCHMARKS.zh-CN.md)。 |
| 旧工程包中的成员 | 见[新技能包对照](PACKS.zh-CN.md)。旧安装不会被自动清理。 |
| `sora` | 已移除。`video-editing` 处理已有素材，不发起视频生成请求。 |
| `.skills-public/` 或 v1、v2 回执 | 保留供核对。新版仅接受 v3 回执，不执行旧回执中的绝对路径。 |

验证新版本后，仅处理本人有权维护的旧条目。保留整个宿主配置目录。要撤销旧安装，先人工对照旧回执、现有文件和对应备份，再恢复具体文件。
