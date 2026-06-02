# Workflow Glue

[简体中文](./WORKFLOW_GLUE.zh-CN.md)

## What this layer is

The repo now ships a small **workflow glue** layer under `workflows/`.

These are host-neutral command assets that help turn the repo from “a skill pack collection” into “a reusable operating surface”.

## Important scope note

These workflow assets are currently:

- **public-ready**
- **portable by copy**
- **exportable across all currently implemented workflow hosts**

Today that means explicit workflow export targets for Codex, Claude Code, GitHub Copilot, Cursor, and Gemini CLI.

They do **not** automatically upgrade a host from `planned` to `first-class` support. They are reusable workflow assets with explicit export layers, not a claim that every host has the same native command surface.

## Included workflows

- `agent-harness-maintenance`
- `benchmark-refresh`
- `release-evidence-check`
- `skill-pack-maintenance`

See `catalog/workflows.json` for the machine-readable index.

## Validation

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

## Export paths

- Codex: `.codex/skills/agent-foundry-workflow-<workflow>/`
- Cursor: `.cursor/rules/agent-foundry-workflow-<workflow>.mdc`
- Gemini CLI: `.gemini/GEMINI.md`
- Claude Code: `.claude/commands/agent-foundry/*.md`
- GitHub Copilot: `.github/agents/*.agent.md`

Legacy `skills-public` workflow prefixes remain rollback-compatible, but new exports use `agent-foundry`.

See also: [`WORKFLOW_GLUE_EVIDENCE.md`](./WORKFLOW_GLUE_EVIDENCE.md) and [`WORKFLOW_EVIDENCE_PLAYBOOK.md`](./WORKFLOW_EVIDENCE_PLAYBOOK.md)

## Official references

- Codex skills: <https://developers.openai.com/codex/skills>
- Codex AGENTS.md: <https://developers.openai.com/codex/guides/agents-md>
- Claude Code slash commands: <https://docs.anthropic.com/en/docs/claude-code/slash-commands>
- GitHub Copilot custom agents: <https://docs.github.com/en/copilot/concepts/agents/cloud-agent/about-custom-agents>

## Why this matters

Compared with stronger workflow-oriented public repos, this layer closes part of the gap by adding:

- reusable command sequences
- explicit maintenance loops
- clearer public evidence refresh paths
- a portable agent harness maintenance loop for instructions, skills, hooks, tools, workflow glue, and evidence
- generated Codex workflow skills
- a dedicated workflow glue evidence report

The next step after this is broader generated support for planned hosts and deeper real-session evidence, not just more Markdown.
