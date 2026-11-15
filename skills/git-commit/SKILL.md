---
name: git-commit
description: "Stage and commit the authorized changes using repository conventions. Does not authorize push or PR creation. 用于已授权的暂存和提交，不自动授权 push 或 PR。"
user-invocable: true
---

# git-commit

## English

Confirm that a commit is within authorization. Inspect repository status, the relevant diff, the staged files, and recent commit conventions. Stage only the requested change and preserve unrelated edits and nested repositories.

Write a message describing the concrete behavior, following the repository's format. Do not impose Conventional Commits if the project does not use them. Follow required checks and hooks; an ordinary commit request does not add a separate verification or review pipeline. Never bypass hooks to make a commit succeed.

Report the commit ID and remaining local changes. A local commit does not authorize push, PR, merge, or deployment.

## 中文

确认提交在授权范围内，核对仓库状态、相关 diff、暂存文件和近期提交惯例。只暂存本次要求的改动，保留无关修改和嵌套仓库。

提交信息写清具体行为，遵守仓库格式；项目未使用时不强加 Conventional Commits。遵守必需检查与 hooks，普通提交请求不追加独立验证或审查链，不绕过 hooks 换取成功。

报告提交 ID 和剩余本地改动。本地提交不自动授权 push、PR、合并或部署。
