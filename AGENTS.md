# Agent Foundry

Use the [project workflow](workflows/agent-foundry/SKILL.md). Change the requested behavior, keep unrelated work intact and check the result in proportion to the change.

- Keep public examples free of private prompts, paths, credentials, logs and machine configuration.
- Keep the main documentation in English and Simplified Chinese. Keep instructions short and place optional detail beside the skill that uses it.
- For skill or pack changes, check the matching manifest, generated catalogs, support table and relevant scenario. Run `python scripts/catalog.py --write` to refresh indexes.
- For installer, workflow or catalog changes, run `python -m unittest discover -s tests`. Distinguish file-level tests from live host runs.
- Only publish, merge or deploy within the user's authorization.

## 中文

遵循[项目工作流](workflows/agent-foundry/SKILL.md)。按目标修改，保留无关内容，验证受影响的行为。

- 公开示例不得带入私有提示、路径、凭据、日志或机器配置。
- 主要文档保持中英双语。简短指令放在入口，专项资料放在对应技能旁。
- 改动技能或包时核对清单、生成目录、支持表与相关场景。运行 `python scripts/catalog.py --write` 刷新索引。
- 修改安装器、工作流或目录后运行 `python -m unittest discover -s tests`。区分文件级测试与真实宿主运行。
- 只在用户授权范围内发布、合并或部署。
