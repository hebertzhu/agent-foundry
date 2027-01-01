import { t, zh } from './common.mjs'
import { draft, compareReport } from './report.mjs'
import { parseCSV, makeText } from './inputs.mjs'
import observations from './penguins.mjs'
import { workExample } from './work-examples.mjs'

export function samples() {
  return [
    {
      key: 'channels',
      name: t('Check a refund', '核对退款，算本周实收'),
      type: t('Five orders · Channel share', '5 笔订单 · 渠道占比'),
    },
    {
      key: 'minutes',
      name: t('Draft a follow-up email', '整理分工，写跟进邮件'),
      type: t('Meeting notes · Email', '试点纪要 · 邮件'),
    },
    {
      key: 'voices',
      name: t('Keep both sources', '从访谈中保留原话'),
      type: t('Interviews · Evidence', '访谈 · 两份原文'),
    },
    {
      key: 'revenue',
      name: t('Compare store sales', '做一份门店周报'),
      type: t('CSV  ·  Weekly report', 'CSV  ·  销售分析'),
      out: t('Which region leads?', '哪个区域卖得最好？'),
    },
    {
      key: 'launch',
      name: t('Turn notes into tasks', '把会议纪要变成待办'),
      type: t('Notes  ·  Action list', '纪要  ·  行动清单'),
      out: t('Who owns what, by when?', '谁负责？什么时候交？'),
    },
    {
      key: 'nature',
      name: t('Explore field observations', '分析企鹅观测数据'),
      type: t('Research  ·  344 observations', '研究  ·  344 条真实观测'),
      out: t('How do species compare?', '哪一类企鹅更重？'),
    },
    {
      key: 'interview',
      name: t('Compare two interviews', '对照两份用户访谈'),
      type: t('Interviews  ·  Brief', '访谈  ·  资料简报'),
      out: t('Find evidence for a product decision.', '用原话支持产品决策。'),
    },
    {
      key: 'budget',
      name: t('Update a project budget', '更新门店预算'),
      type: t('Two lists · Excel & email', '两份名单 · 预算与邮件'),
      out: t('How much more should we set aside?', '名单变了，预算要多留多少？'),
    },
    {
      key: 'agreement',
      name: t('Review a revised proposal', '核对两版方案'),
      type: t('Documents · Review', '文档 · 变化与待办'),
      out: t('What commitments changed?', '哪些承诺有变化？'),
    },
  ]
}
export function example(key, station = '', unitPrice = '', change = true, values = '') {
  const starter = workExample(key, change, values)
  if (starter?.report) return starter.report
  if (key === 'budget') {
    const price = /^(?:[3-5][0-9]|60)$/.test(unitPrice) ? Number(unitPrice) : 45
    const names = t(
      'Pier,Orchard,West Gate,East Market,River,Central,Union,Lake,Harbor,Station,Park,Meadow',
      '码头店,果园店,西门店,东市店,滨江店,中心店,广场店,湖畔店,海港店,车站店,公园店,草地店',
    ).split(',')
    const make = (current) => {
      const head = t('Store ID,Store,Delivery', '店号,门店,送达日期')
      const ids = current ? [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6, 7, 8, 9]
      const data = ids.map((i) =>
        [
          current ? String(i).padStart(4, '0') : String(i),
          names[i - 1],
          i === 4 && current ? '03-18' : '03-16',
        ].join(','),
      )
      return parseCSV(
        current ? t('Confirmed.csv', '确认名单.csv') : t('Initial.csv', '原始名单.csv'),
        [head, ...data].join('\n'),
      )
    }
    const a = make(false),
      b = make(true)
    const note = makeText(
      t('Procurement.txt', '采购通知.txt'),
      t(
        `Each location gets 10 sets. Order 5% extra and round to the nearest set. The previous price was $40 per set. The new quote is $${price}. Store IDs are the same with or without zeros on the left.`,
        `每家门店配 10 套，额外预留 5%，按套四舍五入。原单价 40 元，最新报价 ${price} 元。店号左侧补零不影响识别。`,
      ),
    )
    return compareReport(
      [a, b, note],
      {
        before: a.id,
        after: b.id,
        keys: [[0, 0]],
        values: [
          [1, 1],
          [2, 2],
        ],
        digits: true,
        fold: false,
      },
      t(
        'Fictional example · Check the changed stores, then update the budget and draft an email.',
        '虚构练习 · 核对门店变化，更新预算，起草一封通知。',
      ),
      t('Spring displays', '春季门店陈列预算'),
      { old: 40, now: price, reserve: 5, quantity: 10, currency: t('USD', 'CNY'), round: 'round' },
    )
  }
  if (key === 'agreement') {
    const a = makeText(
      t('Draft.txt', '草案.txt'),
      t(
        'Exhibition plan\nInstall by 12 April.\nFree admission for students.\nTours run every hour.',
        '展览方案\n4月12日完成布展。\n学生免票。\n每小时安排一次讲解。',
      ),
    )
    const b = makeText(
      t('Revised.txt', '修订案.txt'),
      t(
        'Exhibition plan\nInstall by 14 April.\nFree admission for students.\nTours run every 30 minutes.\nArrange a sign language interpreter for opening day.',
        '展览方案\n4月14日完成布展。\n学生免票。\n每半小时安排一次讲解。\n开幕当天安排手语翻译。',
      ),
    )
    return compareReport(
      [a, b],
      { before: a.id, after: b.id },
      t(
        'Fictional example · Check delivery dates and assign follow-up.',
        '虚构练习 · 核对布展日期，把变更内容转成待办。',
      ),
      t('Exhibition plan', '展览方案修订'),
    )
  }
  if (key === 'revenue') {
    const s = parseCSV(
      t('Weekly stores.csv', '门店周报.csv'),
      t(
        'Region,Store,Revenue,Orders,Date\nEast,River,18600,124,2026-06-01\nSouth,Park,12200,87,2026-06-01\nNorth,Old Town,8400,60,2026-06-02\nWest,Hill,6700,54,2026-06-02\nEast,Harbor,15700,112,2026-06-03\nSouth,Palm,9100,64,2026-06-03\nWest,Valley,4400,27,2026-06-04\nNorth,Lake,11500,88,2026-06-04\nEast,Market,10500,76,2026-06-05\nNorth,Central,6900,43,2026-06-05\nSouth,Garden,11500,78,2026-06-06\nWest,Plaza,5500,36,2026-06-06\nNorth,Station,,42,2026-06-07',
        '区域,门店,销售额,订单数,日期\n华东,滨江店,18600,124,2026-06-01\n华南,公园店,12200,87,2026-06-01\n华北,老城店,8400,60,2026-06-02\n西南,山城店,6700,54,2026-06-02\n华东,海港店,15700,112,2026-06-03\n华南,棕榈店,9100,64,2026-06-03\n西南,溪谷店,4400,27,2026-06-04\n华北,湖畔店,11500,88,2026-06-04\n华东,市集店,10500,76,2026-06-05\n华北,中心店,6900,43,2026-06-05\n华南,花园店,11500,78,2026-06-06\n西南,广场店,5500,36,2026-06-06\n华北,车站店,,42,2026-06-07',
      ),
    )
    s.warnings = [t('Fictional stores for practice.', '练习用虚构门店数据。')]
    const report = draft(
      [s],
      t('Sum revenue by region. Flag incomplete records.', '按区域汇总销售额，找出缺报的门店。'),
      'table',
      t('Weekly sales review', '门店销售周报'),
    )
    if (typeof station === 'string' && /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(station)) {
      report.edits.push({
        source: s.id,
        line: s.rows.at(-1).line,
        col: 2,
        value: station,
        note: t('Late sales entry from the interactive example', '交互示例中的门店补报'),
      })
    }
    return report
  }
  if (key === 'nature') {
    const s = parseCSV('penguins.csv', observations)
    s.warnings = [
      t(
        'Palmer Station LTER · Gorman et al. · palmerpenguins (CC0). Body mass in grams.',
        'Palmer Station LTER · Gorman 等 · palmerpenguins（CC0）。体重单位为克。',
      ),
    ]
    const d = draft(
      [s],
      t(
        'Compare mean body mass in grams by species. Exclude missing weights.',
        '按物种比较平均体重，体重单位为克，排除缺失的测量值。',
      ),
      'table',
      t('Palmer penguins · body mass', '帕尔默群岛企鹅 · 平均体重'),
    )
    Object.assign(d.views[0], { key: 0, metric: 5, op: 'avg', period: 'raw' })
    return d
  }
  if (key === 'launch') {
    const s = makeText(
      t('Launch notes.md', '发布会纪要.md'),
      t(
        'Product launch · meeting notes\nDecision: Open the preview to returning customers first.\nAction: @Mina finish the bilingual invitation by 2027-01-04.\nAction: @Sam confirm the venue by 2027-01-05.\n- [x] @Noah confirm the demo laptop.\nAction: prepare a fallback recording by 2027-01-08.\nRisk: The venue has not confirmed the network connection.',
        '新品发布会 · 项目例会\n决定：先邀请老用户参加小范围体验。\n待办：@林夕 在 1月4日 前交付中英文邀请函。\n待办：@周舟 在 1月5日 前确认场地。\n- [x] @陈曦 确认演示电脑。\n待办：在 1月8日 前准备一份备用录屏。\n风险：场地还没有确认网络条件。',
      ),
    )
    s.warnings = [t('Fictional meeting for practice.', '练习用虚构会议。')]
    return draft(
      [s],
      t(
        'Prepare an action list and identify missing owners or dates.',
        '整理行动清单，标出缺少负责人或截止日期的事项。',
      ),
      'actions',
      t('Launch checklist', '新品发布 · 行动清单'),
    )
  }
  const sources = zh
    ? [
        [
          '门店访谈.txt',
          '门店负责人访谈\n每天闭店后要花二十分钟对账。\n现在的表格没告诉我漏填了哪笔订单。\n最想要的是直接定位差异。',
        ],
        [
          '运营访谈.txt',
          '运营负责人访谈\n周报的汇总已经够用了，但月末才发现费用没有分摊。\n希望每项差异都能看到负责人和原始单据。',
        ],
      ]
    : [
        [
          'Store interview.txt',
          'Store lead\nClosing out the books takes twenty minutes each day.\nThe spreadsheet does not show which order is missing.\nI want to jump to the discrepancy.',
        ],
        [
          'Operations interview.txt',
          'Operations lead\nThe weekly totals work, but I only notice unallocated costs at month end.\nI want to see an owner and the source receipt for each discrepancy.',
        ],
      ]
  return draft(
    sources.map(([name, body]) =>
      makeText(name, body, 'line', [t('Fictional interview for practice.', '练习用虚构访谈。')]),
    ),
    t(
      'Compare the two accounts. Cite the original observations.',
      '找出双方共同遇到的问题，保留原话作为依据。',
    ),
    'brief',
    t('Field interviews', '用户访谈摘要'),
  )
}
