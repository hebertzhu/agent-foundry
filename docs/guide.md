# Arcbolt handbook

[Home](../README.md) · [简体中文](guide.zh-CN.md) · [Try it](https://hebertzhu.github.io/arcbolt/#try) · [What we ran](evidence.md)

## Launch

**Try the browser edition.** [Open the workspace](https://hebertzhu.github.io/arcbolt/app/?lang=en) or extract the [offline ZIP](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-demo.zip) and open `Arcbolt-en.html`. Both can read your own files, prepare a report and export it without an account. Model calls, tools and Git projects require the local app.

**Run the local app.** On Windows x64, extract the entire [Windows build](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-windows-x64.zip) and open **Start.cmd**. Node.js is included. On other systems install Node.js 24 and run `node bin/arcbolt.mjs` in the extracted [portable bundle](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-portable.zip), or [install from source](../README.md#quick-start). Add [Git](https://git-scm.com/downloads) for code projects. Windows is the tested platform.

The launcher opens a private loopback URL. If your browser does not open, use the entire printed link. Keep the terminal open. Press Ctrl+C to stop. Find language, theme and help in the sidebar. Use Ctrl / ⌘ + K to search.

## Make a report you can verify

1. Choose **Compare store sales**. East leads. North has an unreported sale. Click North and inspect the source rows to find the blank for Station. With your own file, check the suggested dimensions, metric, units and filters first.
2. Click the edit icon for that row. Choose Revenue, enter `19800` and add a reason. North should now show 46,600 and the total 140,800. Open the correction again to restore the original. Up to 500 cells can be corrected without modifying the source file.
3. Verify filters and groupings. Check that months use the intended year and missing values use the intended denominator. Use the mouse or keyboard to explore the chart. Check category mappings before combining labels.
4. Save your method as a template and apply it to a new file. It can carry titles, column names, filters and grouping rules. Map renamed columns before applying. Corrections belong to the original report.
5. Edit the summary, tasks and notes. Use undo and redo to compare. Decide how much background your reader needs before exporting.

### Pick the right worksheet

Drop in a workbook. Check the sheet, row count and columns under **Start with**. **Preview** shows the first six data rows. A request like “Count by mag in quakes” helps Arcbolt match tab names, column names and structure. You can override the suggestion in the menu. Use **Settings** to review the grouping, metric and filters before you rely on the result.

In a workbook exported by Arcbolt, **Analysis** sheets contain one row per group. Non-additive results like averages are compared across groups by default. **Evidence** can include excluded rows and values as originally recorded. To resume your exact work with filters and corrections, open the `.arcbolt.json` handoff.

[Try the public workbook](product/datasets.md#recalculate) · [Check all 31 groups](../records/worksheets-3.json)

### Choose what leaves the workspace

| Need | Export |
| --- | --- |
| A client copy | **Final copy** keeps the title, summary, analyses and tasks. Check for anything sensitive you wrote in the summary itself. |
| A workbook | Excel. Enable the extra evidence option to include original rows, quoted passages and correction notes for an internal review. |
| A presentation or memo | PowerPoint or Word with editable content. Check line breaks and fonts in the receiving application. |
| Lightweight text | Markdown includes text and tables. CSV takes the first analysis, actions or notes. |
| A working copy | The `.arcbolt.json` handoff includes parsed material, corrections, drafts and comments. Choose **My work → Open** to load it as an independent copy. Opening a handoff does not run an agent or command. |

### Inputs and limits

Paste text or import CSV, TSV, XLSX, JSON records, JSONL, plain text, Markdown, SRT, VTT, DOCX, PPTX and PDFs with a text layer. Paragraphs, page numbers and slide numbers help locate passages. OCR scanned pages first. Save a calculated workbook before import. The reader uses available values and does not recalculate formulas, run macros or reproduce source formatting.

Each file is limited to 16 MiB. Each table must fit within 50,000 rows, 256 columns and 400,000 cells. A report accepts up to 20 sources and about 23 MiB of parsed material. Multiple tabs may contribute multiple sources. [Archive and text limits](../studio/common.mjs) also apply. Split larger inputs by period, sheet or team.

## Models and tools

Use **Models & tools** for report workflows. Open **Code projects → Agents & models** for agents that operate on a Git copy. Check protocol and tool requirements separately.

1. **Choose a destination.** Use a supported local CLI or select a preset or custom gateway. Match Chat Completions, Responses or Messages to the provider. Use the Base URL supplied by the issuer of your key, without the final endpoint such as `/chat/completions`. For a third-party gateway, select its address before entering credentials or retrieving the model list.
2. **Set credentials.** A key entered in the password field is held for this server session. Alternatively set an environment variable before launch and enter its name. Duplicating or exporting a connection omits key values. Catalog requests contact the selected server. A connection test may consume tokens.
3. **Select an exact model ID.** Enter one or load a catalog. Search by model, connection or domain. Set a default writer for new reports if useful. Public Hugging Face discovery needs no key. Confirm inference access, costs and tools for the selected route.
4. **Choose the work.** From a report, open **Ask AI**. Write from a request, answer with citations, extract tasks or plan spreadsheet analyses. Review the selected evidence, writer, reviewer and fallback. Assign parallel roles and optionally pause for approval before combining. Save role and retry settings to reuse a team.
5. **Review the result.** Planning uses your request, column names and types. Arcbolt calculates the figures locally. Citation tasks send selected material. Later steps may receive earlier drafts. Open each reference and inspect units and denominators. A clean number check cannot certify an interpretation.
6. **Recover carefully.** Open **AI tasks** to inspect attempts, outputs and usage. Review existing work before continuing. Completed steps saved locally can be reused after a restart. An interrupted provider request may have been billed even if the reply was lost. Estimates require prices and cannot enforce the final bill.

MCP tools support stdio and Streamable HTTP. Review the command or address before listing tools. Inspect each tool and its arguments before approving a call. Attach its result as new material if useful. Only connect services you trust.

## Code projects

Open **Code projects** in the local sidebar or turn a report requirement into a task draft. Review the goal and target project first. Bring the check summary back into a new or existing report, without automatically including code, command output or private comments.

- **Run a guided example** creates a throwaway Git project with scripted ticket fixes. Verification and undo run locally. The [browser exercise](https://hebertzhu.github.io/arcbolt/#tickets) runs the same example functions in memory.
- **Public tasks → Recheck** retrieves a pinned public revision and checks recorded patches in separate local copies. No model credentials needed. Inspect unfamiliar code before executing it.
- **Public tasks → Solve** opens the original problem as a draft for your agent. See the [environment requirements](evidence.md#python-environments) for Python.

## Your first project

1. Add a trusted Git folder with at least one commit. Select a folder or paste an absolute path. **Check** inspects the current commit and may suggest commands. Review them before filling the fields.
2. Add setup commands for a fresh copy, such as `npm ci --ignore-scripts`. Uncommitted changes, ignored files and existing dependencies stay in the original directory. Submodules are not initialized.
3. Set a repeatable verification command, such as `npm test`. A failing command must exit nonzero. With checks blank you can review or export changes, but cannot apply them directly. Add relative protection patterns such as `tests/**` or `**/*.test.ts` to reject changes to those files.
4. Write a task, or import a public GitHub issue. Inspect imported text. Issue import uses the anonymous API, so you can paste the text manually when rate limited. You can attach up to three tracked skills from `skills/<name>/SKILL.md` or the equivalent under `.agents/skills`, `.claude/skills` or `.pi/skills`.
5. Select one to four profiles. The default parallel limit is two. Change it in **Agents & models**. Use **Plan first** to ask for a plan before editing. The plan must leave no Git changes.
6. Compare candidates from the top bar. Pick two to view their edits relative to the same original file. Expand the review panel for the patch, command output and activity. Search candidate files, jump to a line and add a note. Choose which notes to include in a follow-up. Recheck a note if the file has changed. Open the candidate files to edit an idle, unapplied implementation. Saving invalidates the last verification.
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

**Browser edition.** Processing runs in your browser. Reports use IndexedDB on the current origin. If storage fails, the page can keep a temporary working copy. Export a handoff before switching browsers, clearing site data, moving an offline copy or closing a private window. Opening the site and following external links still require network requests.

**Local app.** The web server listens on `127.0.0.1`. The launcher link contains a session token. Keep it private. Reports, parsed inputs, settings, model responses, run history, copies, output, patches and undo backups live in `ARCBOLT_HOME`, defaulting to the `arcbolt` subfolder of `XDG_STATE_HOME`, `LOCALAPPDATA` or `~/.local/state`. Keep this folder outside your projects. The help dialog shows the active location. Unsubmitted coding task drafts use the current tab's session storage. If simultaneous report edits conflict, save the second version as a copy. Stopping the server retains local work history.

**Use only trusted code and tools.** Git copies keep changes separate. They do not isolate processes, operating system access or network traffic. External tools can use your local permissions, extensions and credentials. Protection patterns reject changes at verification time. Remote services may receive code, selected skills, goals and errors. Inspect logs, screenshots and exported files before sharing. Redaction is best effort. Use an isolated machine or disposable environment for unfamiliar code.

If the original project, index or candidate changed, preserve the work first. A new task on the current commit is often the simplest recovery. You can delete unused candidates from the task menu. Forgetting a regular project removes its registration only after its runs are removed. **Clear this exercise** is limited to workbench-created examples and practice copies. It deletes related runs and patches, so export anything worth keeping.

## Share an example

The [media kit](https://hebertzhu.github.io/arcbolt/press/) has English and Chinese captions, three QR posters in each language, brand artwork and the walkthroughs. Edit the caption, decide whether to include the demo link, then copy it. Changes are kept only on the open page. Reloading or changing languages resets them. You choose where to publish. [Rebuild the posters](../site/art/README.md).

## Build

From source, run `npm ci --ignore-scripts` and `npm run build:portable`. The build writes a new `dist/Arcbolt` folder and license notices for the bundled dependencies. It intentionally refuses to overwrite an existing directory. `npm run site` emits the static English and Chinese pages to `dist/site`. `npm run site:offline` emits the offline folder at `dist/Arcbolt-demo`. Keep the full output tree. For web hosting include `.nojekyll`. Package and site builds require development dependencies.

The online [video walkthrough](https://hebertzhu.github.io/arcbolt/watch/) uses release media on GitHub Pages. For self-hosting, put `Arcbolt-cn.mp4`, `Arcbolt-en.mp4` and `Arcbolt-code-cn.mp4` from the [press kit](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-press-kit.zip) in one folder and set `ARCBOLT_MEDIA_DIR` to that folder before `npm run site`. The offline edition omits these pages.
