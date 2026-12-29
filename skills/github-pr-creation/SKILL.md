---
name: github-pr-creation
description: "Draft or open a GitHub pull request within the requested publication scope. 准备或按授权创建 GitHub 拉取请求。"
---

# Prepare a pull request

Check the base branch, head, included commits, current diff and repository template. Search for an existing pull request from the same branch. Explain the observable change, why it matters, actual checks and any migration or rollback details. Keep private paths, credentials and raw logs out.

For a draft-only request, return the title and body in the conversation. If publication is authorized, use the intended branch and target, then verify the resulting URL, revision and draft status. Opening a pull request leaves merging and deployment separate.

## 简体中文

核对目标分支、来源分支、提交范围、差异和仓库模板，先查看同一分支是否已有拉取请求。说明可观察变化、影响、实际检查以及必要的迁移或恢复信息。排除私有路径、凭据和原始日志。

只要求文稿时在会话中给出标题与正文。授权发布时使用指定分支和目标，核对结果链接、提交和草稿状态。创建拉取请求后，合并和部署仍单独处理。
