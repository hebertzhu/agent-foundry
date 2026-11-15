---
name: using-git-worktrees
description: "Create or reuse an isolated Git checkout when requested or required for authorized work. Not automatic for long tasks. 用于明确需要的 Git 隔离，不因任务较长自动创建。"
user-invocable: true
---

# using-git-worktrees

## English

Use for a requested worktree or an explicit project isolation requirement. Confirm the repository, current branch, relevant local changes, and requested base. Reuse a suitable existing worktree when possible.

Create only the isolation needed for the task. A worktree does not copy uncommitted changes automatically; if moving edits was requested, transfer only those edits and preserve unrelated work and staging. If they cannot be separated safely, leave the source intact and report the limitation.

Do not reset, clean, remove worktrees, commit, push, or open a PR merely because isolation was requested. Handle cleanup according to authorization and the host's worktree tools.

## 中文

用户要求 worktree，或项目明确需要隔离时使用。核对仓库、当前分支、相关未提交改动和要求的基点，优先复用合适的现有 worktree。

只创建任务需要的隔离。Worktree 不会自动复制未提交改动；用户要求移动修改时，只迁移指定修改，保留无关内容和暂存状态。无法安全分离就保留源目录并说明限制。

隔离请求不自动授权 reset、clean、删除 worktree、提交、push 或 PR；清理按授权和宿主工具能力执行。
