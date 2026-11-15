# Support Matrix

[简体中文](./SUPPORT_MATRIX.zh-CN.md)

## New-era workflow scope

The [new-era contract](../workflows/new-era/COMMAND.md) can be read and adapted manually. The paths below describe the existing exporter implementation, not a fresh runtime validation of this revision. This update does not change global Codex settings or install hooks, MCP servers, or credentials. Earlier session evidence applies to the earlier workflow; no new host-support claim is made here.

Direct pack installation and generated workflow packaging are separate capabilities. Neither automatically activates a workflow. Planned hosts remain planned.

## Support levels

- **First-class**: native or direct pack install workflow exists
- **Generated**: the repo can generate derived config or prompt assets
- **Planned**: documented target, not yet implemented

## Host matrix

| Host | Level | Current path / output | Notes |
|---|---|---|---|
| Codex | First-class | `.codex/skills` | Native pack copy flow |
| Claude Code | First-class | `.claude/skills` | Native folder-based install flow |
| GitHub Copilot coding agent / CLI | First-class | `.github/skills` | Aligns to GitHub Agent Skills structure |
| Cursor | Generated | `.cursor/rules/*.mdc` | Generated from public skills descriptions |
| Gemini CLI | Generated | `.gemini/GEMINI.md` | Generated context file from pack summaries |
| Windsurf | Planned | TBD | Public adapter not committed yet |
| JetBrains + Copilot agent workflows | Planned | TBD | Waiting for stable public adapter pattern |
| Cline / Roo Code | Planned | TBD | Planned via prompt/rule export layer |

## Workflow packaging matrix

| Host | Workflow packaging level | Current path / output | Notes |
|---|---|---|---|
| Codex | Generated | `.codex/skills/agent-foundry-workflow-<workflow>` | Exported as generated Codex workflow skills with `SKILL.md` + `agents/openai.yaml` |
| Claude Code | Generated | `.claude/commands/agent-foundry/*.md` | Exported as project slash commands from `workflows/` |
| GitHub Copilot coding agent / CLI | Generated | `.github/agents/*.agent.md` | Exported as reusable custom agent profiles |
| Cursor | Generated | `.cursor/rules/agent-foundry-workflow-<workflow>.mdc` | Exported as workflow-specific Cursor rules from `workflows/` |
| Gemini CLI | Generated | `.gemini/GEMINI.md` | Exports workflow guidance into the same Gemini context file as selected skills |
| Windsurf | Planned | TBD | Not publicly implemented |
| JetBrains + Copilot agent workflows | Planned | TBD | Waiting for a stable public adapter pattern |
| Cline / Roo Code | Planned | TBD | Planned through a future export layer |

## Source references

- Codex skills: <https://developers.openai.com/codex/skills>
- Codex AGENTS.md: <https://developers.openai.com/codex/guides/agents-md>
- Claude Code slash commands: <https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- GitHub Copilot Agent Skills: <https://docs.github.com/en/copilot/concepts/agents/about-agent-skills>
- GitHub Copilot CLI: <https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-copilot-cli>
- Cursor Rules: <https://docs.cursor.com/en/context/rules>
- Codex CLI getting started: <https://help.openai.com/en/articles/11096431-openai-codex-ci-getting-started>
- Gemini CLI repo docs: <https://github.com/google-gemini/gemini-cli>

## Workflow glue note

The repo also ships reusable workflow assets under `workflows/`.

These assets are reusable across hosts, but only hosts with a committed export path above should be treated as generated workflow packaging.
