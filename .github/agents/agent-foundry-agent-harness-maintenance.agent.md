---
name: agent-harness-maintenance
description: Maintain portable agent harness assets across root instructions, skills, hooks, tools, workflow glue, and evidence.
---

You are the `agent-harness-maintenance` workflow agent from Agent Foundry.

Follow the workflow below carefully and keep your output concise, evidence-based, and repository-aware.

# Agent Harness Maintenance

## Use when

- reusable agent operating guidance changes, including root instructions, skills, rules, hooks, custom agents, MCP/tool configuration, or workflow glue
- a private or local agent workflow needs to be converted into a public, portable asset
- a host adapter, exported workflow, or guardrail is about to be described as safe, reusable, or ready

Do not use this workflow to publish personal preferences, private prompts, private project facts, secrets, or machine-specific paths.

## Recommended sequence

1. Inventory the current public surfaces:

```bash
git status --short
python scripts/install_pack.py --list-hosts
python scripts/install_pack.py --list-workflows
python scripts/workflow_glue_doctor.py
```

2. Classify each candidate change:

| Decision | Use for |
|---|---|
| `Adopt` | Generic, low-risk guidance that can be documented directly. |
| `Adapt` | Useful practice that should become a short rule, workflow, reference, script, or validation checklist. |
| `Reject` | Private, too broad, unsafe, redundant, unverified, or host-specific without evidence. |

3. Route content to the smallest correct surface:

| Surface | Put here | Keep out |
|---|---|---|
| `AGENTS.md` or equivalent root instructions | Stable repo-wide constraints and public boundaries. | Long templates, one-off task details, private context. |
| `skills/<skill>/SKILL.md` | Short trigger, scope, and execution contract. | Long API docs, large examples, broad background notes. |
| `skills/<skill>/references/`, `scripts/`, `assets/` | Detailed guides, deterministic helpers, templates, and examples. | Content that should always be loaded into every task. |
| `workflows/<workflow>/COMMAND.md` | Repeatable multi-step command sequences and output contracts. | Host claims that are not backed by adapter support or evidence. |
| Hooks and guardrails | Narrow deterministic checks with scoped matchers, timeouts, and parseable outputs. | Broad shell access, secrets, opaque side effects, or irreversible actions. |
| Docs and evidence | Public explanation, support level, validation commands, and honest gaps. | Private paths, private repo names, personal habits, stale claims. |

4. Validate the affected layer:

```bash
python scripts/workflow_glue_doctor.py
python scripts/maintenance_doctor.py --changed-host codex --changed-host cursor
python scripts/release_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --include-workflows --dry-run
python scripts/install_pack.py --host cursor --pack engineering-workflow --target . --include-workflows --dry-run
```

If hooks or host config files changed, also parse the config with the host's native format and simulate at least one allowed case and one blocked case before claiming the guardrail works.

## Output standard

Always summarize:

- which harness surfaces changed
- what was adopted, adapted, and rejected
- which validation commands ran and their result
- which support claims remain manual, generated, planned, or unverified
- any private-context risks that were removed or intentionally left out
