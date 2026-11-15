# Use, Install, Upgrade

[简体中文](./INSTALL.zh-CN.md)

## Start without installation

Read the [new-era workflow](../workflows/new-era/COMMAND.md). Adapt the [short instruction example](../examples/codex/AGENTS.md) into a project's existing instructions when requested. Do not replace a user's global instructions or copy their configuration directory.

The workflow is usable as project guidance. Exporting it as a host-specific asset is optional and does not establish that host's runtime compatibility.

## Export only what you need

The existing exporter writes to an explicitly chosen project. The following examples are commands for the reader to invoke, not steps that run while reading or editing this repository.

Workflow only:

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

One skill:

```bash
python scripts/install_pack.py --host codex --target /path/to/project --skill systematic-debugging
```

The smaller everyday pack:

```bash
python scripts/install_pack.py --host codex --target /path/to/project --pack engineering-workflow
```

This pack contains seven on-demand capabilities: brainstorming, diagnosis, commits, PR creation, PR review, CI failure handling, and PR comment handling. Each retains its own trigger and authorization boundary. Planning, worktrees, TDD, final verification, delegation, and merge are available separately; they are not mandatory implementation phases.

Use `--list-packs`, `--list-hosts`, or `--list-workflows` to inspect the catalogs. `--skill` and `--workflow` can be repeated. `--include-workflows` exports every maintenance workflow as well; ordinary use only needs the workflow selected explicitly.

## Existing export paths

| Host | Skills | Workflow output |
|---|---|---|
| Codex | `.codex/skills/` | `.codex/skills/agent-foundry-workflow-<workflow>/` |
| Claude Code | `.claude/skills/` | `.claude/commands/agent-foundry/` |
| GitHub Copilot | `.github/skills/` | `.github/agents/` |
| Cursor | Generated `.cursor/rules/` files | Generated workflow rule |
| Gemini CLI | Generated `.gemini/GEMINI.md` | Merged into the same context file |

These are the paths implemented by this repository's exporter. This update does not migrate them or claim they are the latest recommended path for every host version. See the [support matrix](./SUPPORT_MATRIX.md). No global hooks, MCP credentials, model/provider settings, authentication state, or session data are exported.

## Upgrade and rollback

The exporter refuses to overwrite existing destinations without `--force`. An explicitly requested forced replacement backs up overwritten destinations and writes an install receipt under `.agent-foundry/`. This protects overwritten files; it is not a routine development backup step.

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era --force
```

Forced export replaces the selected destinations only. It does not prune obsolete installed skills or workflows. Removing a skill from a pack affects new exports, not previous user installations. Review old project instructions and exports separately before adopting the new behavior; do not remove files without authorization.

A successful install can be rolled back using its receipt:

```bash
python scripts/rollback_install.py --receipt /path/to/project/.agent-foundry/receipts/codex-ad-hoc-export.json
```

For a named pack, the receipt filename uses that pack name instead of `ad-hoc-export`. Legacy `.skills-public/` receipts remain recognized. Receipts and backups are local installation state and can contain absolute paths; keep them out of public commits.

The branch refactors public source assets. It does not perform any of these installation or upgrade commands on a user's machine.
