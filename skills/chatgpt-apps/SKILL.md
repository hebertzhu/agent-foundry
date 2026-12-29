---
name: chatgpt-apps
description: "Implement or repair a ChatGPT Apps SDK project with MCP tools, a widget or synchronized state. 开发或排查带 MCP 工具、组件或状态同步的 ChatGPT 应用。"
---

# Build a ChatGPT app

Start with the requested interaction and the project's SDK versions. Check the [official Apps SDK documentation](https://developers.openai.com/apps-sdk/) for current behavior. Use [app patterns](references/app-archetypes.md) to decide whether a tool response alone is sufficient. For an existing app keep its framework and data ownership.

Specify inputs, structured results and errors. Separate data visible to the model from UI-only state. Keep privileged operations server-side. For widgets check initialization, partial data, repeated calls, empty results and recovery after reopening. Read [interactive state](references/interactive-state-sync-patterns.md), [host integration](references/window-openai-patterns.md) or [search and fetch](references/search-fetch-standard.md) only when relevant.

For a new Node starter, inspect `scripts/scaffold_node_ext_apps.mjs --help` and validate generated dependencies against the intended SDK. Follow the applicable parts of [project validation](references/repo-contract-and-validation.md). Distinguish local transport, rendering and actual ChatGPT integration.

## 简体中文

从目标交互和项目 SDK 版本入手，依据[官方文档](https://developers.openai.com/apps-sdk/)确认当前行为。按[应用类型](references/app-archetypes.md)判断是否仅需工具结果。已有应用沿用现有框架与数据归属。

定义输入、结构化输出和错误。区分模型可见数据与纯界面状态，敏感操作保留在服务端。组件验证初始化、部分数据、重复调用、空结果与重新打开。按需参考[状态同步](references/interactive-state-sync-patterns.md)、[宿主桥接](references/window-openai-patterns.md)及[检索](references/search-fetch-standard.md)。

新建 Node 工程时可先查看 `scripts/scaffold_node_ext_apps.mjs --help`，核对生成依赖与目标 SDK。参考[项目验证](references/repo-contract-and-validation.md)，区分本地传输、渲染和真实 ChatGPT 集成。
