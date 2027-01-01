<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/"><img src=".github/cover.jpg" width="100%" alt="Arcbolt 4 · Check the work behind an AI answer"></a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/#try"><strong>Try it live</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-windows-x64.zip"><strong>Download for Windows</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/watch/code/"><strong>Watch 32 seconds of gameplay</strong></a> &nbsp;·&nbsp;
  <a href="docs/guide.md">Guide</a> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a>
</p>

# Arcbolt

**Give an agent a task and a way to check its work.** Run coding agents in separate Git copies, trace an answer back to a sentence, or recalculate a budget down to the cent. When a step fails, pick up from there with the same model or a different one.

[Open the browser workspace](https://hebertzhu.github.io/arcbolt/app/?lang=en) without a login or key. Use the [local app](#quick-start) for model connections, tools and Git.

## The game passed 24 checks. What broke the other two?

A player starts a boost and collects a pickup on the same frame. Which happens first? DeepSeek Flash missed two timing cases in the flight module. Arcbolt sent the failures back to the same agent in the same copy. **All 26 checks passed on the second run.** The tower defense module passed 28 on its first run.

[![Three independent agents and the two rounds it took to fix flight timing](site/assets/desk.webp)](https://hebertzhu.github.io/arcbolt/watch/code/)

[![Watch the packaged game fly through 48 rings at sunset](examples/ue/sunrail.webp)](https://hebertzhu.github.io/arcbolt/watch/code/)

The agents wrote gameplay modules. The maintainer built the scenes, integrated the code, tested and packaged the game. [Unreal 5.9 source](examples/ue/) · [Engine runs](docs/product/4/16-driftglass.md) · [Five apps to try in a browser](https://hebertzhu.github.io/arcbolt/lab/?lang=en)

## How much can tools change the answer?

**Try the quote.** [Move the price from $45 to $48](https://hebertzhu.github.io/arcbolt/#try). The extra budget changes from $1,420 to $1,768. Check which stores joined the order, then download an editable Excel workbook.

[![Two store lists and a supplier quote. See why 95 sets became 116.](site/assets/budget.webp)](https://hebertzhu.github.io/arcbolt/#try)

**Try your model.** In the local app, open **Models & tools → Try my model**. Give it an order to calculate on its own. See how the same model handles the order with the local calculation and formatting rules. Compare seven values, citations, attempts and time. [Replay the recorded runs](https://hebertzhu.github.io/arcbolt/#runs) · [Run your own](docs/guide.md#try-my-model)

**[Can DeepSeek catch up?](https://hebertzhu.github.io/arcbolt/#compare)** Compare gains, losses, calls and time on four sets of tasks. Save a chart with a QR code back to that comparison. On 61 tables, Flash on high reasoning scored one more than local Codex with the same two-formula workflow. On [96 other tables](docs/product/4/22-independent.md), the independent Flash estimate scored 84. The reviewed result scored 82.

| Task | What we observed |
|---|---|
| [24 new orders](docs/product/4/15-results.md) | With reasoning off, assisted Flash delivered all 24 rows ready to import. High reasoning alone and a local template also passed all 24. Fixed rules need no model. |
| [61 financial tables](docs/product/4/23-two-formulas.md) | High-reasoning Flash went from 46 correct direct answers to 52 with two independent formulas. Both formulas agreed and still missed the reference on six questions. |
| [160 reading questions](docs/product/4/19-cross-read.md) | High-reasoning Flash went from 119 to 129 correct. The Astra route on a third-party gateway got 140 with the same two-read workflow. |
| [Five repository fixes](docs/product/4/20-repairs.md) | High-reasoning Flash, local Codex and the Astra gateway each completed all five fixes with 428 tests passed and 20 skipped. |
| [Seven new Sphinx issues](https://hebertzhu.github.io/arcbolt/#repairs) | Flash passed 2 with reasoning off, 6 after seeing the original failure with optional escalation, and 6 starting on high. Local Codex and the Astra gateway each passed 7. The one escalation failed. [Method](docs/product/4/26-sphinx.md) |
| [Eleven new xarray issues](https://hebertzhu.github.io/arcbolt/?issue=300#repairs) | With reasoning off, Flash passed 9 without reproduction and 10 after seeing the original failure. Two of those ten patches left extra files. Local Codex and the gateway each passed all 11. [Where all four Flash routes failed](https://hebertzhu.github.io/arcbolt/?issue=317#repairs) · [Records](docs/product/4/27-xarray.md) |

Request budgets differ. A gateway's underlying model cannot be independently verified. These observations apply to the tasks shown. [Recalculate the scores](records/4/) · [Evidence and failures](docs/evidence.md)

## Bring your agents

- **Code** · Start up to four candidates at one commit. [Reproduce the bug](docs/guide.md#reproduce-before-fixing), [retry with higher reasoning](docs/product/4/25-reproduce.md) or [pick up another tool's worktree](docs/product/4/11-peer-results.md). Restrict edits to existing files and opt into [early verification](docs/guide.md#reproduce-before-fixing) when the checks cover the whole task. Review the diff, add line notes and hand off a failing check. Apply a verified patch and undo it while the affected files still match.
- **Documents** · Match rows across sheets, look up missing fields, review changes and extract text with exact source positions. Have the model propose a formula, compute it locally and export editable Excel, Word and PowerPoint files. [Real workbooks](docs/product/4/13-deliverables.md)
- **Connections** · Use Codex, Claude Code, Pi, ACP or a compatible API. Connect DeepSeek, a Hugging Face route, Magpie or CC Switch. Confirm individual MCP tool calls. [Connection guide](docs/guide.md#models-and-tools)

## Quick start

| Edition | How to start |
|---|---|
| [Browser](https://hebertzhu.github.io/arcbolt/app/?lang=en) · [Offline ZIP](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-demo.zip) | Open the app, or extract the ZIP and open `Arcbolt-en.html`. Export a handoff before switching devices. |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-windows-x64.zip) | Extract everything and open `Start.cmd`. Keep the terminal open. Node.js is included. |
| [Portable](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-portable.zip) | Use Node.js 24 and run `node bin/arcbolt.mjs` in the extracted folder. No npm install required. |

To run from source, use Git and Node.js 22.19+ (24 recommended).

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

Tested primarily on Windows x64 and Chrome. Review the destination before sending material. Providers may charge for requests. External commands run with local permissions. A Git copy does not sandbox a process. [Trust and data](docs/guide.md#trust-and-data)

[Downloads and checksums](https://github.com/hebertzhu/arcbolt/releases/tag/v4.0.0) · [Media kit](https://hebertzhu.github.io/arcbolt/press/) · [Design](docs/design.md) · [Issues](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [Third-party notices](licenses/)
