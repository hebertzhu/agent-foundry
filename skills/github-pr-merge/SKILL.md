---
name: github-pr-merge
description: "Merge a specified pull request when authorized, respecting repository requirements. 按授权合并指定拉取请求。"
---

# Merge a pull request

Check the target repository, pull request, base, head revision, draft state, approvals, conflicts, required checks and allowed merge methods. Compare the head with the reviewed revision immediately before the operation. Stop on changed scope or unmet requirements.

Use an allowed method that matches the requested history and protect against a changed head. Do not bypass protections, approve on someone else's behalf or delete a branch as an extra step. Verify the merged state and resulting revision. Distinguish queued or pending work from a completed merge.

## 简体中文

核对仓库、拉取请求、目标分支、最新提交、草稿状态、审批、冲突、必需检查和可用合并方式。操作前再次核对待合并版本是否仍是已审版本，范围变化或条件未满足时停止合并。

选择符合要求的合并方式，防止合并未经核对的新提交。不绕过保护、不代他人批准、不附带删除分支。核对合并状态和结果版本，区分排队、等待与已合并。
