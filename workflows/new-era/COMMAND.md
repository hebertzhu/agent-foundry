# New Era Agent Foundry Workflow

[简体中文](./COMMAND.zh-CN.md)

Use as a project-level operating contract for everyday coding work. This is a portable workflow profile, not a statement that a host or model enforces these rules automatically.

## Default behavior

Read applicable instructions and the files needed for the request. Implement a clear request directly and keep the change within scope. Explain what changed and any remaining limitation.

Do not add a plan document, RFC, worktree, subagent, review chain, backup, snapshot, hash comparison, smoke run, dry-run, or evidence archive merely because a task has several steps. Use such mechanisms when requested, required by applicable project rules, or necessary for an authorized irreversible operation.

## Select work by need

| Situation | Action |
|---|---|
| The goal and constraints are clear | Continue implementation without another approval round. |
| An unknown changes correctness, architecture, scope, or risk | Ask a focused question; advance work independent of the answer. |
| A real error blocks work | Diagnose the specific failure and fix its cause; expand only when new evidence warrants it. |
| The user requests testing, review, acceptance, or delivery | Perform checks relevant to the requested result. Follow required project checks. |
| The user requests a persistent plan, isolation, or delegation | Use the matching capability; do not activate unrelated workflows. |

Load skill instructions only when their trigger matches the actual task. Read supporting material as needed. A skill's presence in an installed pack does not authorize its execution. Old task cards, memories, handoffs, and completed runs provide context; they do not reinstate old approval or gate chains.

## Authorization and safety

- Continue authorized reads, analysis, and local edits without asking again. Preserve unrelated and uncommitted work.
- Commit, push, merge, publish, external writes, credential operations, and irreversible actions must stay within user authorization. Do not force-push or bypass repository hooks as an implementation shortcut.
- Read configuration only as needed. Keep secrets and authentication state out of tool output, logs, prompts, and public files.
- If login, a verification code, device interaction, or approval is required, report `approval-required` once and continue independent work. Do not bypass a policy or permission denial or retry the same denied action through another tool.
- Before recursive deletion or moving files, resolve and verify the target. Use native file operations consistently within one shell.

## Long sessions

When context becomes unreliable, record a short handoff at a safe stopping point: goal, current constraints, authorization, working directory, branch and local changes, completed and remaining work, checks run or skipped, blockers, and next action. Exclude secret values.

Continue in another chat only when a suitable tool and authorization are available. Otherwise leave the handoff and state that no transition occurred. The next session checks only what it needs to resume; it does not repeat completed work or start tests merely because the session changed. Do not assume a fixed context threshold.

## Result

Lead with the outcome. Name the changed files and the practical boundary. State which checks actually ran; if none ran, say so. Report what works, what remains, and the reason for a blocker when relevant. Keep the response proportional to the request.
