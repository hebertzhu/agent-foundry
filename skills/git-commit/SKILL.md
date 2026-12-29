---
name: git-commit
description: "Stage and commit specifically requested changes using repository conventions. 按仓库惯例提交已授权的改动。"
---

# Commit scoped changes

Check the current branch, unstaged diff, staged diff and recent commit style. Identify edits belonging to the request. Stage the intended hunks while preserving unrelated staging, nested repositories and private files. If the changes cannot be separated safely, stop before the commit and explain the conflict.

Inspect what the commit will contain. Use a message describing the behavior and honor project checks and hooks. Verify the resulting revision and pending changes. Keep pushing, opening a pull request and deployment within their own authorization.

## 简体中文

核对当前分支、工作区差异、暂存差异和近期提交风格。只暂存目标片段，保留无关暂存状态、嵌套仓库和私有文件。无法安全分离时，提交前说明冲突。

核对即将提交的内容，按项目惯例描述行为变化，遵守必需检查和钩子。完成后核对版本和剩余改动。推送、创建拉取请求与部署按各自授权执行。
