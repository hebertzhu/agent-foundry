<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/"><img src=".github/cover.jpg" width="100%" alt="Arcbolt · A local AI workspace for reports and code"></a>
</p>
<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/app/?lang=en"><strong>Open the app</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/#try"><strong>Try an example</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-windows-x64.zip"><strong>Get Windows x64</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/watch/">Watch in 28 seconds</a> &nbsp;·&nbsp;
  <a href="docs/guide.md">Handbook</a>
</p>

# Arcbolt

**A local AI workspace for reports and code.** Turn spreadsheets and notes into editable reports. Click a chart to check the source rows. Give coding agents the same starting revision and compare their changes against the same tests.

Use your own files in the browser without an account or a key. Run the local app for model collaboration, MCP tools and Git projects.

## One store hasn't reported. Who's actually ahead?

[Open the weekly sales report.](https://hebertzhu.github.io/arcbolt/#try) East leads with 44,800. Station, a store in the North, has a blank sales figure.

1. Enter **18,000** and the regions tie. Change it to **19,800** and North leads with **46,600**.
2. Click North to see its four stores. Open the report to inspect the original blank and the correction.
3. Export to Excel, Word or PowerPoint. Keep the calculation as a template for next week.

[![Weekly sales report with regional totals and the missing entry in its source rows](site/assets/report.webp)](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=revenue)

| Try another task | What you can check |
| --- | --- |
| [Turn notes into tasks](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=launch) | Trace each action, owner and deadline to the meeting notes |
| [Explore 344 penguins](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=nature) | Find two missing weights and calculate the mean for each species |
| [Compare two interviews](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=interview) | Choose supporting quotes for a short decision brief |
| [Review a ticket fix](https://hebertzhu.github.io/arcbolt/#tickets) | See how someone could get a second ticket, apply the fix and undo it |

The penguins come from [Palmer Station field observations](docs/product/datasets.md). The other examples are fictional. Ticket edits are scripted. [Start with your files →](https://hebertzhu.github.io/arcbolt/app/?lang=en)

## Bring your agents

**Have a second model review the plan.** Assign a writer and reviewer or split a question across several roles. Inspect the destination and material before sending. Pause before combining drafts. In this run on a public Microsoft workbook, two models received a request and column descriptions. Arcbolt computed the amounts locally.

[![A two-model planning run on a public financial workbook](site/assets/agent-review.webp)](docs/evidence.md#finance)

**Keep the patch that passes.** Up to four candidates start in separate Git copies. Search files, compare changes and leave line notes. When a run stops, another agent can continue with the files and the failed checks. Edits require fresh verification. Apply a reviewed patch to a clean project and undo it while the changed files still match.

[![Two ticket fixes in the local code workspace, with the checks that separated them](site/assets/desk.webp)](docs/evidence.md#code)

- **Connect existing tools.** Use Codex, Claude Code, Pi, ACP or an existing Magpie or CC Switch gateway. The report workspace supports Chat Completions, Responses, Messages and manually confirmed MCP calls. [Connection guide](docs/guide.md#models-and-tools)
- **Move between reports and code.** Turn a requirement into a coding task draft. Bring a summary of the checks back into the report when the change is ready.

## Quick start

| Edition | How to start |
| --- | --- |
| [Browser](https://hebertzhu.github.io/arcbolt/app/?lang=en) · [Offline ZIP](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-demo.zip) | Open the app, or extract the ZIP and open `Arcbolt-en.html`. Export a handoff before switching devices. |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-windows-x64.zip) | Extract everything and open `Start.cmd`. Keep the terminal open. Node.js is included. |
| [Portable](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-portable.zip) | Bring Node.js 24 and run `node bin/arcbolt.mjs` in the extracted folder. No npm install required. |

Reporting works without Git. Install [Git](https://git-scm.com/downloads) for code projects. To run from source, use Git and Node.js 22.19+ (24 recommended).

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

## Check the results

| Public task | Observed result |
| --- | --- |
| [GDPval time study](docs/evidence.md#hours) | 15,918 entries, 44,258.685 hours, five slides with four editable pie charts |
| [Microsoft financial sample](docs/evidence.md#finance) | After excluding 93 discontinued-product rows, Canada ranked second by profit and Germany third |
| [Multi-sheet workbook](docs/evidence.md#worksheets) | Selected the earthquake data from three sheets. Magnitude 4.5 was the most frequent, with 107 of 1,000 observations |
| [Field and survey data](docs/evidence.md#penguins) | Recomputed valid weights, a blank group and the denominator of a coffee vote |
| [Eight upstream coding tasks](docs/evidence.md#code) | 15 failures on original revisions. One independent Codex fix per task produced 530 passes and 20 skips |

[Download example files and results](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-evidence.zip) · [Recalculate](docs/product/datasets.md) · [Replay a patch](docs/evidence.md#recheck-the-patches) · [Failed attempts and recovery](docs/evidence.md#live-model-handoff)

We tested selected problems on Windows x64 and Chrome. No official benchmark score or cross-product ranking is implied. Scanned documents need OCR first. Remote models may receive selected data and charge for requests. External agents and commands run with local permissions. Only use trusted projects. [Trust and data](docs/guide.md#trust-and-data)

[Design](docs/design.md) · [Releases and checksums](https://github.com/hebertzhu/arcbolt/releases) · [Press kit](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-press-kit.zip) · [Issues](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [Third-party notices](licenses/)
