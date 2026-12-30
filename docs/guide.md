# Arcbolt handbook

[Home](../README.md) · [简体中文](guide.zh-CN.md) · [Browser tour](https://hebertzhu.github.io/arcbolt/)

## Launch

Install Git. On Windows x64, extract the [Windows build](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip) and open **Start.cmd**. Node.js is included. On other systems install Node.js 24 and run `node bin/arcbolt.mjs` in the extracted [portable bundle](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-portable.zip), or [install from source](../README.md#quick-start). Windows is the tested platform.

The launcher prints a private loopback URL and opens the workbench. If your browser does not open, use the full printed link. Keep the terminal open. Press Ctrl+C to stop.

- **Run a guided example** creates a throwaway ticket project and two solutions. The code is scripted. Git, verification and undo run locally. The [browser tour](https://hebertzhu.github.io/arcbolt/#try) runs the same example functions without local filesystem access.
- **Public tasks → Recheck** retrieves a pinned public revision and checks recorded patches in separate local copies. No model credentials needed. Review the code before executing it.
- **Public tasks → Solve** opens the original problem as a draft for your own agent. No model runs until you start. See the [environment requirements](evidence.md#python-environments) for Python.

For a presentation without internet access, extract the [offline demo](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip) and open `Arcbolt-en.html`. To build it from the current main branch, run `npm ci --ignore-scripts` followed by `npm run site:offline` and keep the entire `dist/Arcbolt-demo` directory. External links and downloads still need a connection.

## Your first project

1. Add a trusted Git folder with at least one commit. Select a folder or paste an absolute path. **Check** inspects the current commit and may suggest commands. Review them before filling the fields.
2. Add setup commands for a fresh copy, such as `npm ci --ignore-scripts`. Uncommitted changes, ignored files and existing dependencies stay in the original directory. Submodules are not initialized.
3. Set a repeatable verification command, such as `npm test`. A failing command must exit nonzero. With checks blank you can review or export changes, but cannot apply them directly. Add relative protection patterns such as `tests/**` or `**/*.test.ts` to reject changes to those files.
4. Write a task, or import a public GitHub issue. Inspect imported text. Issue import uses the anonymous API, so you can paste the text manually when rate limited. You can attach up to three tracked skills from `skills/<name>/SKILL.md` or the equivalent under `.agents/skills`, `.claude/skills` or `.pi/skills`.
5. Select one to four profiles. The default parallel limit is two. Change it in **Agents & models**. Use **Plan first** to ask for a plan before editing. The plan must leave no Git changes.
6. Compare candidates from the top bar. Pick two to view their edits relative to the same original file. Expand the review panel for the patch, command output and activity. Open the candidate files to edit an idle, unapplied implementation. Saving invalidates the last verification.
7. Review the exact patch. **Apply** writes it to a clean original checkout at the same commit. Nothing is staged, committed or pushed. **Undo** is available while affected files still match, before staging or committing. Archive a committed change from the task menu.

Use one executable per line in setup and verification. Commands do not expand shell operators, redirects or environment variables. Quote paths with spaces, use a JSON argv array such as `["node","scripts/check app.mjs"]` or call a reviewed script. Tests that change the patch invalidate the result. Keep generated outputs in ignored directories.

## Agents

Open **Agents & models**. Detection means the executable exists on the launcher's PATH. Log in with the original tool first. Copy a built-in profile to select a different model.

| Connection | Setup |
| --- | --- |
| Codex CLI | Check `codex exec --help`. Tested with 0.180.0, ephemeral sessions, read-only for planning and workspace-write for implementation. Older releases may lack required flags. |
| Claude Code | Install and authenticate `claude`. Arcbolt requests streaming JSON, using plan or acceptEdits as appropriate. |
| Pi CLI | Install `pi` to use the CLI with file tools. The built-in Pi SDK for gateways runs independently. |
| Agent Client Protocol | Provide the exact trusted ACP launch command. The agent must supply its own tools. Only single-use grants are offered. Permission requests are denied during planning. |
| DeepSeek | Set `DEEPSEEK_API_KEY` before launching. Add a DeepSeek profile with a model supported by Pi, such as `deepseek-flash`. Choose reasoning and limits. |
| Hugging Face | Browse live tool-enabled routes. Each model shows the best route for the selected price, speed or context sort. Set `HF_TOKEN` to call the selected route. Check provider pricing and terms. |
| Magpie | Start the local gateway and verify the port. The preset uses `http://127.0.0.1:3425/v1`. Fetch a model or routing group. |
| CC Switch | Enable a compatible local proxy and check your selected provider. The preset uses `http://127.0.0.1:15721/v1`. The route must support streaming Chat Completions and tools. |
| Compatible endpoint | Use HTTPS for remote hosts. For local servers HTTP is supported. Supply an environment variable **name** such as `ARCBOLT_KEY_TEAM`, or leave it blank for a local service without authentication. |

Use your operating system's preferred secret manager. For a temporary PowerShell 7 session where the variable is not already set, run the following in the Windows bundle folder.

```powershell
$env:DEEPSEEK_API_KEY = Read-Host 'DeepSeek API key' -MaskInput
try { .\Start.cmd } finally { Remove-Item Env:DEEPSEEK_API_KEY }
```

Never paste key values into the task, a profile or the repository. Gateway defaults are 32 model requests per round and up to 8,192 generated tokens per response. Actual limits can be lower. Multiple profiles or rounds can incur separate charges. Request limits are not monetary caps.

## Handoff and recovery

- Set a fallback profile and at least two rounds for automatic recovery after a failed check or agent error. Each round uses the same candidate directory, goal, selected instructions, recent responses and a bounded failure summary. The next provider does not receive hidden model state.
- A partial edit after an agent error can still be checked. Repeated identical failures stop early. A queued follow-up can add a turn even if the last check passed. An explicit stop does not trigger fallback.
- A normal task has one to six rounds. Time limits apply separately to each agent turn and command. After a stopped or interrupted run, inspect the files and continue manually. Start a fresh candidate if checkout never completed.
- Fork a checkpoint to try another solution at the same base commit. Export the patch separately from the JSON evidence. Ctrl / ⌘ + K searches tasks. Ctrl / ⌘ + Enter submits the focused form.

## CLI

Close the workbench first. Only one process can own a given data directory. Use `.\runtime\node.exe` instead of `node` in the Windows bundle when needed.

```sh
node bin/arcbolt.mjs doctor
node bin/arcbolt.mjs sample
node bin/arcbolt.mjs replay camelcase --json
node bin/arcbolt.mjs run --project ../my-app --goal "Fix the waitlist" --agent codex,pi --fallback codex --rounds 2 --check "npm test"
node bin/arcbolt.mjs list
node bin/arcbolt.mjs report --id RUN_ID
node bin/arcbolt.mjs patch --id RUN_ID
```

Use profile IDs from `list`. Non-interactive ACP prompts are declined. Passing a project path when opening the workbench registers it. Use `--no-open` to suppress the automatic browser launch.

## Trust and data

The web server listens on `127.0.0.1`. The launcher link contains a session token. Keep it private. Settings, run history, copies, output, patches and undo backups live in `ARCBOLT_HOME`, defaulting to the `arcbolt` subfolder of `XDG_STATE_HOME`, `LOCALAPPDATA` or `~/.local/state`. Keep this folder outside your projects. The help dialog shows the active location. Drafts stay in the current browser tab's session storage.

**Use only trusted code and tools.** Git copies keep changes separate. They do not isolate processes, operating system access or network traffic. External tools can use your local permissions, extensions and credentials. Protection patterns reject changes at verification time. Remote services may receive code, selected skills, goals and errors. Inspect logs, screenshots and exported files before sharing. Redaction is best effort. Use an isolated machine or disposable environment for unfamiliar code.

If the original project, index or candidate changed, preserve the work first. A new task on the current commit is often the simplest recovery. You can delete unused candidates from the task menu. Forgetting a regular project removes its registration only after its runs are removed. **Clear this exercise** is limited to workbench-created examples and practice copies. It deletes related runs and patches, so export anything worth keeping.

## Build

From source, run `npm ci --ignore-scripts` and `npm run build:portable`. The build writes a new `dist/Arcbolt` folder and license notices for the bundled dependencies. It intentionally refuses to overwrite an existing directory. `npm run site` emits the static English and Chinese pages to `dist/site`. Package and site builds require development dependencies.
