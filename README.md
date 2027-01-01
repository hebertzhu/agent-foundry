<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/"><img src=".github/cover.jpg" width="100%" alt="Arcbolt 5 · AI work you can verify"></a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/#channels"><strong>Edit a live example</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/watch/refund/">Watch 28 seconds</a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-windows-x64.zip"><strong>Download for Windows</strong></a> &nbsp;·&nbsp;
  <a href="docs/guide.md">Guide</a> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a>
</p>

# Arcbolt

**Run last week’s report on this week’s files.** Arcbolt is an open-source, local-first AI workspace. Trace a number to a row, a quote to a passage or a code change to a test. Keep the first draft, replace the inputs and review what changed.

[Open the browser app](https://hebertzhu.github.io/arcbolt/app/?lang=en) to work with your files without an account or API key. Use the [local app](#quick-start) for models and Git.

## Five orders. Where did $900 go?

[Open the worksheet](https://hebertzhu.github.io/arcbolt/#channels) and subtract the refund on order 002. Revenue drops from $1,640 to **$740**. Online leads the store by $400 to $340. Change the first order from $220 to $280 and the two tie. Download the workbook to check your changes.

[![Open the editable report to inspect revenue, order counts and each channel’s share](site/assets/reports.webp)](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=channels)

Next week the columns move and “Refunded” becomes “Returned.” Start from the saved report, match renamed columns and review any filters that no longer match. Keep both versions. Share just the excluded order IDs with your client and keep the full ledger for review. [Try two weeks of files](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-tryout.zip) · [Export guide](docs/guide.md#choose-what-leaves-the-workspace)

## Pick a task

| Try it | What to check |
| --- | --- |
| [Follow up after a meeting](https://hebertzhu.github.io/arcbolt/#minutes) | Mark the budget done. Check that the draft still lists open and unassigned work. You decide when to send it. |
| [Compare two interviews](https://hebertzhu.github.io/arcbolt/#voices) | Select passages side by side. Add your judgment. Replace one interview and check which claims still have support. |
| [Explore 344 penguin observations](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=nature) | Compare median body mass and sample standard deviation by species. Find the two missing weights. |
| [Recalculate a purchase](https://hebertzhu.github.io/arcbolt/#try) | Separate the effect of quantity from price. Move the quote from $45 to $48 and the increase goes from $1,420 to $1,768. |
| [Fix a duplicate waitlist entry](https://hebertzhu.github.io/arcbolt/#code) | Run two downloadable implementations and see which passes all checks. This browser example uses prewritten code. |

**Choose what to hand over.** Download editable Word, Excel, PowerPoint and Markdown in one ZIP. Save the follow-up as text. Add supporting rows and corrections for internal review. To resume editing, keep the `.arcbolt.json` handoff private. It includes imported material.

## The tests pass. What happens if we add a memory limit?

A pagination fix returned 20 items by copying a million. We added the same memory check to two working patches. DeepSeek Flash’s first patch failed. With the new requirement and failure log in the same working copy, it cut peak allocation from **8,000,280 to 416 bytes**. Local Codex used 224 bytes on its first try. [Method, runs and limits](docs/product/5/21-coding-results.md)

[![Compare Git copies, memory measurements, verification results and a diff](site/assets/projects.webp)](docs/product/5/21-coding-results.md)

- **Code projects** · Use Codex, Claude Code, Pi, ACP or a compatible API. Reproduce a failure, work in separate Git copies, protect tests and inspect the patch. Apply, hand off or undo when ready. [Code guide](docs/guide.md#code-projects)
- **Models and tools** · Connect DeepSeek, Hugging Face routes, Magpie or CC Switch gateways. Confirm MCP calls yourself. Built-in API calls share one slot by default. Add a 15-second gap after replies or pause sending. External CLIs and MCP servers control their own traffic. [Request limits](docs/guide.md#control-model-traffic)
- **Working examples** · [Play five browser projects](https://hebertzhu.github.io/arcbolt/lab/?lang=en) · [Watch an Unreal Engine 5.9 build](https://hebertzhu.github.io/arcbolt/watch/code/) · [Read the source](examples/). A model wrote two gameplay modules. Maintainers built the scenes, integrated the modules and verified the game.

## When did the workflow help?

| Task | Observed result |
| --- | --- |
| [96 table questions](docs/product/5/17-table-results.md) | Flash went from 58 correct to 65 after validation and revision. It gained 21 answers and lost 14 at the cost of 19 extra requests. |
| [92 receipts](docs/product/5/16-cord-results.md) | Across 456 fields with responses on all four paths, Flash improved from 414 to 427. A third-party gateway went from 430 to 432. |
| [831 questions about English papers](docs/product/5/13-retrieval.md) | A labeled passage appeared in the top three for 99 questions in v4, 423 in v5 and 455 with optional local reranking. This measures retrieval only. |

On the 70 table questions with responses on all four paths, assisted Flash got 47 right and the gateway’s direct answers scored 60. Gateway identity was unverified and request budgets differed. These runs do not establish a general model or product ranking.

[Evidence and limitations](docs/evidence.md) · [Tool comparisons](docs/product/4/11-peer-results.md) · [Design](docs/design.md) · [Research and architecture](docs/product/5/) · [Two-round tryout](examples/tryout/)

## Quick start

| Edition | How to start |
| --- | --- |
| [Browser](https://hebertzhu.github.io/arcbolt/app/?lang=en) · [Offline ZIP](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-demo.zip) | Open the app, or extract the ZIP and open `Arcbolt-en.html`. Save a handoff before switching devices. |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-windows-x64.zip) | Extract everything and open `Start.cmd`. Keep the terminal open. Node.js is included. |
| [Portable](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-portable.zip) | Use Node.js 24 and run `node bin/arcbolt.mjs` in the extracted folder. No npm install required. |

From source, use Git and Node.js 22.19 or later. We recommend Node.js 24.

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

Tested primarily on Windows x64 and Chrome. Model calls may incur charges. Review the destination and content before sending. Git copies share your machine’s permissions. Only run trusted projects and commands. [Trust and data](docs/guide.md#trust-and-data)

[Downloads and checksums](https://github.com/hebertzhu/arcbolt/releases/tag/v5.0.0) · [Posters, videos and editable sources](https://hebertzhu.github.io/arcbolt/press/) · [Issues](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [Third-party notices](licenses/)
