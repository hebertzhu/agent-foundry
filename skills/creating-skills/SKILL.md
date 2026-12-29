---
name: creating-skills
description: "Create or restructure a skill folder, its SKILL.md entry and optional resources. 编写或重构技能目录和随附资源。"
---

# Write a portable skill

Start with a real request and a similar request that belongs elsewhere. Name the directory in lowercase words separated by hyphens. Match the `name` field to that folder, and describe the capability and its trigger in `description`. Use [the Agent Skills specification](https://agentskills.io/specification) for format details.

Keep the entry short. Put a reliable repeated operation in `scripts/`, optional instructions in `references/` and material used for output in `assets/`. Resolve paths relative to the skill. Test the folder after copying it to an unrelated project and try both requests. Do not include machine configuration or imply permission to run helpers.

## 简体中文

从一个真实请求和一个相似但应交给其他能力的请求出发。目录名采用小写单词和连字符，`name` 与目录一致，`description` 写明能力及触发场景。格式可查上方规范。

入口保持简短。重复操作放在 `scripts/`，按需说明放在 `references/`，产物素材放在 `assets/`。按技能目录解析路径。复制到独立项目后验证两个请求。排除机器配置，明确执行脚本的权限边界。
