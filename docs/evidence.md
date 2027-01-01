# Arcbolt 5 · What actually ran

[中文首页](../README.zh-CN.md) · [English](../README.md) · [复算说明](../records/5/) · [Download evidence](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-evidence.zip)

**先问任务是什么。** 表格题看答对多少、为此多发几次请求。阅读看能不能找回有依据的原文。编程看验收能否复现、保护文件有没有改变、采用后还能不能撤回。平台偏好需要真人使用后另测。

| Task | Observations | Records |
| --- | --- | --- |
| [WikiTableQuestions](product/5/17-table-results.md) | DeepSeek Flash answered 58 of 96 directly and 65 after revision. The assisted path gained 21, lost 14 and took 115 calls versus 96. Across 70 four-way responses, assisted Flash scored 47 and the direct gateway 60. The gateway left 22 questions unattempted. | [Selection](../records/5/table-selection.json) · [Attempts](../records/5/table-answers.json) |
| [CORD receipts](product/5/16-cord-results.md) | Values plus locations. On 92 receipts with responses on all four paths, Flash went from 414 to 427 of 456 fields. The gateway went from 430 to 432. The full batch retains eight authentication failures. | [Fields and attempts](../records/5/cord.json) |
| [QASPER](product/5/13-retrieval.md) | 831 eligible English questions from 261 papers. The top three passages contained labeled evidence 99 times in v4, 423 with term search and 455 with optional local MiniLM. The last path still missed 376. | [Passage IDs](../records/5/qasper.json) |
| [Statistics](product/5/10-statistics.md) | Local calculations. Seven runs on public datasets passed 516 independent numeric checks. A 10,000-row retail slice and a separate 1,000-row range were compared with a second workbook reader. The full 541,909-row dataset was never loaded as one report. | [Files and groups](../records/5/measures.json) |
| [Two Python projects](product/5/21-coding-results.md) | Flash and local Codex passed the original functional checks in four independent copies. A later memory limit rejected one pagination fix. The same Flash connection revised it. Separate adoption and undo checks passed. | [Checks and memory](../records/5/coding.json) |

Run `node records/5/recount.mjs` at the repository root. This recomputes counts from saved observations without calling models. The external gateway’s model identity was unverified. Local Codex does not expose all service requests. Models, tool permissions, retries and input budgets varied. Results are task-specific.

### Use and delivery

- [Ten first inputs](product/5/22-first-use.md) · Seven reached a result directly, one needed confirmation and two surfaced missing information. These are browser checks on fixed inputs. [Previous](../records/5/first-use-v4.json) · [Current](../records/5/first-use-v5.json)
- [Export and replace sources](product/5/18-delivery.md) · Checked output structure, WPS rendering for selected files and preservation of the earlier report. [Tryouts](product/5/26-tryout.md) exercised 32 further document packages in English and Chinese. The new code exercises used simulated model edits and real Git and Node checks.
- [Request limits](product/5/27-pausing.md) · Loopback and simulated responses covered shared slots, manual stops, authentication failures, service delays, cancellation and restart. The queue is local to one process. External clients and MCP manage their own requests.
- [Web examples](product/5/23-browser.md) · [Videos and projects](product/5/24-launch.md) · [Two-round task pack](../examples/tryout/). No human preference or retention score has been collected.

## Arcbolt 4 · Earlier runs

[中文首页](../README.zh-CN.md) · [English](../README.md) · [Recount the records](../records/4/) · [下载版本](https://github.com/hebertzhu/arcbolt/releases/tag/v4.0.0)

**能否帮同一款模型多做对一些？** 有些任务能。先看能否直接算、直接查、直接验。用例恰好覆盖问题时，发现失败后可以有针对性地重试。账目、文字和代码的证据不同。下表也保留了加步骤后反而少答对、或不需要模型的情形。小样本、重复使用的开源题和不同调用预算都不适合排产品名次。

### Read the comparison

| Task | Observed outcome | What could mislead |
|---|---|---|
| [24 orders](product/4/15-results.md) | With reasoning off, Flash met all delivery requirements on 24 of 24 when given a local calculation and output rules. Direct answers met the full contract on none. [Inspect each row](https://hebertzhu.github.io/arcbolt/#runs). | The score requires a parseable row, values and citations. Some answers contained the right numbers in prose. Direct high reasoning and a local template each passed all 24. |
| [120 financial questions](product/4/21-numbers.md) | Grounded formulas improved Flash with reasoning off from 94 to 101. Local Codex fell from 113 to 108. | One point requires both value and unit. Recomputing an incorrect formula cannot fix the choice of operands. |
| [96 other tables](product/4/22-independent.md) | High-reasoning Flash had 84 correct independent estimates and 82 correct combined results. The Astra gateway scored 83 and 81. | These are separate branches of one workflow. The combined result can lose a correct estimate. |
| [61 more tables](product/4/23-two-formulas.md) | High-reasoning Flash scored 46 direct and 52 after two formulas. The gateway went from 49 to 50 and local Codex from 50 to 51. | In the paired final answers, Flash alone got two right vs Codex alone one. Six agreements between Flash formulas were still wrong. Flash used 131 API attempts for 61 final answers. |
| [160 reading questions](product/4/19-cross-read.md) | Two independent readings raised high-reasoning Flash from 119 to 129 and the Astra gateway from 137 to 140. | The gap remained. A blank can be correct on these questions. |
| [Five repository repairs](product/4/20-repairs.md) | Flash on high, the Astra gateway and local Codex each produced five passing patches. Each route had 428 passes and 20 skips. V4 Pro finished four. | Previously selected problems. The later Pro recovery used improved search and a manual continuation. |
| [40 attempts on five JS projects](product/4/25-reproduce.md) | A passing baseline avoids a model request. Checking a failing baseline alone left the final score at 4/10. In a second batch, named feedback reached 7/10. With high reasoning on failure, Flash recovered seven starts for 10/10. | Repeated tasks. Median time rose from 15.74 to 40.26 seconds between the last two settings. Nine agent rounds stopped early. A changed patch could still pass an independent check. |
| [Seven new Sphinx issues](product/4/26-sphinx.md) | Flash passed 2/7 with reasoning off and no reproduction. Reproducing the failure first with optional high reasoning gave 6/7. Starting high also gave 6/7. Local Codex and the Astra gateway passed 7/7. | The optional route got all six in round one. Its single escalation failed. The two sixes missed different issues. Checking the affected test files cannot rule out failures elsewhere. [Recount all 35 runs](../records/4/sphinx.py). |
| [Development recheck](product/4/26-sphinx.md#开发复验结果) | Repeating the same seven issues after adding budget reminders and retaining the baseline on an early stop, Flash finished 6 off, 5 with optional escalation and 6 on high. | Previously seen tasks, [separate records](../records/4/sphinx-recheck.json). Two attempts in one run wrote outside the requested scope and were rejected before tests ran. |
| [Eleven xarray issues](product/4/27-xarray.md) | Flash with reasoning off went from 9/11 to 10/11 with reproduction. The only additional pass was [issue 300](https://hebertzhu.github.io/arcbolt/?issue=300#repairs). The two higher-reasoning routes each passed 9. Local Codex and the gateway each passed all 11. | Two of the ten accepted patches left extra scripts. With an additional file-list rule that group would have 8 clean passes. One Codex call timed out with an acceptable patch but no usage report. [Audit all 66 runs](../records/4/xarray.py). |
| [Early verification](product/4/28-early-check.md) | In 22 new runs on the same issues, Flash with reasoning off passed 9/11 with regular checks and 7/11 with the optional early check enabled. Both arms reproduced first and allowed existing files only. | Two probes ran. Both failed. One patch recovered that round. Median time fell from 35.93 to 26.31 seconds, but summed time grew by 36.18 seconds. Three other pairs had different outcomes even without a probe. This option remains off by default. |

Official DeepSeek connections requested Flash or V4 Pro. Sol and Astra name requests through a third-party compatible gateway. Its underlying checkpoint is unknown. Codex ran with the locally configured CLI. **None of these numbers establishes an advantage over an official OpenAI flagship.** Model budgets, caching, internal calls and the amount of local computation varied. The reading and arithmetic scores use our own documented rules on public development samples. They are independent of the official leaderboards.

[Use your own connection](guide.md#try-my-model) for one public order. [Recount without any model](../records/4/README.md) for the historical measurements. The browser demo uses fictional store lists. Its numbers differ from the real workbook below.

### Files and working software

- [GDPval and SpreadsheetBench](product/4/13-deliverables.md) · The original store lists changed from 1,228 to 1,257 stores. The order rose by $1,868.39. We reopened exported workbooks and checked formulas and cached values. Two spreadsheet tasks matched the expected values and types at 95,992 positions including blanks and existing cells. A separate receiving log lacked the records needed to assign locations. That report remains unfinished.
- [Retail planning](../examples/retail/) · A separate exercise allocated a month across 69 stores. The first checks failed. We corrected local rounding and kept the [original observations](../records/4/retail.json). The [downloadable practice sheet](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-retail-demo.xlsx) uses fictional data.
- [Field observations and revisions](product/4/13-deliverables.md#研究和长期修订) · Of 344 penguins, 342 had a recorded mass. Missing measurements stayed missing. The revision checks included 549,712 rows across two exchange-rate releases and 63 new lines in the Node.js changelog.
- [Six peer products](product/4/11-peer-results.md) · T3 Code, Orca and Mira each produced a passing change in their own worktree with a Pi execution path. Arcbolt imported each, verified 15 tests and reversed the adoption in the receiving repository. Magpie routed calls. CC Switch selected providers in an isolated desktop configuration. Pi also ran independent code tasks. These observations do not cover every feature or native cloud account.
- [Five working apps](product/4/12-examples.md) · Seven of ten candidates passed within two rounds, nine after handoffs. One needed a human diagnosis. The separately selected and integrated modules passed 108 checks. The [showcase](https://hebertzhu.github.io/arcbolt/lab/) uses local or browser test data, with no real payments or blockchain assets.
- [Unreal Engine 5.9](product/4/16-driftglass.md) · Flash improved the flight module from 24 to 26 passing checks and completed all 28 tower-defense checks on its first round. The editor and packaged game each passed 11 scripted checks. The maintainer supplied the world, interfaces, integration, checks and packaging. [Source](../examples/ue/) · [Watch](https://hebertzhu.github.io/arcbolt/watch/code/)

### What the controls cover

Windows x64 and Chrome were used. Browser measurements include emulated narrow viewports. Real model runs are separated from saved-patch replays and local simulated providers. We used controlled providers to check malformed answers, retries, permission and cancellation handling, and the change in requested reasoning after a failed check. A local check that passed on the original skipped the model. A missing program or a preparation command that changed the Git-visible patch stopped before the agent ran.

We have no independent authentication of third-party model identities, no paid Hugging Face inference comparison, no general compatibility claim for Claude Code or arbitrary MCP tools, and no cross-platform verification on macOS, Linux or physical phones. Opening the same file with independent readers cannot establish printing compatibility in every Office application. Git copies keep patch histories separate. Only run trusted commands. [Data and permissions](guide.md#trust-and-data)

---

## Arcbolt 3.0 and 3.0.1 archive

The rest of this page describes the earlier release, including its then-current integration coverage. Keep its measurements separate from version 4.

[中文首页](../README.zh-CN.md) · [Overview](../README.md) · [Inputs and recalculation](product/datasets.md) · [Download the results](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-evidence.zip)

**可以复算六份公开数据，查看两份办公交付样例，复放八道代码题。** 下面分开记录本地计算、真实模型调用和故障模拟。GDPval 与 SWE-bench 取了部分题目，未运行官方评分器。所有结果只描述所列任务和环境，不能据此推断工具排名。

| Check it yourself | What to open |
| --- | --- |
| Trace a number back to its input | [Browser example](https://hebertzhu.github.io/arcbolt/app/?lang=en&example=nature) · [Original downloads and hashes](product/datasets.md) · [Independent Python reader](../records/recalculate.py) |
| Inspect a model run | [Office, research and writing results](../records/studio-3.json) · [Four code problems across two services](../records/agents-3.json) |
| Run a saved patch | [Eight pinned tasks](../records/summary.json) · [24 checked states](../records/replay-3.json) · [Instructions](#recheck-the-patches) |
| See which failures were simulated | [Controlled scenarios](../records/simulations-3.json) · [Release criteria](product/05-evaluation.md) |

## Worksheets

**3.0.1 · 一千条地震记录中，哪个震级出现最多？** 将 [readxl 教程](https://readxl.tidyverse.org/reference/excel_sheets.html)的 [datasets.xlsx](https://raw.githubusercontent.com/tidyverse/readxl/dec72cdb2b8f0dfb7a2c12e01039fdecaa5561da/inst/extdata/datasets.xlsx) 拖到[工作台](https://hebertzhu.github.io/arcbolt/app/?lang=zh)。输入「在 quakes 工作表，按 mag 计数」，点「预览」确认选到 quakes 表。4.5 级出现最多，共 107 次。这里比较的是频次。

We imported the unmodified workbook in the browser, entered each request below, exported the resulting Excel file and checked all group sizes and values against independent calculations. The earthquake case ran in both languages. [Recorded cells](../records/worksheets-3.json) · [Recalculate from the original workbook](product/datasets.md#recalculate)

| Request | Selected sheet | Rows | Groups | Example result |
| --- | --- | ---: | ---: | --- |
| `mtcars: average mpg by cyl` | mtcars | 32 | 3 | 4 cylinders, 26.6636 mpg across 11 cars |
| `Show the average weight by feed` | chickwts | 71 | 6 | sunflower, 328.9167 across 12 observations |
| `Count by mag in quakes` | quakes | 1,000 | 22 | 107 observations at magnitude 4.5 |

**What broke in 3.0.0.** Reopening an exported sales workbook could count eight rows on its cover. A numeric grouping field could be mistaken for the metric. The new defaults select the sales analysis and preserve `mag` as a grouping field. We reopened both sales workbooks, the time study, the finance report and a task list. The corrected sales total was 140,800 and the time study total was 44,258.685 hours. A loopback test double also checked that only the active analysis sheet was selected for the model by default. No paid service was used in these checks.

## Hours

**15,918 rows → 44,258.685 hours → five editable slides.** We used the original time study workbook from [GDPval](https://huggingface.co/datasets/openai/gdpval), task `2ea2e5b5-257f-42e6-a7dc-93763f28b19d`. The first slide introduces the report. Each remaining slide has a native pie chart with a table. The largest activity was Service Request at 12,274.60 hours across 3,264 rows.

A person supplied the brief's mapping for all twelve activity names, including the spelling `Break/ Fix`. Arcbolt grouped the same hours by activity, margin, time sensitivity and strategic level. Each partition independently sums to 44,258.685. Investment accounts for 18,599.30 hours and cost for 25,659.385. Keep the third decimal when checking totals. The [reader](../records/recalculate.py) includes the full mapping.

The input, saved template and export were exercised in a browser on Windows. A second implementation read the source, spreadsheet and presentation with Python decimal arithmetic, openpyxl, python-pptx and the zipped XML. We inspected rendered slides and the chart data. This was a manual mapping exercise with local calculations. No model graded the output.

**Another GDPval task** (`a328feea-47db-4856-b4be-2bdc63dd88fb`) asked for a short administrative proposal. Two live models drafted and reviewed the proposal. A separate follow-up shortened the message. The 268-word DOCX displayed on one page in a browser reader. Page breaks can differ in desktop Word. Treat the text as an example draft needing human review. We made no legal or policy assessment.

## Penguins

**344 条野外观测，342 个有效体重。** [打开同一份观测数据](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=nature)，按 `species` 分组，对 `body_mass_g` 求平均，点类别检查原始记录。缺失体重没有当成零。

| Species | All rows | With a mass | Mean in grams |
| --- | ---: | ---: | ---: |
| Adelie | 152 | 151 | 3,700.66 |
| Chinstrap | 68 | 68 | 3,733.09 |
| Gentoo | 124 | 123 | 5,076.02 |

The Gentoo mean is **37.17%** higher than the Adelie mean in this sample. Arcbolt evaluated the ratio of unrounded means minus one locally. The browser run gave the models four summaries, checked the cited IDs and returned the draft for approval. The number check flagged no unmatched quantities. It cannot establish that the interpretation is sound. The separate team run used eight summaries. See [attribution and CC0 data](product/datasets.md#attribution).

**Two other datasets** tested missing categories and close results. For the Portal survey, 3,266 of 35,549 rows had no weight. Among the 32,283 valid weights, 101 lacked a recorded sex. They remain a distinct group. In the coffee survey, `prefer_overall` had 272 NA entries and 3,770 votes. D received 1,385 (36.74%), A 818, C 784 and B 783. Third place led fourth by one vote. No population inference was attempted.

## Finance

**After excluding Montana, 607 of 700 rows remain.** The [Microsoft tutorial](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-excel-stunning-report) supplied the business questions. We used the linked Financial Sample workbook and compared the plan and visible results with independent sums. The browser gave two live models a request and a column schema. The first planned three views and the second reviewed the plan. Arcbolt computed the values from the local sheet. An additional writing exercise used aggregate inputs.

| Question | Recalculation |
| --- | --- |
| Did the filter matter? | Profit fell from 16,893,702.26 to 14,778,947.38 when 93 rows were excluded. |
| Peak month by profit | December 2014 · 2,012,581.15 |
| Top three countries by profit | France 3,319,782.41 · Canada 3,207,361.86 · Germany 3,120,950.45 |
| Largest product and segment by sales | Paseo · Government · 14,882,230.70 |

**事先的预期需要修正。** [实验协议](product/05-evaluation.md)提到了法国和德国。对本次下载的样表按上述条件求和，加拿大排在德国之前。这里保留实际次序与原始下载摘要，方便排查版本和筛选口径。

## Reading and writing

We selected 13 lines from the [Node.js v24.15.0 release notes](https://nodejs.org/en/blog/release/v24.15.0) in [the project's changelog](https://github.com/nodejs/node/blob/main/doc/changelogs/CHANGELOG_V24.md). Codex CLI drafted two paragraphs in a single observed run of about 11 seconds. It distinguished the stability of `require(esm)` and the compile cache from SQLite's release candidate status and identified the `Duplex.toWeb` option rename. Opening the first citation returned to line 68 in the captured revision. The [record](../records/studio-3.json) contains the Git blob ID, line map, draft and source references. A later upstream revision can shift the lines.

The weekly store report, meeting and refund exercises are synthetic. In the store exercise, correcting the missing value increased the total from 121,000 to 140,800. Independent readers checked the English and Chinese workbooks and the recorded blank-to-19,800 correction. A separate real Codex run fixed a four-assertion refund exercise. None of these examples contributes to the public regression count.

## Code

**8 selected regressions. 15 failing checks in the originals. 530 passes, 0 failures and 20 skips on the direct Codex patches.** Each case contributes exactly one independent repair to these totals. The 24 replayed states also include the original revisions and additional candidate snapshots. We count neither the number of patches nor repeated replays as extra benchmarks.

## Recheck the patches

Use **Public tasks → Recheck**. The five JavaScript exercises need Git and Node.js plus a connection to obtain the public revisions. The CLI equivalent, from the source checkout with the local app closed, is

```sh
node bin/arcbolt.mjs replay camelcase
node bin/arcbolt.mjs replay pretty-ms --json
node bin/arcbolt.mjs replay commander
node bin/arcbolt.mjs replay indent-string
node bin/arcbolt.mjs replay decamelize
```

A replay executes public code. Review the upstream project and patches first. It uses the original revision and saved changes. It makes **no inference requests**. The original and incomplete versions are expected to fail. Check the actual counts, since missing dependencies can produce a failed process too. To try your own agent, use **Solve** instead.

## Direct Codex runs

These were eight hand-picked regressions, six from public GitHub fixes and two from [SWE-bench Verified](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified). Each row links to the **actual files** and upstream revision. Times include local execution and verification. They are single observations.

| Record | Behavior under test | Failed before | Passed after | Skipped | Time |
| --- | --- | ---: | ---: | ---: | ---: |
| [camelcase](../records/camelcase/) | [Preserve capitals after Chinese text](https://github.com/sindresorhus/camelcase/commit/c02f56b1557506103280d96496b1ff8f96803f8c) | 1 | 35 | 0 | 83 s |
| [pretty-ms](../records/pretty-ms/) | [Disambiguate short durations](https://github.com/sindresorhus/pretty-ms/commit/c501a70c1954ca23b0d5407b081e72e6da90ca6f) | 2 | 58 | 0 | 70 s |
| [Commander](../records/commander/) | [Keep help option groups](https://github.com/tj/commander.js/commit/46c6f6b12829496c1bab71ab11fe00f140d4b3ff) | 2 | 29 | 0 | 112 s |
| [humanize](../records/humanize/) | [Round fractions at whole numbers](https://github.com/python-humanize/humanize/commit/08cf2c3026cfd7c553e397e1d91ea069eb2a4978) | 5 | 232 | 0 | 80 s |
| [SymPy](../records/sympy/) | [sympy__sympy-23262](https://github.com/sympy/sympy/tree/fdc707f73a65a429935c01532cd3970d3355eab6) · preserve one-item tuples | 1 | 97 | 20 | 175 s |
| [Sphinx](../records/sphinx/) | [sphinx-doc__sphinx-8621](https://github.com/sphinx-doc/sphinx/tree/21698c14461d27933864d73e6fba568a154e83b3) · keyboard shortcuts | 2 | 35 | 0 | 210 s |
| [indent-string](../records/indent-string/) | [Keep CRLF intact on empty lines](https://github.com/sindresorhus/indent-string/commit/55fb1b1da3a8f5d2cabf5de01f75a3e8f983fcb3) | 1 | 15 | 0 | 45 s |
| [decamelize](../records/decamelize/) | [Preserve a single Unicode letter](https://github.com/sindresorhus/decamelize/commit/6cea6a823f1e636fa239ba6cef04bee6035ca739) | 1 | 29 | 0 | 59 s |
| **Total** | **Eight independent starts** | **15** | **530** | **20** | |

1. Reproduce a failure at each base commit. Check the reference fix against the same test file to validate the environment.
2. Start Codex CLI 0.180.0 in a separate local repository at the original commit. The agent receives a scoped task, instructions and the original files. We did not provide the reference implementation or the new upstream tests. Each recorded direct run passed on its first verification round.
3. Apply its patch to another copy. For GitHub cases use the upstream test file from the fixing commit. For SWE-bench cases apply only the dataset's test patch. Run the selected file. The [checker](../src/practice.mjs) pins Git commits, test blob IDs or patch digests and rejects changes outside the selected implementation path.
4. Save the patch, time, token counts when reported and the verification outcome. Reapply the published patches through Arcbolt's replay path. The Windows bundle exercised eight baselines, eight independent Codex patches and eight other snapshots. All matched the recorded outcomes, including intentionally failing cases.

Windows x64, Git 2.55, Node.js 24.15.0 and CPython 3.12.10 were used for development. The Windows bundle replay used Node.js 24.24.0. Codex used its local default model and credentials. The exact backend checkpoint was not recorded. The prompts asked it to stay local and avoid upstream solutions. We cannot rule out prior model exposure to public projects. These are targeted file-level checks. No official benchmark container, full project suite, repeated sampling, equal inference budgets or competitive ranking is implied.

A separate run started from the local browser on `indent-string`. The original passed 14 of 15 checks. Codex passed all 15 in one round (40.539 seconds). Applying and undoing the patch restored the original bytes and clean Git state. This repeat is excluded from the table.

## Live model handoff

The [v3 agent record](../records/agents-3.json) covers four selected JavaScript problems. One OpenAI-compatible gateway reported the model ID `gpt-6.2-sol`. We could not independently identify its underlying checkpoint. Its direct attempts passed each selected file. DeepSeek Flash also ran against the same projects. Two early attempts on tight limits ended without verified patches. Here is what happened on the follow-up attempts.

| Task | Flash rounds | Next step |
| --- | --- | --- |
| camelcase | 13 → 22 passes | Gateway finished with 35 |
| pretty-ms | 55 → 58 | Flash finished on the second round |
| indent-string | 14 → 14 | A gateway attempt was interrupted. Continuing produced 15 passes. |
| decamelize | File failed to load, then 18 passes | Gateway finished with 29 |

Times and available token reports vary by route. The budgets and number of attempts differed. These are observations about successive repairs. A retry with another service can incur additional costs and share project context with it.

## Same-copy handoff

This earlier exercise had a different budget and used Codex as the second agent.

We deliberately imposed a low budget on the first agent. DeepSeek Flash ran through Pi with reasoning off, editing only `index.js`, with a five-request limit and at most 2,500 output tokens per response. Both attempts stopped at the request cap. We checked their incomplete patches separately, then **manually** continued with Codex in the same copy.

| Issue | Original | At the limit | After Codex | Additional time |
| --- | ---: | ---: | ---: | ---: |
| [camelcase](../records/camelcase/result.json) | 34 / 35 | [32 / 35](../records/camelcase/before-handoff.patch) | [35 / 35](../records/camelcase/after-handoff.patch) | 103 s |
| [pretty-ms](../records/pretty-ms/result.json) | 56 / 58 | [56 / 58](../records/pretty-ms/before-handoff.patch) | [58 / 58](../records/pretty-ms/after-handoff.patch) | 83 s |

The first intermediate patch regressed two more checks. The second did not increase the number passing. Earlier exploratory camelcase attempts also stopped on time or generation limits without a verified solution. They are excluded from the two fixed-budget comparisons. This experiment demonstrates recovery with additional work. It cannot isolate the effect of the model, the harness or the budget.

**自动接力另做了故障模拟。** [A separate exercise](../records/pretty-ms/automatic-fallback.json) used a simulated HTTP 503 followed by the real Codex CLI on pretty-ms. The fallback ran without manual selection and all 58 checks passed. That exercise is separate from the two manual handoffs. The final harness also verifies newly written files after an early agent stop when checks are configured.

## Python environments

Create an isolated virtual environment per exercise outside the project and put its Python first on PATH **before** launching Arcbolt. The app does not install these packages for you. Use the packages below to reproduce the observed environments. Historical dependencies are for these exercises only.

| Run | Packages used |
| --- | --- |
| `node bin/arcbolt.mjs replay humanize` | `pytest==9.2.0` |
| `node bin/arcbolt.mjs replay sympy` | `pytest==7.4.4 mpmath==1.3.0 numpy==1.26.4 scipy==1.13.1` |
| `node bin/arcbolt.mjs replay sphinx` | `pytest==7.4.4 sphinxcontrib-applehelp==1.0.2 sphinxcontrib-devhelp==1.0.2 sphinxcontrib-jsmath==1.0.1 sphinxcontrib-htmlhelp==1.0.3 sphinxcontrib-serializinghtml==1.1.5 sphinxcontrib-qthelp==1.0.3 Jinja2==3.0.3 Pygments==2.15.1 docutils==0.16 snowballstemmer==2.2.0 Babel==2.12.1 alabaster==0.7.13 imagesize==2.0.2 requests==2.34.2 setuptools==69.5.1 packaging==23.2 html5lib==1.1` |

The humanize checker writes a local version stub because this checkout has no generated package metadata. The Python checks run via `python -B -m pytest`. Dataset row positions can move. A different instance, commit or test digest aborts the import.

## Controlled failures

The [simulation record](../records/simulations-3.json) separates sixteen workflow scenarios from other integration checks. Controlled services exercised Chat Completions, Responses, Messages, limit and server errors, malformed or incomplete drafts, bad source IDs, estimated spending limits, timeouts and manual stops. A four-role job reached two concurrent requests. With approval and restart, the six steps finished in six calls. A confirmation made before a destination edit was rejected before any model request. These checks use local fixtures. They cannot certify arbitrary providers or guarantee exactly-once execution after a network interruption.

## Integration coverage

| Path | What was exercised |
| --- | --- |
| Codex and DeepSeek | Live CLI and API calls as described above. A third-party compatible gateway was also used. |
| Pi | Pi SDK with real DeepSeek. Pi CLI 1.12.0 with a simulated streaming provider, including actual file reads and edits. |
| Magpie | Windows CLI 0.1.8074, local router and Pi tool execution with a simulated upstream. |
| ACP | Official SDK on both sides. Controlled test agent for permission, denial, stop, follow-up and checkpoint workflows. |
| Hugging Face | Live model catalog and selected GDPval and SWE-bench cases. No paid inference test. |
| CC Switch, Claude Code | Connection presets or command adapters. No end-to-end authenticated client run. |
| Office readers | openpyxl, python-docx, python-pptx, XML inspection, selected rendered previews. Desktop Office applications were not exercised. |
| Platforms | Windows and Chrome, including narrow browser viewports. Linux, macOS and physical mobile devices have not been tested. |

The [record folders](../records/) include upstream license texts. The patches retain code from those projects and were generated for evaluation. No personal logs, private project trees or model credentials are required for replay.
