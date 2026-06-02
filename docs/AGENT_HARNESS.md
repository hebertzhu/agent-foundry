# Agent Harness

[简体中文](./AGENT_HARNESS.zh-CN.md)

Agent harness is the small operating layer around an AI coding agent: root instructions, skills, rules, hooks, custom agents, tool configuration, and validation evidence.

The goal is not to publish a private working style. The goal is to turn repeatable agent operations into public, portable, testable assets.

## Design rules

| Rule | Meaning |
|---|---|
| Keep the root short | Root instruction files should contain stable boundaries and repo-wide rules only. |
| Disclose progressively | Load detailed guides, examples, scripts, and references only when the task needs them. |
| Separate trust levels | Treat hooks, MCP servers, scripts, custom agents, and third-party skills as privileged surfaces. |
| Prefer narrow checks | Guardrails should use scoped matchers, short timeouts, parseable output, and deterministic logic. |
| Validate freshly | Readiness claims should be backed by current doctor output, dry-runs, smoke tests, or real session evidence. |
| Keep public assets neutral | Do not publish private paths, personal habits, secrets, private repo facts, or host claims without evidence. |

## Surface map

| Surface | Best use | Maintenance check |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, repository custom instructions | Stable repo-wide constraints and public boundaries. | Is every rule broadly reusable and safe to load for most tasks? |
| Skills and rules | Task-specific routing, workflow instructions, and reusable capability packages. | Is the trigger clear, short, and backed by positive and negative examples? |
| `references/`, `scripts/`, `assets/` | Detailed guidance, deterministic helpers, templates, and examples. | Does `SKILL.md` stay short while deeper material remains discoverable? |
| Hooks and guardrails | Lifecycle checks for risky actions, formatting gates, audit logs, and completion checks. | Are matchers narrow, outputs parseable, and failure modes explicit? |
| MCP and tool config | External capabilities with explicit trust and scope. | Are credentials excluded, tool scope documented, and write paths intentional? |
| Custom agents and subagents | Focused roles for exploration, review, implementation, docs, or verification. | Is the role narrow, tool access bounded, and fan-out controlled? |
| Workflow glue | Repeatable multi-step command sequences that can be exported across hosts. | Does the workflow define use cases, commands, and output contract? |
| Evidence | Doctor output, dry-runs, benchmark runs, workflow sessions, and known gaps. | Is the claim based on current evidence rather than stale memory? |

## Update loop

| Step | Action | Output |
|---|---|---|
| 1. Inventory | List current root instructions, skills/rules, hooks, host adapters, workflow glue, and evidence. | A scoped list of affected surfaces. |
| 2. Filter | Classify candidates as `Adopt`, `Adapt`, or `Reject`. | Only generic, safe, reusable ideas continue. |
| 3. Route | Put each idea on the smallest correct surface. | Short root rules, focused skills, deeper references, or deterministic scripts. |
| 4. Edit in small batches | Change one surface family at a time. | Reviewable diffs and clear rollback points. |
| 5. Validate | Run host parsers, doctors, dry-runs, hook simulations, or real sessions as appropriate. | Fresh evidence with exact commands. |
| 6. Publish honestly | Update docs, catalogs, and support claims only to the level proven. | Clear status: first-class, generated, manual, planned, or unverified. |

## Public safety filter

| Reject or rewrite | Safer public form |
|---|---|
| Personal writing preferences or private team habits | A neutral output contract or contribution guideline. |
| Machine-specific paths | Placeholders such as `/path/to/project`, `<repo-root>`, or documented install targets. |
| Private project facts | Generic examples that do not reveal product, customer, or internal architecture details. |
| Broad hook scripts with shell access | Narrow command hooks with scoped matchers, timeouts, and explicit decisions. |
| Third-party skills installed directly | Source review, scoped extraction, and a local reusable skill or reference. |
| Claims that a host is fully supported | Support-level wording backed by implementation or a documented manual workflow. |

## Host mapping

| Host | Root instructions | Skills or rules | Hooks or guards | Workflow export in this repo |
|---|---|---|---|---|
| Codex | `AGENTS.md` | `.agents/skills` or exported `.codex/skills` | Codex hooks and config when available | Generated workflow skill |
| Claude Code | `CLAUDE.md` and rules | `.claude/skills` | Lifecycle hooks in settings | Generated slash command |
| GitHub Copilot | Repository instructions and `AGENTS.md` support | `.github/skills` | Guardrails through custom agents, tools, and CI | Generated custom agent profile |
| Cursor | Project rules | `.cursor/rules/*.mdc` | Use project rules and external validation scripts | Generated workflow rule |
| Gemini CLI | `GEMINI.md` | Context export | External validation scripts | Merged context export |

## Minimal validation commands

```bash
python scripts/workflow_glue_doctor.py
python scripts/maintenance_doctor.py --changed-host codex --changed-host cursor
python scripts/release_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --include-workflows --dry-run
python scripts/install_pack.py --host cursor --pack engineering-workflow --target . --include-workflows --dry-run
```

If hooks or host configuration changed, also validate the native config format and simulate one allowed case plus one blocked case.

## Related workflow

Use [`workflows/agent-harness-maintenance/COMMAND.md`](../workflows/agent-harness-maintenance/COMMAND.md) when updating public agent harness assets.

## Official references

- Codex AGENTS.md: <https://developers.openai.com/codex/guides/agents-md>
- Codex skills: <https://developers.openai.com/codex/skills>
- Codex hooks: <https://developers.openai.com/codex/hooks>
- Claude Code hooks: <https://docs.anthropic.com/en/docs/claude-code/hooks>
- GitHub Copilot custom agents: <https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>
- GitHub Copilot agent skills: <https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills>
- Cursor rules: <https://docs.cursor.com/en/context/rules>
- Gemini CLI: <https://github.com/google-gemini/gemini-cli>
