# Arcbolt 3.0 · What we ran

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
