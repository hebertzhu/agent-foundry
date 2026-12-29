# 变更记录

[English](CHANGELOG.md) · [迁移说明](docs/INSTALL.zh-CN.md#从-01-迁移)

## 0.2.0 · 2026-12-29

- [主工作流](workflows/agent-foundry/SKILL.md#简体中文)覆盖交付、排错、评审、调研和交接。项目维护和发布评估独立选择。也可以直接使用[中文项目模板](examples/codex/AGENTS.zh-CN.md)。
- 64 个技能入口均提供中英文说明。修复 Compose 和记忆设计技能的残缺描述。日常工程、Git 交付和可选隔离工具分开选择。查看[全部 13 个包](docs/PACKS.zh-CN.md)。
- **目录变化。** 五个客户端统一导出完整技能目录。Codex 使用 `.agents/skills`，Copilot 保留大写 `SKILL.md`。不再生成斜杠命令、自定义代理、Cursor 规则或共享的 Gemini 上下文文件。
- **回滚变化。** 写入前整批检查，相同内容跳过，每次写入产生独立的 v3 回执。回滚核对后续编辑和备份状态。旧版回执需要人工核对。
- 新增临时演示、跨平台安装测试和 [12 组双语场景](docs/BENCHMARKS.zh-CN.md)。移除当前版本的模拟成绩、旧会话记录和反复生成发布报告的流程。
- 移除[已停用的 Sora API](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation) 调用工具。独立技能 `video-editing` 用于剪辑已有素材。

## 0.1 系列历史

[首次公开版本](https://github.com/hebertzhu/agent-foundry/tree/v0.1.0) · [含 6 月维护流程的旧主分支](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174) · [原始变更记录](https://github.com/hebertzhu/agent-foundry/blob/1c54d6ab962904d516fa68ca3c5b73bdb1a92174/CHANGELOG.zh-CN.md)
