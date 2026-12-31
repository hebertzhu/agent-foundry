// The poster QR, editable captions and live links share the same destinations.
const site = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
export function stories(zh) {
  const t = (en, cn) => (zh ? cn : en)
  const home = site + t('', 'zh/')
  const sales = home + '#try'
  const code = site + 'zh/watch/code/'
  const nature = site + 'app/?lang=' + t('en', 'zh') + '&example=nature'
  const evidence = repo + '/blob/main/docs/evidence.md'
  return [
    {
      id: 'sales',
      label: t('Sales', '门店周报'),
      title: t('Can one store change the winner?', '一家门店漏报，谁排第一？'),
      poster: t(["One store hasn't reported.", 'Who’s in the lead?'], ['一家门店漏报了，', '第一名会变吗？']),
      scan: t('Scan to try the report', '扫码试做这份周报'),
      hint: t('Enter a sale. Check the ranking.', '补上一笔销售额，看看排名怎么变。'),
      target: sales,
      open: t('Try the report', '试做周报'),
      watch: home + 'watch/',
      video: t('en', 'cn'),
      runtime: t('28 s · Vertical · English', '28 秒 · 竖屏 · 中文'),
      credit: t(
        'Fictional stores. The report runs in your browser.',
        '虚构门店练习。计算和导出都在浏览器里完成。',
      ),
      short: t(
        'One store left a sale blank. Add 18,000 and two regions tie. Enter 19,800 instead and the lead changes. Try it in Arcbolt and inspect the source row. No login needed.',
        '做周报时，有家店没报销售额。填 18,000，两地打平。改成 19,800，第一名就换了。用 Arcbolt 打开这份虚构周报，点图就能查到漏报的那一行。不用注册。',
      ),
      long: t(
        'East leads with 44,800. Before you send the weekly report, check the blank in North.\n\nEnter 18,000 and the regions tie. Change it to 19,800 and North leads with 46,600. Click through to the original row and export the result as an editable Excel workbook.\n\nThe stores are fictional. The calculations run in your browser with no account or API key.',
        '华东以 44,800 元暂居第一。这份周报发出去之前，先看看华北的车站店，那一格还是空的。\n\n填 18,000 元，两地打平。改成 19,800 元，华北就以 46,600 元反超。点开图表能查到第 14 行，还能导出一份能继续编辑的 Excel。\n\n这是 Arcbolt 的虚构门店练习，浏览器里就能试，无需注册或填写密钥。',
      ),
    },
    {
      id: 'code',
      label: t('Code', '修复代码'),
      title: t('Did the patch fix the newline?', '一个换行问题，修好了吗？'),
      poster: t(['Can this AI patch', 'pass the same tests?'], ['AI 改完代码，', '能通过原来的测试吗？']),
      scan: t('Scan to watch the fix', '扫码看实测过程'),
      hint: t('Check the diff. Undo the change.', '看差异、跑测试，再撤回这次改动。'),
      target: code,
      open: t('Watch the repair', '观看实测'),
      video: 'code-cn',
      runtime: t('24 s · Landscape · Chinese', '24 秒 · 横屏 · 中文'),
      more: evidence + '#code',
      credit: t(
        'Actual Codex run on Windows. Edited footage with Chinese captions.',
        'Windows 上的 Codex 实测。短片经过剪辑，原始任务与测试均可复查。',
      ),
      short: t(
        'A newline bug in indent-string left one of 15 tests failing on Windows. In Arcbolt, Codex fixed it. All 15 passed. Check the diff and the undo in this 24-second clip with Chinese captions.',
        'Windows 换行符被拆开，indent-string 的 15 项测试里有 1 项失败。用 Arcbolt 让 Codex 修复后，同一套测试 15 项全过。24 秒看差异、验收和撤回。',
      ),
      long: t(
        'A tiny Windows newline bug, a real open-source project and a test that failed before the fix.\n\nIn Arcbolt, Codex worked on a separate Git copy of indent-string. The same upstream tests went from 14 of 15 passing to 15 of 15. We reviewed the diff, applied the patch and undid it.\n\nWatch the edited 24-second run with Chinese captions. The results cover this task only.',
        '给空行加缩进时，Windows 的换行符被拆开了。indent-string 原版跑 15 项上游测试，有 1 项没过。\n\n用 Arcbolt 让 Codex 在独立副本里处理。再跑同一套测试，15 项全过。接着看差异、采用补丁，再撤回，检查文件是否恢复。\n\n这是一次具体的开源任务实测，原过程剪成了 24 秒。',
      ),
    },
    {
      id: 'nature',
      label: t('Field data', '企鹅观测'),
      title: t('344 observations. Why only 342 weights?', '344 条观测，为何只算了 342 条？'),
      poster: t(
        ['344 penguin records.', 'Why only 342 weights?'],
        ['344 条企鹅观测，', '为何只算了 342 条？'],
      ),
      scan: t('Scan to check the data', '扫码核对原始记录'),
      hint: t('Inspect the two missing weights.', '点开物种分组，看看缺失值去哪了。'),
      target: nature,
      open: t('Explore the data', '打开观测表'),
      more: evidence + '#penguins',
      credit: t(
        'Palmer Station LTER via palmerpenguins · CC0. Sample averages only.',
        '数据来自 Palmer Station LTER 与 palmerpenguins，CC0。图中为样本均值。',
      ),
      short: t(
        '344 penguin observations, 342 body masses. Two missing weights change the denominator. Open the Palmer Penguins example in Arcbolt to check the species averages and inspect the rows.',
        '344 条企鹅观测，只有 342 条记录了体重。两处缺失会影响分母。打开 Arcbolt 的 Palmer Penguins 示例，按物种查均值，再点回原始行。',
      ),
      long: t(
        'What happens to an average when two weights are missing?\n\nThe public Palmer Penguins dataset contains 344 observations and 342 recorded body masses. Compare sample means by species in Arcbolt. Gentoo averaged 5,076.02 g across 123 valid measurements.\n\nOpen the report, inspect the contributing rows and check the denominator. Data from Palmer Station LTER via palmerpenguins, CC0.',
        '同一份企鹅观测表，为什么一共 344 行，算平均体重时却只用了 342 行？\n\n有两条记录缺少体重。把它们当成零会拉低均值。以 Gentoo 为例，124 条观测里只有 123 个有效体重，样本均值为 5,076.02 克。\n\n在 Arcbolt 里点开物种分组，就能核对原始行。数据来自 Palmer Station LTER 与 palmerpenguins，采用 CC0。',
      ),
    },
  ]
}
