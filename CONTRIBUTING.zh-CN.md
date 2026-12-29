# 参与 Agent Foundry

[English](CONTRIBUTING.md)

从一个实际任务、一个应有不同行为的相近请求和一个可观察结果开始。仅使用可公开的通用样例，保留已有许可证。排除凭据、私有指令、原始对话和具体项目路径。

## 修改位置

- 在 `skills/<name>/SKILL.md` 添加技能。名称使用小写单词和连字符。`name` 使用与目录相同的裸名称，`description` 使用 JSON 双引号字符串，各占一行。可选资源随目录分发。参考[排错示例](skills/systematic-debugging/SKILL.md)。
- 在 `packs/<name>/manifest.json` 修改成员。工作流位于 `workflows/<name>/`，同时核对[工作流目录](catalog/workflows.json)。
- 新增客户端目录时，在[宿主清单](catalog/hosts.json)附项目路径的文档来源，增加安装回滚测试并更新中英文[支持表](docs/SUPPORT_MATRIX.zh-CN.md)。
- 行为边界变化时调整[场景](benchmarks/scenarios.json)，保持中英文请求语义一致，另行记录真实观察。

## 提交前

在仓库根目录用 Python 3.11 或更新版本运行相关命令。

```bash
python scripts/catalog.py --write
python -m unittest discover -s tests
python scripts/demo.py
```

生成的索引随源文件一起提交。说明实际检查和迁移影响，不要提交私有回执、备份或观察记录。具体范围见[项目指令](AGENTS.md)。
