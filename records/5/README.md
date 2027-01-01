# Arcbolt 5 · 逐项记录和复算

[实测入口](../../docs/evidence.md) · [计算与验证协议](../../docs/product/5/07-verification.md) · [下载记录](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-evidence.zip)

在仓库或解压后的证据包根目录运行。只需要 Node.js 22.19 以上版本。脚本不下载文件，不执行项目补丁，也不联系模型。

```sh
node records/5/recount.mjs
```

**读结果**　`attempted` 包括真实尝试但失败的请求，`unattempted` 是还没试的题。`shared` 限定四种方式都有响应的同一批题。服务自报型号符合请求不能证明底层身份。对照时还要看各路用了多少请求。原始判分可能有误，复算只检查保存的记录和汇总之间是否一致。

| 文件 | 数据与可复核范围 |
| --- | --- |
| [table-selection](table-selection.json) · [table-answers](table-answers.json) | 预选的 96 个问题 ID 与执行尝试，按 ID 配对。最后一次回复的标识匹配即纳入同题对照，保留无法执行的输出。Flash 全组 58 → 65，新增 21，失去 14。第三方对 22 题没有发起请求。[口径](../../docs/product/5/17-table-results.md) |
| [cord](cord.json) | 每张收据五项。排除标注为多值的四个字段，按数值加位置评分。共同 92 张、456 个可评分字段。逐份提取后的结果为 Flash 427、第三方 432。[输入和失分](../../docs/product/5/16-cord-results.md) |
| [qasper](qasper.json) | 只统计 `rest`，开发集单列。944 道中 113 道不具备所需的正文证据。用标注段号与前三个候选求交集，831 题中三种方式分别命中 99、423、455 题。[原文定位](../../docs/product/5/13-retrieval.md) |
| [coding](coding.json) | 对照原版失败、实现变更、独立检查、采用和撤回记录。十次额外分配峰值取中位数。追加要求后的接手单列。[范围与方法](../../docs/product/5/21-coding-results.md) |
| [measures](measures.json) | 公开来源的摘要、原问题与统计结果。原数据需另按[数据来源和复算步骤](../../docs/product/5/10-statistics.md)获取。 |
| [首次操作 v4](first-use-v4.json) · [v5](first-use-v5.json) | 既定十条输入与界面摘录。[操作与边界](../../docs/product/5/22-first-use.md)中注明了需要确认和主动拦截的情况。没有参与者评分。 |

## Recount offline

Run the command above at the root of the repository or the extracted evidence archive using Node.js 22.19 or later. No model, package installation or network access is required. The command recounts table answers, receipt fields, retrieval hits and recorded code outcomes. It cannot reevaluate raw responses or repeat the original experiments.

For tables and receipts, compare the same IDs across all four paths using `shared`. Attempted counts retain failures. The third-party service left 22 table questions unattempted. Its reported identity could not be verified. The paper task measures passage retrieval only, on the non-development split with usable textual evidence. Initial coding runs and follow-up checks have different acceptance criteria. Raw data provenance and first-use observations are linked separately.
