---
name: aspnet-core
description: "Build, review or upgrade an ASP.NET Core app while respecting its SDK, hosting model and deployment target. 维护或升级 ASP.NET Core 应用。"
---

# Work on an ASP.NET Core project

Read the project target, `global.json`, actual SDK and application entry point. Keep the existing app model unless migration is in scope. Consult the [reference map](references/_sections.md) for the relevant UI or API style, then look up [the request pipeline](references/program-and-pipeline.md) or [data and state](references/data-state-and-services.md) as needed.

Trace one request through routing, binding, service lifetime, persistence and response. Check a normal request and an expected validation error. Use [integration and operations guidance](references/testing-performance-and-operations.md) when behavior depends on deployment. For framework changes review [upgrade notes](references/versioning-and-upgrades.md) against Microsoft's current support policy and release notes.

## 简体中文

读取目标框架、`global.json`、现有 SDK 和应用入口。未要求迁移时保留应用模型。按[资料索引](references/_sections.md)选择相关界面或接口说明，按需查阅[请求管线](references/program-and-pipeline.md)和[数据与状态](references/data-state-and-services.md)。

沿一次请求检查路由、绑定、服务生命周期、存储与响应。验证正常请求和预期校验错误。涉及部署时查看[集成测试与运行](references/testing-performance-and-operations.md)，升级时对照官方支持策略、发布说明和[迁移指南](references/versioning-and-upgrades.md)。
