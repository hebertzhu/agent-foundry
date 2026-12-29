---
name: agent-harness-maintenance
description: "Update project instructions, skill packages, hooks or tool adapters while preserving existing users' scope and behavior. 维护项目指令、技能包、钩子或工具适配。"
---

# Maintain agent instructions · 维护工作流

## English

Identify the rule or action that produced the unwanted result. Check which project instructions, installed skills and tool settings actually apply. Work on the smallest owning surface. Keep common rules near the project root, a skill's trigger in its description, and detailed resources inside its directory.

Check the changed path with one request that should use it and a nearby request that should stay unaffected. For packaging changes, export into a disposable project and inspect filenames, bundled resources, repeat installation and rollback. Check catalog membership only where it changed.

Preserve unrelated local rules. Never publish raw private prompts, personal paths, logs, secrets or machine settings. A hook that executes commands or a connector that writes externally needs a deliberate scope and an off switch. Explain migration steps and which host behavior was actually observed.

## 简体中文

从实际异常出发，核对哪条项目指令、哪个技能或哪项工具设置生效。修改负责该行为的最小范围。通用约定放在项目入口，触发条件写进技能描述，专项资料随技能目录分发。

用一个应触发请求和一个相邻但不应触发的请求验证变化。打包改动在临时项目检查文件名、随附资源、重复安装和回滚。只核对受影响的目录关系。

保留无关本地规则。私有提示、个人路径、日志、密钥和机器设置不得公开。执行命令的钩子或可外部写入的连接器需要明确作用域和关闭方式。交代迁移步骤和真实观察到的宿主行为。
