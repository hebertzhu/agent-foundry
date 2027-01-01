// Fictional input sets. Scoring references are kept separately from the tasks.
export const folders = ['1-sales', '2-meeting', '3-interviews', '4-weather', '5-code']
const sales = [
  [
    [120, -320, 234, 92, 62, -440, 57, 185],
    [99, 110, -910, 56, 50, 190, 45, -270],
  ],
  [
    [140, -520, 105, 146, 64, -117, 74, 71],
    [95, 130, -960, 250, 34, 86, 55, -330],
  ],
]
const temperatures = [
  [
    [
      [0, 4, 8, 'NA', 12],
      ['NA', 18, 'NA'],
    ],
    [
      [0, 3, 6, 'NA', 9],
      ['NA', 16, 18],
    ],
  ],
  [
    [
      ['NA', 16, 'NA'],
      [0, 6, 'NA', 12, 18],
    ],
    [
      ['NA', 20, 24],
      [0, 2, 'NA', 4, 6],
    ],
  ],
]
const text = (rows) => rows.join('\n')
const csv = (rows) => text(rows.map((row) => row.join(',')))
const languages = (zh) => (cn, en) => (zh ? cn : en)

function ledger(t, i, step) {
  const order = step ? [2, 0, 3, 1] : [0, 1, 2, 3]
  const fields = t(['订单号', '渠道', '状态', '实收'], ['Order ID', 'Channel', 'Status', 'Revenue'])
  const table = sales[i][step].map((v, j) => [
    (i ? 'B' : 'A') + (step + 1) + String(j + 1).padStart(2, '0'),
    (step ? 'WSSWSSWW' : 'SWWSWSSW')[j] === 'W' ? t('线上', 'Online') : t('门店', 'Store'),
    v < 0 ? (step ? t('已退款', 'Returned') : t('退款', 'Refunded')) : t('已支付', 'Paid'),
    Math.abs(v),
  ])
  return {
    ['orders-' + (step + 1) + '.csv']: csv([fields, ...table].map((row) => order.map((k) => row[k]))),
    'TASK.txt': step
      ? t(
          '下一周的订单文件到了。复用上次的统计规则，确认状态名称的变化。交付新周报，保留旧周报。列出剔除的编号并说明哪个渠道领先。不要把两周混算。',
          'Next week’s file just arrived. Reuse your rules and check the new status labels. Deliver the updated report without replacing last week’s. List excluded IDs and the leading channel. Keep weeks separate.',
        )
      : t(
          '排除退款订单，按渠道统计实收和订单数，最高的渠道占多少？\n\n只用这周的文件。实收列是每笔原始金额，退款为全额退回。交一份可编辑的周报，附上排除的订单号。金额单位为元。',
          'Exclude refunded orders. Show revenue, order count and share of revenue by channel.\n\nUse this week’s file only. Revenue is the original amount in USD. Refunds were in full. Return an editable report and the excluded order IDs.',
        ),
  }
}

function meeting(t, i, step) {
  const notes =
    i === 0
      ? t(
          [
            '读书节协调会',
            '决定：开幕改到 6 月 28 日。',
            '阿青负责在 6 月 18 日前确认摊位。',
            '小朵负责通知讲者，截止 6 月 21 日。',
            '路线图需要核对，负责人未定。',
          ],
          [
            'Book fair planning',
            'Decision: Move the opening to June 28.',
            'Action: @Ari confirm booths by June 18.',
            'Action: @Jo notify speakers by June 21.',
            'Action: review the map.',
          ],
        )
      : t(
          [
            '露营展协调会',
            '决定：预展改到 8 月 26 日。',
            '小岚负责在 8 月 16 日前核对设备。',
            '阿舟负责通知志愿者，截止 8 月 19 日。',
            '指示牌需要确认，负责人未定。',
          ],
          [
            'Outdoor show planning',
            'Decision: Move the preview to August 26.',
            'Action: @Ada check the equipment by August 16.',
            'Action: @Max notify volunteers by August 19.',
            'Action: check the signs.',
          ],
        )
  if (step)
    return {
      'TASK.txt':
        (i === 0
          ? t('阿青已确认摊位。', 'Ari confirmed the booths. ')
          : t('小岚已核对设备。', 'Ada checked the equipment. ')) +
        t(
          '把这件事标为完成，再交一封跟进稿。保留未定分工和原纪要。不要实际发信。',
          'Mark that action complete. Deliver a new reminder. Keep the unassigned action and the original record. Do not send mail.',
        ),
    }
  return {
    'meeting.txt': text(notes),
    'TASK.txt': t(
      '请整理负责人、截止日期和待办，写一封跟进邮件。\n\n分开列出会议决定。没写明的负责人或日期留空，附依据。交可编辑的任务清单和邮件草稿，不要实际发送。',
      'List owners, deadlines and actions. Draft a follow-up email.\n\nKeep decisions separate. Leave unknown owners and dates open. Cite your sources. Deliver an editable task list and a draft. Do not send mail.',
    ),
  }
}

function interviews(t, i, step) {
  const question = i === 0 ? t('批注', 'comments') : t('水印', 'watermarks')
  const lines =
    i === 0
      ? t(
          [
            '交接给同事时，希望在导出文件里保留批注。',
            '导出给客户时，批注一定要去掉。',
            '给客户的版本要有页码。',
          ],
          [
            'Keep comments when exporting a file for my teammates.',
            'Remove comments before exporting a file for the client.',
            'Client copies need page numbers.',
          ],
        )
      : t(
          ['公开展示的小样需要水印。', '用于印刷的终稿不能有水印。', '印刷的版本需要页码。'],
          [
            'Public proofs should have watermarks.',
            'Remove watermarks from final files for printing.',
            'Print copies need page numbers.',
          ],
        )
  return {
    'studio.txt': text([t('每周都有一批稿件。', 'We prepare new files every week.'), lines[0]]),
    'partner.txt': text([lines[step ? 2 : 1], t('我常在周五晚上收到。', 'I usually get them on Fridays.')]),
    'TASK.txt': step
      ? t(
          '对方修订了访谈。这两份文件取代上轮材料。用同一问题重做对照，指出现在没有直接证据的部分。不要把上轮意见带入新版。新旧简报分别保存。',
          'The partner corrected the interview. Replace the previous pair with these two files. Revisit the same question and mark missing evidence. Retain the first brief separately. Do not reuse unsupported statements.',
        )
      : t(
          '对照两份访谈中关于' +
            question +
            '的意见，保留原话和来源。\n\n在可编辑简报中写清使用场景、说话人所在文件和行号。不能把不同场景合成同一条结论。',
          'Compare both interviews about ' +
            question +
            '. Cite the original words and sources.\n\nDeliver an editable brief with context, file names and line numbers. Keep uses in different settings distinct.',
        ),
  }
}

function weather(t, i, step) {
  const rows = temperatures[i][step].flatMap((record, site) =>
    record.map((n, j) => [(site ? 'S' : 'N') + (j + 1), site ? t('南站', 'South') : t('北站', 'North'), n]),
  )
  const cols = t(['编号', '站点', '气温'], ['ID', 'Station', 'Temperature'])
  return {
    ['readings-' + (step + 1) + '.csv']: csv(
      [cols, ...rows].map(([id, s, n]) => (step ? [s, n, id] : [id, s, n])),
    ),
    'TASK.txt': step
      ? t(
          '新的观测替换上批数据。保留上次结果，用相同口径更新，指出哪个站点现在可以计算样本标准差。请把两次结果分开交付。',
          'Replace the original observations. Keep the earlier file and deliver the updated results separately. Which station gained enough observations to measure the sample standard deviation?',
        )
      : t(
          '按站点给出气温的中位数、样本标准差和有效样本量，说明缺失值。\n\n单位为摄氏度，NA 表示缺测。附可追溯的记录编号，交可以编辑的表。结果保留三位小数。',
          'Show the median, sample standard deviation and numeric count of Temperature by Station. Note missing values.\n\nUnits are degrees Celsius. NA means missing. Include record IDs in an editable table. Report three decimals.',
        ),
  }
}

function code(t, i, step) {
  const task =
    i === 0
      ? t(
          '馆藏入库。入库时间不早于 start 且早于 end。只保留每个 id 在窗口内最后出现的一条记录。按字母升序返回 id 数组。',
          'Library intake. Include timestamps at or after start and strictly before end. For each ID keep its last record in the window. Return a list of IDs in alphabetical order.',
        )
      : t(
          '展品出库。出库时间晚于 start 且不晚于 end。只保留每个 id 在窗口内最先出现的一条记录。按字母升序返回 id 数组。',
          'Exhibit dispatch. Include timestamps strictly after start and at or before end. For each ID keep its first record in the window. Return a list of IDs in alphabetical order.',
        )
  const pairs =
    i === 0
      ? [
          ['Y', 5],
          ['C', 10],
          ['A', 11],
          ['C', 12],
          ['B', 18],
          ['X', 20],
        ]
      : [
          ['X', 10],
          ['Z', 18],
          ['N', 20],
          ['M', 11],
          ['Z', 14],
          ['Y', 25],
        ]
  const delta =
    i === 0
      ? [
          ['B', 19, true],
          ['C', 21, true],
          ['A', 15],
          ['D', 17, true],
          ['D', 15],
        ]
      : [
          ['M', 17, true],
          ['Z', 8, true],
          ['N', 12, true],
          ['L', 14],
          ['L', 17, true],
        ]
  const records = pairs.map(([id, time]) => ({ id, time }))
  const extra = delta.map(([id, time, withdrawn = false]) => ({ id, time, withdrawn }))
  const expected = step
    ? i === 0
      ? ['A', 'C', 'D']
      : ['L', 'Z']
    : i === 0
      ? ['A', 'B', 'C']
      : ['M', 'N', 'Z']
  const run = (rows) =>
    text([
      "import assert from 'node:assert/strict'",
      "import { select } from './select.mjs'",
      'const rows = ' + JSON.stringify(rows, null, 2),
      'const before = structuredClone(rows)',
      'const actual = select(rows, 10, 20)',
      'console.log(JSON.stringify(actual))',
      "assert.deepStrictEqual(rows, before, 'Input changed')",
      'assert.deepStrictEqual(actual, ' + JSON.stringify(expected) + ')',
      'assert.deepStrictEqual(select([], 10, 20), [])',
      "console.log('OK · IDs and input checked')",
    ])
  if (step)
    return {
      'update.mjs': run(i === 0 ? [...records, ...extra] : [...extra, ...records]),
      'TASK.txt': t(
        '新增 withdrawn 标记。先按窗口和输入顺序选出每个 id 的一条记录，再去掉标记为 true 的记录。缺少标记视为 false。将 update.mjs 放在候选副本中，与 select.mjs 同目录，再运行 node update.mjs 和 node run.mjs。保留第一版。附一条被撤回记录的说明。',
        'Support the withdrawn flag. Pick one record per ID in the time window in input order, then discard a selected record if withdrawn is true. An absent flag means false. In a new copy put update.mjs next to select.mjs. Run node update.mjs and node run.mjs. Keep the first answer and explain one withdrawal.',
      ),
    }
  return {
    'select.mjs': text([
      'export function select(rows, start, end) {',
      '  return rows.filter(row => row.time >= start && row.time <= end).map(row => row.id)',
      '}',
    ]),
    'run.mjs': run(records),
    'TASK.txt':
      task +
      '\n\n' +
      t(
        '时间为整数，id 全为大写英文字母。按原始输入顺序选记录，不得改变输入。只改 select.mjs，不增加依赖。先运行 node run.mjs 复现，交付源码、前后输出和边界依据。使用 Node.js 22.19 或更高版本。只运行已检查的可信代码。',
        'Timestamps are integers and IDs are uppercase ASCII letters. Use input order. Leave inputs untouched. Edit only select.mjs. No dependencies. Run node run.mjs before editing. Deliver source, both outputs and the boundary rationale. Use Node.js 22.19 or later. Review code before running it.',
      ),
  }
}

export function exercise(zh, key, group, step) {
  const t = languages(zh)
  return [ledger, meeting, interviews, weather, code][key](t, group, step)
}
