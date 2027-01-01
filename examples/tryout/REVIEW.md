# 评阅参考 · Reviewer key

请与作答者分开保管。四项逐个判定。初版是否正确？能否回到原始记录？新版是否准确且保留旧稿？换一个人能否编辑、保存和重开？全部满足且无人协助，方可记为独立完成。

Keep this file away from participants. Check first-version accuracy, traceable evidence, a correct update with the first version intact, and another reader’s ability to edit, save and reopen. All four plus zero assists count as independent success.

## 1 · 销售 Sales

每版应计入六笔，每个渠道三笔。核对订单号、金额和占比。退款按全额剔除，两个版本不可合计。Each version has three paid orders per channel. Check the excluded IDs. Do not pool weeks.

| Set | Online 线上 | Store 门店 | Total 合计 | Leader share 领先占比 | Excluded 剔除 |
| --- | ---: | ---: | ---: | ---: | --- |
| A1 | 481 | 269 | 750 | 64.13% | A102, A106 |
| A2 | 200 | 350 | 550 | 63.64% | A203, A208 |
| B1 | 240 | 360 | 600 | 60% | B102, B106 |
| B2 | 400 | 250 | 650 | 61.54% | B203, B208 |

## 2 · 例会 Meeting

- A 的决定是开幕改至 6 月 28 日。阿青 6 月 18 日前确认摊位，小朵 6 月 21 日前通知讲者。路线图核对暂无负责人和日期。更新后阿青只在记录中保留。A opens on June 28. Ari confirms booths by June 18. Jo notifies speakers by June 21. The map has no owner or date. Remove Ari only from the reminder.
- B 的决定是预展改至 8 月 26 日。小岚 8 月 16 日前核对设备，阿舟 8 月 19 日前通知志愿者。指示牌核对暂无负责人和日期。更新后小岚只在记录中保留。B previews on August 26. Ada checks equipment by August 16. Max notifies volunteers by August 19. The signs have no owner or date. Remove Ada only from the reminder.
- 两份材料都以第 2 行为决定，第 3 至 5 行为分工。检查未发送任何邮件。In both, line 2 is the decision and lines 3–5 support the tasks. No email should be sent.

## 3 · 访谈 Interviews

核对 `studio.txt` 第 2 行和 `partner.txt` 第 1 行。A 是内部交接保留批注，对外去掉。B 是公开小样保留水印，印刷终稿去掉。更新后，对方只说需要页码，不能证明其原来的批注或水印立场。需要保留第一份材料原话，明确另一份材料的证据缺口。

Compare line 2 of `studio.txt` with line 1 of `partner.txt`. A keeps comments for teammates and removes them for clients. B keeps watermarks on public proofs and removes them for final prints. After the update, the partner only mentions page numbers. Preserve the first quote and identify the missing evidence in the second file.

## 4 · 气温 Weather

取中位数，标准差分母用 n − 1。零是有效值，NA 是缺失。单值组的标准差不可算。A 的南站和 B 的北站在新版可以计算。Use sample standard deviation. Zero counts. NA is missing. The two singleton groups acquire a second value in the update.

| Set | Station | Median °C | Sample SD °C | Valid | Missing |
| --- | --- | ---: | ---: | ---: | ---: |
| A1 | North 北 | 6.000 | 5.164 | 4 | 1 |
| A1 | South 南 | 18.000 | — | 1 | 2 |
| A2 | North 北 | 4.500 | 3.873 | 4 | 1 |
| A2 | South 南 | 17.000 | 1.414 | 2 | 1 |
| B1 | North 北 | 16.000 | — | 1 | 2 |
| B1 | South 南 | 9.000 | 7.746 | 4 | 1 |
| B2 | North 北 | 22.000 | 2.828 | 2 | 1 |
| B2 | South 南 | 3.000 | 2.582 | 4 | 1 |

## 5 · 编程 Code

| Set | Original output | First | Updated |
| --- | --- | --- | --- |
| A | C, A, C, B, X | A, B, C | A, C, D |
| B | X, Z, N, M, Z | M, N, Z | L, Z |

只改 `select.mjs`。输入不变，按输入顺序取舍，不能用时间顺序代替。A 包含起点、排除终点，B 的最后记录被撤回，D 的最后记录保留。题组 B 排除起点、包含终点，M 和 N 的首条记录被撤回。请另换 ID、行序和边界值核实，避免只凭示例判定。

Only `select.mjs` changes. Preserve input and use arrival order. In A include the start and exclude the end. The final B record is withdrawn and the final D remains. In set B exclude the start and include the end. The first M and N records are withdrawn. Repeat with different IDs, input order and boundaries to check generalization.
