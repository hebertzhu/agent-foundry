---
name: using-git-worktrees
description: "Create or reuse a Git worktree when explicitly asked for isolation or when project rules require it. 按明确要求创建或复用独立 Git 工作区。"
---

# Isolate Git work

Identify the repository, base revision, current branch and uncommitted work. Inspect existing worktrees before choosing another path. Reuse a suitable checkout if it already serves the request. Verify the new checkout's path, branch and commit.

Uncommitted changes do not follow a worktree automatically. Move only requested edits if they can be isolated and preserve unrelated staging. Cleanup, reset, publication and removing a worktree each depend on the authorized scope. Check for uncommitted work before any removal.

## 简体中文

核对仓库、基准版本、当前分支和未提交修改。先查看已有工作区，合适时复用。创建后验证目录、分支与提交。

未提交改动不会随工作区自动迁移。能安全分离时只移动要求的修改，保留无关暂存内容。清理、重置、发布及移除工作区都遵守授权范围，移除前核对未提交工作。
