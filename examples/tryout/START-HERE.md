# 把工作交给下一位读者

1. 先选 `zh` 或 `en`，再选一个领域。1 是销售，2 是例会，3 是访谈，4 是气温统计，5 是编程。练习材料均为虚构。可以先[打开 Arcbolt](https://hebertzhu.github.io/arcbolt/app/?lang=zh)，也可以用自己熟悉的工具。
2. 独自试用先打开 A 的 `1-first`。把 `TASK.txt` 的内容作为需求，另附同一目录下的材料。只拿到第一版后再打开 `2-update`。旧文件应另行保留。交给同事前，检查文件名、原话、明细与备注中有没有不想分享的内容。
3. 做对照时，先把 X 和 Y 分配给两个工具，记录版本、模型、限额和权限。把 G1、G2、G3、G4 四张纸条打乱抽取，四人一轮。G1 先 XA 后 YB，G2 先 XB 后 YA，G3 先 YA 后 XB，G4 先 YB 后 XA。每个组合都先做初版，再做更新。请主持人单独保管 `REVIEW.md`。
4. 在 `Arcbolt-scorecard.xlsx` 的个人副本里填黄色格。没带评分表时可按同样的项目自行记录。计时从第一次看到要求开始。只有第一版也算交过文件，更新未完成填否。完全没交文件时，填总秒数与协助次数，首版秒数和四项核验留空。交付质量和下次是否愿意用分开记录。无需写真实姓名，不用上传。

编程练习使用 Node.js 22.19 及以上版本。先看代码，再在独立目录运行。第一版故意有缺陷。希望使用 Git 工作台时，在这份独立目录中创建自己的练习仓库并提交起点，验收命令用 `node run.mjs`。第二版先保存第一版，在另一份副本里加入 `update.mjs`，分别执行两条命令。请勿把答案、评分表或另一轮材料放进代理的工作目录。

# Hand the work to another reader

1. Choose `en` or `zh`, then a task. All examples are fictional. Use [Arcbolt](https://hebertzhu.github.io/arcbolt/app/?lang=en) or a tool you know.
2. For a solo run, start with A and open only `1-first`. Use `TASK.txt` as the request and the other files as inputs. Deliver the first version before opening `2-update`. Keep both versions. Check names, quotations, details and notes before sharing.
3. To compare, assign tools X and Y. Record versions, models, limits and permissions. Shuffle four slips G1 through G4 and draw without replacement. Reshuffle after every four participants. Use G1 for XA then YB, G2 for XB then YA, G3 for YA then XB, G4 for YB then XA. Each pairing gets a first delivery and an update. Keep `REVIEW.md` for the reviewer.
4. Fill yellow cells in a copy of the optional scorecard, or record the same items by hand. Start timing when you see the request. If only a first version arrived, mark the file delivered and the update incomplete. If nothing arrived, record total seconds and assistance, leaving first-delivery time and all four checks empty. Track preference separately. No real names or upload needed.

The code task uses Node.js 22.19 or later. Review code before running in an isolated practice directory. The first implementation is deliberately wrong. For Git tools, create a separate practice repository from the first batch, commit the starting files and use `node run.mjs` as the check. For the update, retain the first solution and add `update.mjs` in a copy. Run both commands. Keep the key, scorecard and other rounds out of the agent’s working directory.
