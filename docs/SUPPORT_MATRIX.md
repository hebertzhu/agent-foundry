# Project support

[简体中文](SUPPORT_MATRIX.zh-CN.md) · [Install](INSTALL.md)

Agent Foundry exports complete [Agent Skills](https://agentskills.io/specification) folders. A workflow is a skill with a project-level purpose. Each folder has a case-sensitive `SKILL.md` entry. Scripts, assets, references and any UI metadata stay together. The exporter never installs the client itself.

| Client and official reference | `--host` | Project output |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | `codex` | `.agents/skills/<name>/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `claude` | `.claude/skills/<name>/` |
| [GitHub Copilot](https://docs.github.com/en/copilot/concepts/customizations/agent-skills) | `copilot` | `.github/skills/<name>/` |
| [Cursor project layout](https://cursor.com/docs/context/skills) | `cursor` | `.cursor/skills/<name>/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `gemini-cli` | `.gemini/skills/<name>/` |

## What the tests establish

- **Project export.** [Integration tests](../tests/test_install.py) exercise all pack and target combinations. They compare folder contents, restore existing files, check casing and run a copied notebook helper. CI also tests simulated write failures.
- **Client discovery.** A compatible client needs to discover the project folder. Some clients read more than one of these paths. Avoid copying the same skill into every directory in one project. Installed plugins or personal skills can also have the same name.
- **Runtime.** The repository tests do not start five clients, test account entitlements or measure model quality. A helper may need a browser, editor, Node, an SDK, application permission or an authorized API call. Check its own instructions before running it.
- **Manual use.** Other clients can use the [project agreement](../examples/codex/AGENTS.md) as a starting point. There is no automatic adapter for unlisted clients.

## Test in a real client

Open a disposable project with the selected skill. Record the client version, the actual directory, whether the entry is visible and whether an explicit selection loads its references. Try one relevant request and one adjacent request with a different stopping point. Inspect the resulting files and actions. See [behavior checks](BENCHMARKS.md) for the distinction between expected and observed outcomes.
