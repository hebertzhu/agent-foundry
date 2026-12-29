# Install, upgrade and undo

[简体中文](INSTALL.zh-CN.md) · [Project layouts](SUPPORT_MATRIX.md) · [Packs](PACKS.md)

Run commands from the Agent Foundry checkout with Python 3.11 or newer. The exporter, tests and demo use the standard library. A chosen skill may have separate runtime dependencies. Copying files never runs a bundled helper.

## Pick a scope

- **Read only.** Adapt the [project agreement](../examples/codex/AGENTS.md) to your existing rules. A Markdown agreement works without the exporter.
- **Try it.** Run `python scripts/demo.py`. It creates and removes a separate, temporary Codex-style project.
- **Install.** Specify the client and a project directory. A missing directory can be created. The exporter rejects your home directory and volume root as targets. It never edits a root instruction file or configures accounts, hooks, plugins or MCP servers.

```bash
python scripts/install_pack.py --list-hosts
python scripts/install_pack.py --list-workflows
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --list-skills
```

## Preview, then install

Replace `../my-project` with the intended project. Quote paths containing spaces.

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --dry-run
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry
```

Inspect `.agents/skills/agent-foundry/SKILL.md` and `references/` in the target. Open the project in a client that supports that layout and select the skill. If missing, check project trust, the version, competing copies of the same skill and whether discovery needs a reload.

To combine a pack with additional skills or workflows, repeat `--skill` or `--workflow`. Each command accepts one pack. Duplicate selections are collapsed. `--include-workflows` adds all three workflows. Copying a pack never starts its operations.

```bash
python scripts/install_pack.py --host claude --target ../my-project --pack engineering-workflow --skill test-driven-development --workflow agent-foundry --dry-run
```

## Update and restore

The exporter inspects the entire selection before writing. Identical directories are skipped. Different content blocks installation by default. Inspect the difference before using `--force`. It replaces the **entire selected skill folder**, including local extra files, after saving the old directory. It refuses an existing folder without `SKILL.md`, a managed symlink or a junction. Unselected files and older layouts are left alone.

```bash
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --force --dry-run
python scripts/install_pack.py --host codex --target ../my-project --workflow agent-foundry --force
```

Each write prints a unique `receipt`. Keep the project's `.agent-foundry/` private. Receipts contain relative paths and content fingerprints. Saved originals live in `.agent-foundry/transactions/<run>/before/`. An unchanged export returns a null receipt. Use the path printed by the specific install in place of `RECEIPT.json` below.

```bash
python scripts/rollback_install.py --receipt "RECEIPT.json" --dry-run
python scripts/rollback_install.py --receipt "RECEIPT.json"
```

Alternatively, identify the latest receipt for a host and pack. Omit `--pack` for the latest standalone export. The latest lookup never steps past an already reversed receipt. Use exact receipts for earlier operations, newest first when they overlap.

```bash
python scripts/rollback_install.py --host codex --target ../my-project --pack engineering-workflow --dry-run
```

Rollback checks every installed directory and saved original before removing or restoring any of them. If contents changed, preserve the edits separately and reconcile the affected files first. The receipt remains marked as reversed. Empty parent directories and private transaction metadata can remain.

Ordinary write failures reverse completed directory moves. A power loss or terminated process can interrupt recovery. If `operation.lock` remains, check for a running process and inspect the transaction folders before retrying. Keep the originals until recovery is confirmed. Use only receipts from your own trusted installations.

## Moving from 0.1

Save any project-specific edits and keep the old receipts and backups together. Preview the new target first. The old [0.1 source tree](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174) remains available for inspection.

| Old output or command | 0.2 behavior |
|---|---|
| Codex `.codex/skills/` | Exports to `.agents/skills/`. Check for duplicate names in existing locations. |
| Claude commands, Copilot custom agents | Workflow folders use the same paths as each client's other skills. Existing commands and profiles remain. |
| Cursor `.mdc` rules, Gemini `GEMINI.md` | Exports self-contained folders. Review your own rules and context before retiring anything. |
| `--workflow new-era` | Alias for `--workflow agent-foundry`. |
| `--workflow skill-pack-maintenance` | Alias for `agent-harness-maintenance`. |
| `benchmark-refresh` and old scorecard scripts | [Bilingual cases and optional observation summaries](BENCHMARKS.md). |
| Old `engineering-workflow` members | See [the new pack map](PACKS.md). Previously installed skills stay in place. |
| `sora` | Retired. `video-editing` works on supplied footage and makes no generation request. |
| `.skills-public/` or v1/v2 receipts | Keep for reference. The new rollback utility accepts only v3 receipts and never executes old absolute paths. |

After checking the new output, reconcile only the older entries you own. Do not delete entire host configuration directories. If you need to reverse a legacy install, compare the old receipt, the current files and its backups manually before restoring specific files.
