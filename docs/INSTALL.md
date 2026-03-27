# Install, Upgrade & Rollback

[简体中文](./INSTALL.zh-CN.md)

## Supported install modes

- **Pack install**: install a curated pack into a target host
- **Skill export**: export selected skills only
- **Generated adapter output**: create host-specific derived files where native skills are not available

## Installable stable packs

- `engineering-workflow`
- `product-design`
- `context-systems`
- `release-quality`
- `platform-apps`
- `backend-ai-apps`
- `docs-data-core`
- `docs-media`
- `automation-and-testing`
- `deploy-ops`
- `knowledge-ops`
- `security-quality`
- `skill-authoring`

## Current implemented host targets

- **First-class install hosts**: `codex`, `claude`, `copilot`
- **Generated adapter hosts**: `cursor`, `gemini-cli`

## Install a pack

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project
```

## Export workflow glue for implemented workflow hosts

Codex:

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --include-workflows
```

Claude Code:

```bash
python scripts/install_pack.py --host claude --pack engineering-workflow --target /path/to/project --include-workflows
```

GitHub Copilot:

```bash
python scripts/install_pack.py --host copilot --pack engineering-workflow --target /path/to/project --include-workflows
```

Cursor:

```bash
python scripts/install_pack.py --host cursor --pack engineering-workflow --target /path/to/project --include-workflows
```

Gemini CLI:

```bash
python scripts/install_pack.py --host gemini-cli --pack engineering-workflow --target /path/to/project --include-workflows
```

If you only want workflow assets without exporting skills:

```bash
python scripts/install_pack.py --host claude --target /path/to/project --workflow benchmark-refresh
```

## Upgrade a pack

Run the same command with `--force`:

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --force
```

Forced upgrades now back up overwritten targets into `.agent-foundry/backups/<host>-<pack>/` and record the backup paths in the install receipt.

Legacy `.skills-public/...` receipts and backup paths are still recognized for rollback compatibility.

## Roll back a successful install

Use the install receipt:

```bash
python scripts/rollback_install.py --receipt /path/to/project/.agent-foundry/receipts/codex-engineering-workflow.json
```

Treat `.agent-foundry/` as local install state for receipts and backups. Do not commit it to a public repository unless you intentionally publish sanitized examples.

Or infer the receipt from host + pack:

```bash
python scripts/rollback_install.py --target /path/to/project --host codex --pack engineering-workflow
```

## Inspect available packs and hosts

```bash
python scripts/install_pack.py --list-packs
python scripts/install_pack.py --list-hosts
```

## Notes by host

### Codex

- installs skill folders into `.codex/skills`
- generates workflow skill folders into `.codex/skills/agent-foundry-workflow-<workflow>/`
- generated workflow skills include `SKILL.md` plus `agents/openai.yaml` metadata for Codex app surfaces

### Claude Code

- installs skill folders into `.claude/skills`

### GitHub Copilot

- installs skill folders into `.github/skills`

### Cursor

- generates `.cursor/rules/*.mdc` from public skills
- generates `.cursor/rules/agent-foundry-workflow-<workflow>.mdc` from workflow glue

### Gemini CLI

- generates `.gemini/GEMINI.md` snippets from selected skills
- can also merge selected workflow glue into `.gemini/GEMINI.md`

## Safe upgrade policy

- never overwrite without `--force`
- always print which files would be created
- prefer generated output over mutating unrelated config
- write an install receipt on successful non-dry-run exports
- back up overwritten targets before `--force`
- use the install receipt as the rollback source of truth
