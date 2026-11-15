# 变更日志

[English](./CHANGELOG.md)

这里记录 Agent Foundry 的公开版本变更。

## Unreleased

### 调整 — 新时代工作流

- 默认改为直接实现、能力按需使用，移除自动门禁链。
- 新增双语执行约定及中性的项目指令示例。
- 精简日常工程包并收窄 skill 触发条件，进阶能力可单独使用。
- 简化维护、贡献模板及按范围手动触发的 GitHub 验证。
- 历史证据与尚未实测的本次改版分开，不导入或更新用户配置。

### 新增

- 新增可移植 agent harness maintenance workflow，覆盖公开根指令、skills / rules、hooks / guards、tool 配置、workflow glue 与 evidence。
- 新增中英文 `AGENT_HARNESS` 文档，用于把本地 agent workflow 做法转换成中性的公开资产，并避免私有上下文泄漏。

## 0.1.0 - 2026-03-25

Agent Foundry 的首次公开发布版本。

### 新增

- 一套 public-ready 核心能力，共 `64` 个可复用 skills
- 覆盖工程、产品设计、上下文系统、发布质量、平台应用、后端 / AI 应用、文档 / 数据、部署 / 运维、知识协作、安全与 skill authoring 的稳定 packs
- 面向 Codex、Claude Code、GitHub Copilot、Cursor、Gemini CLI 的跨宿主 catalog 与支持模型
- benchmark 资产、scorecard / report 生成能力、样例已提交 run manifests，以及 benchmark doctor 校验
- workflow glue 资产、可复用 workflow 打包能力、workflow 校验，以及 workflow evidence playbooks
- 包括 `backend-ai-apps`、`docs-data-core`、`docs-media`、`automation-and-testing`、`deploy-ops`、`knowledge-ops` 在内的稳定 packs
- 面向公开仓对比的 comparison 文档与 rubric
- 包括 `maintenance_doctor.py`、`release_doctor.py`、install receipts 与 rollback 在内的发布工具链
- 面向首次公开发布的社区文档与 GitHub launch assets

### 变更

- 公开文档现在更一致地区分了 first-class install hosts、generated adapter hosts 和 planned hosts
- README、Launch Kit 与 Release 文档已经统一到同一套公开产品叙事：reusable skills、workflow glue、install packs、benchmark evidence
- 公开发布的 workflow transcripts 现在统一使用脱敏后的 `<repo-root>` 表达，而不是机器专属绝对路径
- 本地 install state 与原始 host session traces 现在被视为仅本地保留的产物，除非明确做过脱敏后才进入发布面
- 新生成的 benchmark / workflow evidence 输出已改为动态 UTC 时间戳，不再使用固定脚手架日期

### 证据状态

- Codex 与 Cursor 已有 committed real-session workflow evidence
- Copilot 已有真实 blocked evidence，并明确按 blocked 记载，不包装成成功
- 当前 example benchmark scorecard 仍属于 illustrative 级别，还不是全自动宿主侧 benchmark 证据

### 发布说明

- 这个公开版本已经刻意剥离私有 prompts、个人习惯、私有项目约定和机器专属路径痕迹
- 升级安全依赖 versioned manifests 与 install receipts
