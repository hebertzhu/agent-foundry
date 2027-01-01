# Recount the Arcbolt 4 results · 复算记录

[What we tested](../../docs/evidence.md) · [中文结论](../../docs/product/4/15-results.md) · [原始设计与实际偏差](../../docs/product/4/README.md)

Use Python 3.10+ from the repository root. Standard library only. No credentials, model calls, code from the datasets or Git checkout of other projects. The scripts read saved observations. They cannot recreate the original sampling by the models or verify a gateway’s backend identity.

仅检查本地数据可先运行第一条。要核对阅读和财报两组，分别从原作者下载 [SQuAD 2.0 dev](https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json) 和 [TAT-QA dev](https://raw.githubusercontent.com/NExTplusplus/TAT-QA/870accc41953dcde885aabeb963d94aabdc0fbc3/dataset_raw/tatqa_dataset_dev.json)，把命令中的路径改成实际路径。脚本先比对文件摘要，再计算得分。不要用训练集或修改过换行的副本。

```sh
python records/4/recount.py
python records/4/reproduction.py
python records/4/sphinx.py
python records/4/xarray.py
python records/4/xarray-early.py
python records/4/recount.py path/to/dev-v2.0.json
python records/4/arithmetic.py path/to/tatqa_dataset_dev.json
python records/4/dual.py path/to/tatqa_dataset_dev.json
python records/4/comparisons.py path/to/tatqa_dataset_dev.json path/to/dev-v2.0.json
```

| Input | What you can check | Boundary |
|---|---|---|
| [Orders](orders.json) · [summary](orders-summary.json) | Recompute the quantities, reserve, line totals, delta, exact format and first vs final score | A local template already solves the fixed task. [Scope](../../docs/product/4/14-order-protocol.md) |
| [Extraction](fields.json) · [rules](../../docs/product/4/17-field-protocol.md) | Matched values, locations, blanks and retries across revisions | Small authored cases. Some batches were reused while changing the prompts |
| Reading [first](reading.json) · [fresh](reading-new.json) | Reconstruct the [first](reading-set.json) and [second](reading-new-set.json) selection by ID. Score source positions or saved answers against all reference spans | 120 and 160 questions. Separate topics. [Normalization and protocol](../../docs/product/4/18-reading.md) |
| Tables [first](numbers.json) · [fresh](numbers-fresh.json) | Redraw both [120](numbers-set.json) and [96](numbers-fresh-set.json) disjoint samples, locate operands by UTF-16 offsets, rerun 780 formulas with Decimal, compare values, units and disagreements | Custom score. Use the original [dataset](https://github.com/NExTplusplus/TAT-QA/tree/870accc41953dcde885aabeb963d94aabdc0fbc3/dataset_raw) with its own terms |
| [Two formulas](numbers-dual.json) · [61 other tables](numbers-dual-set.json) | Check the remaining selection, both formulas, agreement, 505 nonempty computations and paired differences on the same questions | [Protocol and exceptions](../../docs/product/4/23-two-formulas.md). Each route used a different number of calls |
| [Interactive comparison](https://hebertzhu.github.io/arcbolt/#compare) · [data](comparisons.json) | [Regenerate](comparisons.py) correct answer positions, median time and total calls for all four sets. Positions count from zero in manifest order. Each reading passage contains four consecutive questions | Reading times are per passage. The independent estimate in the 96-table run shares the full workflow budget. Missing routes cannot be selected |
| [Repairs](repairs.json) · [imports](worktrees.json) | Match bases and final check digests, count reported checks, verify the manual continuation and recorded import outcomes | The scripts read the saved checks. Running a fresh repair requires separate tools and a trusted repository |
| [Repair feedback](reproduction.json) | [Recount](reproduction.py) 40 runs, their order, baseline failures, first and final checks, verified patch IDs, reported usage and retry effort | [Five previously used projects](../../docs/product/4/25-reproduce.md). The second batch followed a change prompted by the first. No equal-budget comparison |
| [Sphinx](sphinx.json) · [fixed manifest](sphinx-set.json) | [Audit](sphinx.py) 35 runs on seven new issues and a [separate 21-run recheck](sphinx-recheck.json), saved bases, verification digests, earliest and final passes, stop reasons and usage | [One upstream repository](../../docs/product/4/26-sphinx.md). Each acceptance check runs the affected test file. No leaderboard submission |
| [xarray](xarray.json) · [manifest](xarray-set.json) | [Audit](xarray.py) all 66 runs, including a reasoning-off comparison with and without reproduction. Optionally [reconstruct the 11 problem statements](../../docs/product/4/27-xarray.md#复算与题面) from the original rows. | [Two accepted patches left temporary scripts](../../docs/product/4/27-xarray.md). Unknown usage on one Codex run. Original and reference checks are separate from the model runs. |
| [Early verification](xarray-early.json) | [Recount](xarray-early.py) the 22 later runs and distinguish a probe from a final check and an interrupted turn. | [Development recheck](../../docs/product/4/28-early-check.md). Both groups limited edits to existing files. Only two of eleven enabled runs triggered a probe. Neither ended early. |
| [Five apps](examples.json) · [Unreal](driftglass.json) | Compare the shipped module hashes with the record, distinguish attempts, transfers, manual diagnosis and engine outcomes | Uses Git’s LF checkout. These are module checks and scripted playthroughs |

[Real files](files.json), [retail planning](retail.json), [45 short jobs](short-tasks.json), [tool chains](code.json) and [replays](replay.json) are supplementary observations. See [files](../../docs/product/4/13-deliverables.md), [allocation](../../examples/retail/README.md) and [peer trials](../../docs/product/4/11-peer-results.md) for their methods. Do not count replayed patches as new generations.

## How to read the rows · 怎么读

- `row`, `attempt` and `response` in compact files describe each array. An attempt may be a single API request or a complete CLI invocation with its own inner loop. Costs and caches differ. A missing token count is unknown.
- A first pass, a final time-limited answer and a manual repair count separately. Unrun tasks after a stopping condition are listed in the protocol. A failed or blank numerical answer earns no point. An explicit blank can be correct for an unanswerable reading question.
- 关推理和高推理分别记录。Flash、V4 Pro 属于直接连接，Sol、Astra 为第三方兼容网关请求的型号。本机 Codex 使用当时的 CLI 配置。网关结果不能用作 OpenAI 官方模型成绩。公开数据可能出现在训练语料里。
- 同一项任务中取数正确、算式可重算和答对问题是三件事。逐题计分保留单位扣分、两路一致仍答错、复核后反而改错和应用需要人工诊断的记录。原附件、服务凭据、完整会话和用户路径均不在本目录。

SQuAD 2.0 by Rajpurkar, Jia, Liang and contributors is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [dataset site](https://rajpurkar.github.io/SQuAD-explorer/) for the original text. For TAT-QA see [Zhu et al., ACL 2021](https://aclanthology.org/2021.acl-long.254/). These samples and scores are independent of the official leaderboards.
