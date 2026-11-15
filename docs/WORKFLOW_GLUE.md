# Workflows

[简体中文](./WORKFLOW_GLUE.zh-CN.md)

The default is the [New Era Agent Foundry Workflow](../workflows/new-era/COMMAND.md). It defines task behavior without a mandatory command sequence. The old maintenance IDs remain for export compatibility, with their broad automatic gate chains removed.

| Workflow | When to use |
|---|---|
| `new-era` | Everyday implementation with capabilities selected by need. |
| `agent-harness-maintenance` | Update reusable public instructions, tools, and workflow assets. |
| `skill-pack-maintenance` | Synchronize affected skill, pack, and catalog entries. |
| `release-evidence-check` | Explicit acceptance, review, testing, delivery, or required checks. |
| `benchmark-refresh` | Explicit evaluation or evidence-refresh work. |

See `catalog/workflows.json` for bilingual source paths. Installing or exporting workflows does not activate them. Current user instructions and applicable project requirements determine which work to perform.

## Export

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

The exporter can generate Codex skills, Claude Code project commands, GitHub Copilot agent profiles, Cursor rules, or Gemini CLI context. Generated assets are prompts or instructions, not proof of native execution or enforcement. Paths and limitations are in [installation](./INSTALL.md) and the [support matrix](./SUPPORT_MATRIX.md).

## Optional checks

For an explicit acceptance request, choose a relevant tool after reading its scope. `workflow_glue_doctor.py` includes export dry-runs; `release_doctor.py` assesses broader release assets. Neither is an automatic edit step. The GitHub validation workflow is manually dispatched and checks one selected scope without regenerating reports.

Earlier [workflow evidence](./WORKFLOW_GLUE_EVIDENCE.md) records the previous workflow revision. It does not validate the new operating contract or revised triggers. Keep historical results distinct from new evaluation requests.
