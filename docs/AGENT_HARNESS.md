# Agent Harness

[简体中文](./AGENT_HARNESS.zh-CN.md)

The harness is the small operating layer around a coding agent. The [new-era workflow](../workflows/new-era/COMMAND.md) defines its default: direct implementation, task-specific capabilities, explicit authorization, and honest reporting.

## Keep each surface small

| Surface | Responsibility |
|---|---|
| Project instructions | Stable constraints and authorization boundaries; see the [short example](../examples/codex/AGENTS.md). |
| `SKILL.md` | A narrow trigger, useful actions, and a stopping boundary. |
| Skill references and scripts | Details or deterministic operations loaded only when needed. |
| `workflows/` | Reusable operating contracts and explicitly requested maintenance tasks. |
| Hooks, MCP, tools, and custom agents | Optional privileged integrations with documented scope. |
| Evaluation assets | Evidence for the version and environment actually evaluated. |

Installing capabilities does not schedule their execution. Skills do not gain authority over the user's current request. Project requirements and host safety boundaries still apply.

## Private to public

Extract reusable behavior rather than copying a configuration directory. Use project-relative paths or placeholders. Remove personal language preferences, account and team identifiers, private service endpoints, project and customer facts, credentials, and runtime state.

Do not import authentication files, raw model/provider settings, MCP environment values, session transcripts, memories, logs, or databases. A tool's presence on one machine does not establish public host support. Publish integrations only with a concrete implementation or a documented manual procedure.

## Maintenance

Read the affected source, edit it, and synchronize its bilingual entry and catalog metadata. Keep existing user installations outside the scope of a repository update.

Testing, review, and release assessment are separate requests. When requested, choose checks for the changed surface and report their actual result. Do not run a sequence of doctors, dry-runs, benchmarks, or simulated sessions merely because instructions changed. Never describe skipped checks as passed.

Use [agent harness maintenance](../workflows/agent-harness-maintenance/COMMAND.md) for this task. Use [release evidence check](../workflows/release-evidence-check/COMMAND.md) only for an actual acceptance or release request.

## Host boundary

The [support matrix](./SUPPORT_MATRIX.md) describes committed export paths. The exporter does not install global hooks, configure MCP servers, change model selection, or manage personal settings. New-era workflow runtime compatibility has not been established by the earlier evidence records.
