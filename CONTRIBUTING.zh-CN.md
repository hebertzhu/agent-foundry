# Agent Foundry 贡献指南

[English](./CONTRIBUTING.md)

## 原则

你的贡献应该让 Agent Foundry 变得：

- 更容易安装
- 更容易量化
- 更容易维护
- 更容易跨宿主迁移
- 更容易被团队复用

## 欢迎的贡献

- 增加 benchmark 样例，并写清期望 routing
- 补强宿主 adapter，但不要夸大支持度
- 提升 public-ready skills 的可复用表达
- 增加维护脚本或校验脚本
- 改进中英双语文档
- 改进社区侧模板与贡献流程

## 不欢迎的内容

- 个人习惯或私有 prompt 片段
- 硬编码本地路径
- 把宿主特定 hack 说成通用行为
- 只说“文案更好了”，却没有可说明的收益

## PR 检查表

- [ ] 如果公开行为改了，文档已同步
- [ ] 如果 routing 改了，benchmark 资产已同步
- [ ] 如果 pack 成员变了，manifest 已同步
- [ ] 如果这是发布面改动，`VERSION` / `CHANGELOG.md` 已同步
- [ ] JSON 和脚本已校验
- [ ] 示例保持通用、无隐私
