# What we ran

[English overview](../README.md) · [中文概览](../README.zh-CN.md) · [运行方法](guide.zh-CN.md#复验开源问题) · [Machine-readable results](../records/summary.json)

**六道公开选题，六次 Codex 独立运行。** 原版在所选文件里合计有 13 项失败。应用补丁后 486 项通过、20 项跳过。另两次手动接力用了相同的题目，不重复计数。点击下表中的记录可以看到每份补丁、固定版本、任务说明和运行结果。

## Recheck the patches

Use **Public tasks → Recheck**. The first three exercises need only Git, Node and a connection to GitHub for the initial download. The CLI equivalent, from the source checkout with the local app closed, is

```sh
node bin/arcbolt.mjs replay camelcase
node bin/arcbolt.mjs replay pretty-ms --json
node bin/arcbolt.mjs replay commander
```

A replay executes public code. Review the upstream project and patches first. It uses the original revision and saved changes. It makes **no inference requests**. The original and incomplete versions are expected to fail. Check the actual counts, since missing dependencies can produce a failed process too. To try your own agent, use **Solve** instead.

## Direct Codex runs

These were six hand-picked regressions, four from public GitHub fixes and two from [SWE-bench Verified](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified). Each row links to the **actual files** and upstream revision. Times include local execution and verification. They are single observations.

| Record | Behavior under test | Failed before | Passed after | Skipped | Time |
| --- | --- | ---: | ---: | ---: | ---: |
| [camelcase](../records/camelcase/) | [Preserve capitals after Chinese text](https://github.com/sindresorhus/camelcase/commit/c02f56b1557506103280d96496b1ff8f96803f8c) | 1 | 35 | 0 | 83 s |
| [pretty-ms](../records/pretty-ms/) | [Disambiguate short durations](https://github.com/sindresorhus/pretty-ms/commit/c501a70c1954ca23b0d5407b081e72e6da90ca6f) | 2 | 58 | 0 | 70 s |
| [Commander](../records/commander/) | [Keep help option groups](https://github.com/tj/commander.js/commit/46c6f6b12829496c1bab71ab11fe00f140d4b3ff) | 2 | 29 | 0 | 112 s |
| [humanize](../records/humanize/) | [Round fractions at whole numbers](https://github.com/python-humanize/humanize/commit/08cf2c3026cfd7c553e397e1d91ea069eb2a4978) | 5 | 232 | 0 | 80 s |
| [SymPy](../records/sympy/) | [sympy__sympy-23262](https://github.com/sympy/sympy/tree/fdc707f73a65a429935c01532cd3970d3355eab6) · preserve one-item tuples | 1 | 97 | 20 | 175 s |
| [Sphinx](../records/sphinx/) | [sphinx-doc__sphinx-8621](https://github.com/sphinx-doc/sphinx/tree/21698c14461d27933864d73e6fba568a154e83b3) · keyboard shortcuts | 2 | 35 | 0 | 210 s |
| **Total** | **Six independent starts** | **13** | **486** | **20** | |

1. Reproduce a failure at each base commit. Check the reference fix against the same test file to validate the environment.
2. Start Codex CLI 0.180.0 in a separate local repository at the original commit. The agent receives a scoped task, instructions and the original files. We did not provide the reference implementation or the new upstream tests. Each recorded direct run passed on its first verification round.
3. Apply its patch to another copy. For GitHub cases use the upstream test file from the fixing commit. For SWE-bench cases apply only the dataset's test patch. Run the selected file. The [checker](../src/practice.mjs) pins Git commits, test blob IDs or patch digests and rejects changes outside the selected implementation path.
4. Save the patch, time, token counts when reported and the verification outcome. Reapply the published patches through Arcbolt's replay path. The six baselines, six direct patches and four handoff snapshots were all exercised separately.

Windows x64, Git 2.55, Node.js 24.15.0 and CPython 3.12.10 were used. Codex used its local default model and credentials. The exact backend checkpoint was not recorded. The prompts asked it to stay local and avoid upstream solutions. We cannot rule out prior model exposure to public projects. These are targeted file-level checks. No official benchmark container, full project suite, repeated sampling, equal inference budgets or competitive ranking is implied.

## Same-copy handoff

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

## Integration coverage

| Path | What was exercised |
| --- | --- |
| Codex and DeepSeek | Real CLI sessions and real API responses as described above. |
| Pi | Pi SDK with real DeepSeek. Pi CLI 1.12.0 with a simulated streaming provider, including actual file reads and edits. |
| Magpie | Windows CLI 0.1.8074, local router and Pi tool execution with a simulated upstream. |
| ACP | Official SDK on both sides. Controlled test agent for permission, denial, stop, follow-up and checkpoint workflows. |
| Hugging Face | Live public model catalog and two dataset problems. No paid inference test. |
| CC Switch, Claude Code | Connection presets or command adapters. No end-to-end authenticated client run. |
| Platforms | Windows and Chrome, including narrow browser viewports. Linux, macOS and physical mobile devices have not been tested. |

The [record folders](../records/) include upstream license texts. The patches retain code from those projects and were generated for evaluation. No personal logs, private project trees or model credentials are required for replay.
