---
name: openai-docs
description: "Verify OpenAI API, SDK or product behavior against current first-party documentation. 核对 OpenAI 产品、API 或 SDK 的当前官方说明。"
---

# Check current OpenAI documentation

Identify the product surface, endpoint, SDK version and intended task. Use an available official documentation connector or the [developer docs](https://developers.openai.com/), [product guides](https://learn.chatgpt.com/) and [Help Center](https://help.openai.com/). For migrations, check the [deprecation notices](https://developers.openai.com/api/docs/deprecations/) and the relevant SDK release notes.

Distinguish documented availability from access in the current account. For a migration, inspect actual call sites, inputs, streaming, tool calls, structured outputs and error handling where relevant. Test a representative task before recommending rollout. Cite specific source pages. Avoid fixed “latest” model names and never request secret values in chat.

## 简体中文

确认产品端、接口、SDK 版本和任务。使用可用的官方文档连接或开发文档、产品指南及帮助中心。迁移时核对停用公告和对应 SDK 发布记录。

区分公开可用范围与当前账号实际权限。按需检查真实调用点、输入、流式处理、工具调用、结构化输出和异常处理。用代表性任务验证后再建议推广，引用具体页面。避免写死“最新”模型名称，不在聊天中索取密钥。
