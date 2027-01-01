# Arcbolt handbook

[Home](../README.md) · [简体中文](guide.zh-CN.md) · [Try it](https://hebertzhu.github.io/arcbolt/#channels) · [What we ran](evidence.md)

## Launch

**Try the browser edition.** [Open the workspace](https://hebertzhu.github.io/arcbolt/app/?lang=en) or extract the [offline ZIP](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-demo.zip) and open `Arcbolt-en.html`. Both can read your own files, prepare a report and export it without an account. Model calls, tools and Git projects require the local app.

**Run the local app.** On Windows x64, extract the entire [Windows build](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-windows-x64.zip) and open **Start.cmd**. Node.js is included. On other systems install Node.js 24 and run `node bin/arcbolt.mjs` in the extracted [portable bundle](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-portable.zip), or [install from source](../README.md#quick-start). Add [Git](https://git-scm.com/downloads) for code projects. Windows is the tested platform.

The launcher opens a private loopback URL. If your browser does not open, use the entire printed link. Keep the terminal open. Press Ctrl+C to stop. Find language, theme and help in the sidebar. Use Ctrl / ⌘ + K to search.

## Deliver a first version, then change it

Try the [five orders](https://hebertzhu.github.io/arcbolt/#channels). Subtract the refund, change the first amount to 280 and check that both channels show 400. Open the report and choose a number to see its orders. The five demo amounts can appear in the URL fragment. Import private orders directly in the [workspace](https://hebertzhu.github.io/arcbolt/app/?lang=en).

- **Replace the inputs.** Open the saved report and choose **Update sources → Select files**. Match renamed columns. If the old “Refunded” label became “Returned,” select its new value. Keep an unmatched condition only after confirming that the status really is absent. Review the changes. Manual corrections, writing and approvals stay in the original.
- **Change the question.** Choose **Change request** to start a separate report on the same material. For an exact copy before checking off a task, choose **Update sources → Copy current work**. In the [meeting](https://hebertzhu.github.io/arcbolt/#minutes), mark the budget done. The follow-up still has open work and an unassigned item. You send the draft yourself.
- **Hand it over.** A template carries the method. A handoff also carries the inputs. Use a sharing copy for results alone. [Download five two-round tasks](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-tryout.zip) and start with `en/1-sales/A/1-first`. [How to run a tryout](../examples/tryout/START-HERE.md)

## From two lists to a budget

[Change the quote](https://hebertzhu.github.io/arcbolt/#try) · [Open the example](https://hebertzhu.github.io/arcbolt/app/?lang=en#price=45) · [Real workbook checks](product/4/13-deliverables.md)

1. Choose the store budget example under **New task**. Three stores joined, one left and one changed dates. Open each change to locate the corresponding rows. A date change does not add a store.
2. With ten sets per store and 5% spare, round the entire order once. The old order needs 95 sets and the new order needs 116. The extra 21 sets cost $840 at the original price. A $5 increase on all 116 adds $580. The difference is $1,420. Try $48 instead and look for a $1,768 increase.
3. Export the details, fill a fixed template without a model, or draft an email. Arcbolt does not send it. Open the workbook and check the final list, quantities, rounding policy and amounts. This fictional example is separate from the GDPval retail exercise.

![Store comparison and budget](../site/assets/budget.webp)

### Bring your files

- **Compare versions.** Add both tables, check their order, choose each header row, then match identifiers and value columns. Combine several fields to identify a record. Review blanks and duplicates. Ignore leading zeros only when you know `0012` and `12` identify the same thing. Review unresolved matches before using totals.
- **Review changes.** Filter by new, removed, changed or uncertain records. Inspect both original locations. Document comparison uses extracted text and cannot assess layout changes. Update an existing report with fresh files, map renamed columns and review stale findings. You can revisit the original.
- **Combine rows or look up values.** Append tables by field name, or bring a field across using a key. Check unmatched records and duplicates. To preserve unrelated sheets, select the workbook copy option, supply the original XLSX or a template with suitable destination sheets, check the target area and save a new file. Verify complex formulas and formatting in your spreadsheet app.
- **Compare large CSV files.** Choose two CSV or TSV files with headers on the first line. Each accepts up to 16 MiB, 350,000 rows, 256 columns and 1.5 million cells. Download the changes before closing the tab. This comparison stays in memory and is separate from ordinary reports.

[Retail allocation example](../examples/retail/) · [Download the fictional workbook](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-retail-demo.xlsx)

## Make a report you can verify

1. Choose **Compare store sales**. East leads. North has an unreported sale. Click North and inspect the source rows to find the blank for Station. With your own file, check the suggested dimensions, metric, units and filters first.
2. Click the edit icon for that row. Choose Revenue, enter `19800` and add a reason. North should now show 46,600 and the total 140,800. Open the correction again to restore the original. Up to 500 cells can be corrected without modifying the source file.
3. Verify filters and groupings. Check that months use the intended year and missing values use the intended denominator. Use the mouse or keyboard to explore the chart. Check category mappings before combining labels.
4. Save your method as a template and apply it to a new file. It can carry titles, column names, filters and grouping rules. Map renamed columns before applying. Corrections belong to the original report.
5. Edit the summary, tasks and notes. Use undo and redo to compare. Decide how much background your reader needs before exporting.

### Compare averages, variation and missing measurements

[Open the penguin observations](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=nature). Of 344 records, 342 have a weight. Open the missing count to see the other two. Select the overall median for the observations used. Sample standard deviation uses n − 1 and requires at least two values. Overall statistics use the underlying observations. For conversion rates, divide total customers by total visitors. Investigate groups with a zero denominator.

In **Settings → Decimal places**, choose Auto or zero through six per measure. You can also write “Show three decimal places.” as its own sentence. Counts stay integral. Sorting and calculations use the stored values. Excel retains numbers and display formats. CSV contains values alone. [Statistical checks](product/5/10-statistics.md)

### Pick the right worksheet

Drop in a workbook. Check the sheet, row count and columns under **Start with**. **Preview** shows the first six data rows. A request like “Count by mag in quakes” helps Arcbolt match tab names, column names and structure. You can override the suggestion in the menu. Use **Settings** to review the grouping, metric and filters before you rely on the result.

In a workbook exported by Arcbolt, **Analysis** sheets contain one row per group. Non-additive results like averages are compared across groups by default. **Evidence** can include excluded rows and values as originally recorded. To resume your exact work with filters and corrections, open the `.arcbolt.json` handoff.

[Try the public workbook](product/datasets.md#recalculate) · [Check all 31 groups](../records/worksheets-3.json)

### Choose what leaves the workspace

Open **Export → Check contents**. Inspect the worksheets and Markdown before saving. The ZIP contains Word, Excel, PowerPoint and Markdown. It includes TXT for an enabled follow-up and CSV on request. The combined uncompressed limit is 64 MiB. You can also save one file at a time.

**For sharing** omits source lists and row details by default. For a refund audit, expand **Choose rows and fields**, select the revenue analysis, pick **Filtered out** and check only the order ID. Excel adds a details sheet. The optional CSV now contains that sheet. The values include corrections. All imported rows includes excluded records. When sharing a merged table, each selected column includes every row. Quotes, decisions and tasks can optionally include file names and locations. Switching modes clears sharing choices. Review titles, groups, quotations and prose for sensitive information.

| Need | Export |
| --- | --- |
| A client copy | **For sharing** keeps the public title, text, selected quotations, analyses and tasks. Check for anything sensitive you wrote in the summary itself. |
| A workbook | Excel. Enable the extra evidence option to include original rows, quoted passages and correction notes for an internal review. |
| A presentation or memo | PowerPoint or Word with editable content. Check line breaks and fonts in the receiving application. |
| Lightweight text | Markdown includes text and tables. CSV contains the sheet named in the export panel. |
| A working copy | The `.arcbolt.json` handoff includes parsed material, corrections, drafts and comments. Choose **My work → Open** to load it as an independent copy. Opening a handoff does not run an agent or command. |

### Inputs and limits

Paste text or import CSV, TSV, XLSX, JSON records, JSONL, plain text, Markdown, SRT, VTT, DOCX, PPTX and PDFs with a text layer. Paragraphs, page numbers and slide numbers help locate passages. OCR scanned pages first. Save a calculated workbook before import. The reader uses available values and does not recalculate formulas, run macros or reproduce source formatting.

Ordinary imports allow up to 16 MiB per file. Each table must fit within 50,000 rows, 256 columns and 400,000 cells. A report accepts up to 20 sources and about 23 MiB of parsed material. Multiple tabs may contribute multiple sources. [Archive and text limits](../studio/common.mjs) also apply. Split larger inputs by period, sheet or team.

For larger XLSX workbooks, row selection accepts files up to 64 MiB. Choose a sheet, the header row and the first and last Excel row numbers to include. The last row and hidden rows are included. Choose up to 50,000 rows and 400,000 cells. Only the selected range is saved and calculated. State the range and dates when sharing a subset. Archive and expansion limits still apply.

## Models and tools

Use **Models & tools** for report workflows. Open **Code projects → Agents & models** for agents that operate on a Git copy. Check protocol and tool requirements separately.

1. **Choose a destination.** Use a supported local CLI or select a preset or custom gateway. Match Chat Completions, Responses or Messages to the provider. Use the Base URL supplied by the issuer of your key, without the final endpoint such as `/chat/completions`. For a third-party gateway, select its address before entering credentials or retrieving the model list.
2. **Set credentials.** A key entered in the password field is held for this server session. Alternatively set an environment variable before launch and enter its name. Duplicating or exporting a connection omits key values. Catalog requests contact the selected server. A connection test may consume tokens.
3. **Select an exact model ID.** Enter one or load a catalog. Search by model, connection or domain. Set a default writer for new reports if useful. Public Hugging Face discovery needs no key. Confirm inference access, costs and tools for the selected route.
4. **Choose the work.** From a report, open **Ask AI**. Write from a request, answer with citations, extract tasks or plan spreadsheet analyses. Review the selected evidence, writer, reviewer and fallback. Assign parallel roles and optionally pause for approval before combining. Save role and retry settings to reuse a team.
5. **Review the result.** Planning uses your request, column names and types. Arcbolt calculates the figures locally. Citation tasks send selected material. Later steps may receive earlier drafts. Open each reference and inspect units and denominators. A clean number check cannot certify an interpretation.
6. **Recover carefully.** Open **AI tasks** to inspect attempts, outputs and usage. Review existing work before continuing. Completed steps saved locally can be reused after a restart. An interrupted provider request may have been billed even if the reply was lost. Estimates require prices and cannot enforce the final bill.

MCP tools support stdio and Streamable HTTP. Review the command or address before listing tools. Inspect each tool and its arguments before approving a call. Attach its result as new material if useful. Only connect services you trust.

### Control model traffic

Save your choices in **Models & tools → Request limits** or **Agents & models** in Code. Both workspaces use the same settings.

- **One at a time.** By default there is one shared API slot. A response, including a stream, must finish before the next call. Choose the 15-second preset or set your own delay. Parallel tasks have a separate limit. Follow your provider’s rules.
- **Pause built-in API requests.** Save to cancel queued API requests and stop new ones. Replies already in progress can finish. The choice survives restart. Clearing the checkbox and saving does not replay cancelled calls. To end an entire task, stop it on its own page.
- **Service pauses.** A 429 or a valid wait instruction on an error pauses models on the same origin. Check credentials and retest or update the connection after a 401 or 403. Restarting and lifting a manual pause preserve these restrictions.

The limit covers direct model calls, built-in Pi, connection tests and model directories in this instance. Other processes, external CLIs, MCP and user commands manage their own traffic. Local calculations and export still work while paused. [Verification notes in Chinese](product/5/27-pausing.md)

## Try my model

In **Models & tools**, choose **Try my model**. Pick a public order. Read the assignment, order data and local calculations, then check the destination. Arcbolt submits the order to the same connection in two ways. The first receives the parameters alone, once. The second also receives the seven locally computed figures and delivery rules. It has at most two attempts. A single CLI launch may include several internal calls. Arcbolt attaches no user files.

Distinguish arithmetic from formatting and citation errors. When the model writes prose, read the original answer. Fields that cannot be aligned are left blank. Reopen the record from **Activity → All AI tasks** to repeat on another connection. The JSON receipt omits the endpoint, connection label and free text. It includes numeric fields, citation IDs, status, timing and reported usage.

<img src="../.github/trial.webp" width="510" alt="Order 02, with a prose answer next to a usable seven-column delivery">

The [CLI example](#cli) with `trial` sends a real order and can incur charges. It needs credentials available to the CLI process. The default order is 02. Use `--effort high` for high reasoning on the official DeepSeek Chat route. The default is off. Exit code 0 means that both runs returned reviewable answers. Inspect `score.pass` on each arm to check the delivery.

## Find and check evidence

[Compare two interviews](https://hebertzhu.github.io/arcbolt/#voices). Inspect the surrounding text for each passage. Keep both supporting and conflicting quotes. Flag gaps when a document has no direct support. Replacing sources keeps the questions and requires a fresh choice of evidence and judgments.

In the local app, switch to the question view and choose **Rank English text**. A separate action downloads and verifies about 23.9 MB of MiniLM files from Hugging Face. Run the local ranking step to reorder up to six passages per source. The download site receives a file request. The question and passages stay on this computer during ranking. You can remove the files. The default term search runs without this download. [Evidence retrieval](product/5/13-retrieval.md)

In a local spreadsheet report, choose **Ask about rows**. Inspect the filters, source rows and answer. An extra attempt costs another request. With multiple documents, select **One row per document** for field extraction. Check destinations and request limits first, then verify blanks, units and source locations. [Table questions](product/5/17-table-results.md) · [Receipt fields](product/5/16-cord-results.md)

Open **Ask AI** in a report. Review the selected passages, destinations, attempts and output limits. Each extra request may add cost. Choose the simplest method that makes the answer checkable.

| Goal | What to inspect |
|---|---|
| Fill a table from original text | Enter one field or question per line. Inspect each match and each missing value. Two independent readers can send disputed fields back for review. The reviewer receives the selected source text again. |
| Calculate from source numbers | Check the rows, headers, units and precision. Select up to 500 numbers. The model proposes a formula and Arcbolt reads the original operands and computes it locally. An independent estimate can flag a discrepancy. Two formulas can also reveal different source references. |
| Choose a different formula | Expand the competing proposals and inspect time periods, denominators and units. A local switch recomputes the result and clears your approval. Review again before exporting or accepting it. The workbook preserves the alternatives. Rerunning resets the selection. |
| Deliver a fixed row | Set paragraph, length, phrase, delimiter, column and numeric requirements for a cited brief. Allow a same-connection revision if useful. A valid layout alone cannot guarantee a correct answer. |

[Reading runs](product/4/19-cross-read.md) · [Independent formulas](product/4/23-two-formulas.md) · [Recount the scores](../records/4/)

![An original figure, its location and the formula](../site/assets/calculation.webp)

## Code projects

**Project overview** shows two tasks side by side, including recent progress, checks, usage and changes. They can belong to different projects. An acceptance command can print a separate line like `ARCBOLT_METRIC {"name":"Peak","value":224,"unit":"B"}`. The command must still exit with an error if a limit is exceeded. Compare the same command, inputs and units. [Measured example](product/5/21-coding-results.md)

Open **Code projects** in the local sidebar or turn a report requirement into a task draft. Review the goal and target project first. Bring the check summary back into a new or existing report, without automatically including code, command output or private comments.

- **Run a guided example** creates a throwaway Git project with scripted ticket fixes. Verification and undo run locally. The [browser exercise](https://hebertzhu.github.io/arcbolt/#tickets) runs the same example functions in memory.
- **Public tasks → Recheck** retrieves a pinned public revision and checks recorded patches in separate local copies. No model credentials needed. Inspect unfamiliar code before executing it.
- **Public tasks → Solve** opens the original problem as a draft for your agent. See the [environment requirements](evidence.md#python-environments) for Python.

## Your first project

1. Add a trusted Git folder with at least one commit. Select a folder or paste an absolute path. **Check** inspects the current commit and may suggest commands. Review them before filling the fields.
2. Add setup commands for a fresh copy, such as `npm ci --ignore-scripts`. Uncommitted changes, ignored files and existing dependencies stay in the original directory. Submodules are not initialized.
3. Set a repeatable verification command, such as `npm test`. A failing command must exit nonzero. With checks blank you can review or export changes, but cannot apply them directly. Add relative protection patterns such as `tests/**` or `**/*.test.ts` to reject changes to those files.
4. Write a task, or import a public GitHub issue. Inspect imported text. Issue import uses the anonymous API, so you can paste the text manually when rate limited. You can attach up to three tracked skills from `skills/<name>/SKILL.md` or the equivalent under `.agents/skills`, `.claude/skills` or `.pi/skills`.
5. Select one to four profiles. The default task limit is two. Built-in API calls have a separate queue with one slot by default. Change it in **Agents & models**. Use **Plan first** to ask for a plan before editing. The plan must leave no Git changes.
6. Compare candidates from the top bar. Pick two to view their edits relative to the same original file. Expand the review panel for the patch, command output and activity. Search candidate files, jump to a line and add a note. Choose which notes to include in a follow-up. Recheck a note if the file has changed. Open the candidate files to edit an idle, unapplied implementation. Saving invalidates the last verification.
7. Review the exact patch. **Apply** writes it to a clean original checkout at the same commit. Nothing is staged, committed or pushed. **Undo** is available while affected files still match, before staging or committing. Archive a committed change from the task menu.

Use one executable per line in setup and verification. Commands do not expand shell operators, redirects or environment variables. Quote paths with spaces, use a JSON argv array such as `["node","scripts/check app.mjs"]` or call a reviewed script. Tests that change the patch invalidate the result. Keep generated outputs in ignored directories.

### Search the repository and limit edits

In **New task → Retry policy & limits → Allowed edits for this task**, enter up to 20 relative path patterns, one per line. A match with any pattern is enough. Protected paths still take priority. If you also specify individual files they must satisfy both rules. With just patterns, the agent can search and read across the project. The initial request does not automatically include the files' full contents.

Built-in gateway tools check paths before writing. The editor opens other files read-only. Changes by external agents are checked on the Git-visible patch before verification. These rules persist on handoff or recheck. They do not isolate external commands, ignored files or other side effects. Unrelated new tasks start with no pattern limit.

For a fix that should keep the same files, select **Only edit existing files** or pass `--existing-only`. The built-in gateway omits its file creation tool. Before verification, Arcbolt rejects added, removed or renamed paths relative to the starting commit, including unignored scratch files. This option works with `--edit-only`.

```sh
node bin/arcbolt.mjs run --project ../my-app --agent codex --goal "Keep the original dtype" --edit-only "src/**/*.py" --edit-only "lib/**/*.py" --existing-only --reproduce --check "python -m pytest"
```

## Reproduce before fixing

In a new coding task, choose **Mode → Reproduce before fixing**. Arcbolt runs your checks on the original commit after setup in each copy. If they all pass, it skips the model. A nonzero exit sends the agent a short failure excerpt before the first edit. Arcbolt then runs the checks again. Use trusted commands whose output contains no secrets. A failing exit may also indicate an environment problem. If a command fails to start or setup or the original check changes the Git patch, the initial attempt stops.

Original checks are recorded separately and do not consume an agent round. For named cases present in both logs, look for regressions even when the total stays the same. A nonzero exit cannot pass. This mode starts from a commit, without an existing patch. To try a more expensive model only on failure, choose a fallback and allow at least two rounds. Review both destinations and their rates first.

**Check what ran.** Arcbolt reads standard summaries from direct `node --test` (spec or TAP), `pytest` and `python -m pytest` commands. Recognized empty or all-skipped runs and failures reported alongside a successful exit cannot pass. A recognized empty baseline stops before the model runs. After reproducing a failure, a successful check must still report at least as many executed tests when the same command provided a count on the original. Inspect filtered tests, duplicate names and dynamic cases. Truncated output, wrappers, unusual formats and file-only tests can defeat summary parsing. For exact acceptance, verify the expected case IDs with a separate checker that exits nonzero on failure. [Details](product/4/28-early-check.md)

**Stop early if the patch passes.** With reproduction and a single built-in gateway, enable this option or add `--check-early`. Use it only when checks cover the whole task and are safe to repeat. In round one, after a write and four consecutive inspection turns, Arcbolt can run the checks once before the model finishes. A pass ends the round without a further summary request. A failure supplies a short diagnostic to the same agent, within the existing turn and time limits. Checks take time too. The option starts off.

**Retry with the same DeepSeek model.** Select one official DeepSeek Chat connection with coding reasoning off or low. Enter a check and choose **Use high reasoning after failure**. Keep the same agent and allow at least two rounds. Later rounds can use high reasoning after a failed check or a tool or output limit. It can take longer and cost more. This affects only the current task. On the CLI, add `--retry-high` to `run` without `--fallback` or `--plan`. [Conditions and 40 recorded runs](product/4/25-reproduce.md)

For official DeepSeek Chat coding rounds with at least 12 turns, Arcbolt reminds the model at the halfway mark if no write succeeded, then with three turns left. Reminders never extend the limit. If the first round hits a limit before producing a checkable patch, an automatic high-reasoning retry keeps the original failure excerpt from reproduction. [Compare seven real issues](https://hebertzhu.github.io/arcbolt/#repairs).

## Pick up an existing change

Choose **Pick up local changes** in a new coding task. Use the current working tree, another tree or a separate clone at the same HEAD. Select 1–50 tracked text files and a patch of at most 2 MiB. Partially staged files contribute their current working content. Untracked files, binaries, submodules, symlinks, protected paths and common secret files are excluded.

Review the target, patch and commands. Intake itself makes no model calls. It applies the selected patch to a separate copy for verification. Your source worktree stays unchanged. Applying requires a clean destination. If the source is your current project with local changes, export a patch and preserve that work. [T3 Code, Orca and Mira handoffs](product/4/11-peer-results.md)

## Agents

Open **Agents & models**. Detection means the executable exists on the launcher's PATH. Log in with the original tool first. Copy a built-in profile to select a different model.

| Connection | Setup |
| --- | --- |
| Codex CLI | Check `codex exec --help`. Tested with 0.180.0, ephemeral sessions, read-only for planning and workspace-write for implementation. Older releases may lack required flags. |
| Claude Code | Install and authenticate `claude`. Arcbolt requests streaming JSON, using plan or acceptEdits as appropriate. |
| Pi CLI | Install `pi` to use the CLI with file tools. The built-in Pi SDK for gateways runs independently. |
| Agent Client Protocol | Provide the exact trusted ACP launch command. The agent must supply its own tools. Only single-use grants are offered. Permission requests are denied during planning. |
| DeepSeek | In **Models & tools** add a session key, or set `DEEPSEEK_API_KEY` before launching and choose that variable. Pick an available ID such as `deepseek-flash`. Check the coding reasoning level and limits. A separate document workflow can request a different level. |
| Hugging Face | Browse live tool-enabled routes. Each model shows the best route for the selected price, speed or context sort. Use a session key or `HF_TOKEN` for authenticated calls. Check provider pricing and terms. |
| Magpie | Start the local gateway and verify the port. The preset uses `http://127.0.0.1:3425/v1`. Fetch a model or routing group. |
| CC Switch | Enable a compatible local proxy and check your selected provider. The preset uses `http://127.0.0.1:15721/v1`. The preset expects streaming Chat Completions with tools. Configure a matching protocol for a different route. |
| Compatible endpoint | Use HTTPS for remote hosts. For local servers HTTP is supported. Supply an environment variable **name** such as `ARCBOLT_KEY_TEAM`, or leave it blank for a local service without authentication. |

Use your operating system's preferred secret manager. For a temporary PowerShell 7 session where the variable is not already set, run the following in the Windows bundle folder.

```powershell
$env:DEEPSEEK_API_KEY = Read-Host 'DeepSeek API key' -MaskInput
try { .\Start.cmd } finally { Remove-Item Env:DEEPSEEK_API_KEY }
```

The code profile form accepts the variable **name** only. To use the temporary password field instead, go back to **Models & tools**. Both views share the connection. Keep credentials out of tasks, links, screenshots and the repository. Gateway defaults are 32 model requests per round and up to 8,192 generated tokens per response. Actual limits can be lower. Multiple profiles or rounds can incur separate charges. Request limits are not monetary caps.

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
node bin/arcbolt.mjs trial --agent codex --order 2 --json
node bin/arcbolt.mjs run --project ../my-app --agent codex --goal "Fix refunds" --check "node --test" --reproduce --json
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

The [media kit](https://hebertzhu.github.io/arcbolt/press/) has English and Chinese captions, four QR posters in each language, brand artwork and the walkthroughs. Edit the caption, decide whether to include the demo link, then copy it. Changes are kept only on the open page. Reloading or changing languages resets them. You choose where to publish. [Rebuild the posters](../site/art/README.md).

## Build

From source, run `npm ci --ignore-scripts` and `npm run build:portable`. The build writes a new `dist/Arcbolt` folder and license notices for the bundled dependencies. It intentionally refuses to overwrite an existing directory. `npm run site` emits the static English and Chinese pages to `dist/site`. `npm run site:offline` emits the offline folder at `dist/Arcbolt-demo`. Keep the full output tree. For web hosting include `.nojekyll`. Package and site builds require development dependencies.

To include the [showcase](../examples/), run `npm ci --prefix examples --ignore-scripts` and `npm --prefix examples run build` first. To host the [refund](https://hebertzhu.github.io/arcbolt/watch/refund/), [order](https://hebertzhu.github.io/arcbolt/watch/), [game](https://hebertzhu.github.io/arcbolt/watch/code/) and [budget](https://hebertzhu.github.io/arcbolt/watch/budget/) clips on your own site, put all eight MP4 files from the [press kit](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-press-kit.zip) in one folder. Set `ARCBOLT_MEDIA_DIR` to that folder before `npm run site`. The offline edition omits video pages and the showcase.
