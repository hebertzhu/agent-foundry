import { comparison, comparisonTitle, costs, matchedKey, operations, rowId } from './compare.mjs'
import { t, fmt, zh, cleanFileName, cut, requireThat } from './common.mjs'
import { loadFeature } from './inputs.mjs'
import { workingTable } from './adjustments.mjs'

export const money = (v, currency) =>
  new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(+v)
export function priceTitle(c) {
  const n = money(Math.abs(+c.delta), c.price.currency)
  return Number(c.delta) > 0
    ? t('Budget up ' + n, '预算增加 ' + n)
    : Number(c.delta) < 0
      ? t('Budget down ' + n, '预算减少 ' + n)
      : t('The budget is unchanged', '预算不变')
}
export function priceMethod(p) {
  const round = {
    round: t('round to nearest', '四舍五入'),
    ceil: t('round up', '向上取整'),
    floor: t('round down', '向下取整'),
  }[p.round]
  return t(
    p.quantity + ' per record · ' + p.reserve + '% extra · ' + round + ' before pricing',
    '每条 ' + p.quantity + ' 件 · 预留 ' + p.reserve + '% · 数量' + round + '后计价',
  )
}
export function matchMethod(r) {
  if (!r.rule.keys)
    return t(
      'Extracted text in reading order. Blank lines and layout ignored.',
      '按提取顺序对照正文，略去空行和版式。',
    )
  const pair = ([i, j]) =>
    r.before.headers[i] === r.after.headers[j]
      ? r.before.headers[i]
      : r.before.headers[i] + ' ↔ ' + r.after.headers[j]
  return [
    t('Match by ', '识别列 ') + r.rule.keys.map(pair).join(' + '),
    r.rule.digits ? t('Ignoring leading zeros', '纯数字编号忽略前导零') : '',
    r.rule.trim ? t('Ignoring outer spaces', '忽略编号首尾空格') : '',
    r.rule.fold ? t('Ignoring case', '编号不区分大小写') : '',
    r.rule.values.length
      ? t('Check ', '比较 ') + r.rule.values.map(pair).join(' · ')
      : t('Membership only', '仅核对增减'),
  ]
    .filter(Boolean)
    .join(' / ')
}
function coverage(r) {
  const c = r.counts
  if (r.rule.keys)
    return t(
      fmt(c.matched) + ' paired · ' + fmt(c.same) + ' unchanged',
      fmt(c.matched) + ' 对匹配，其中 ' + fmt(c.same) + ' 对一致',
    )
  return t(fmt(c.same) + ' text units unchanged', fmt(c.same) + ' 段内容一致')
}
function impactLines(c) {
  const m = (v) => money(v, c.price.currency),
    a = c.before,
    b = c.after
  return [
    priceMethod(c.price),
    t(
      'Quantity ' +
        fmt(a.units) +
        ' → ' +
        fmt(b.units) +
        '. Unit price ' +
        m(a.rate) +
        ' → ' +
        m(b.rate) +
        '.',
      '数量从 ' +
        fmt(a.units) +
        ' 件变为 ' +
        fmt(b.units) +
        ' 件，单价从 ' +
        m(a.rate) +
        ' 变为 ' +
        m(b.rate) +
        '。',
    ),
    t('Quantity change ', '数量变化 ') +
      fmt(c.unitDelta) +
      t(' · Unit price change ', ' · 单价变化 ') +
      m(c.priceDelta),
    priceTitle(c) + t(', from ', '，从 ') + m(a.total) + t(' to ', ' 变为 ') + m(b.total) + t('.', '。'),
    t('Volume effect ', '数量影响 ') + m(c.volume) + t(' · Price effect ', ' · 单价影响 ') + m(c.rate),
    c.excluded
      ? t(
          'Provisional. ' + c.excluded + ' source rows excluded pending review.',
          '暂估结果。已排除 ' + c.excluded + ' 行待核对记录。',
        )
      : '',
  ].filter(Boolean)
}
export function describeComparison(d) {
  const r = comparison(d),
    c = costs(r, d.price)
  return [comparisonTitle(r), coverage(r), matchMethod(r), ...(c ? impactLines(c) : [])]
}
export function emailCopy(d) {
  const r = comparison(d),
    c = costs(r, d.price),
    isTable = !!r.rule.keys
  const before = fmt((r.before.rows || r.before.units).length),
    after = fmt((r.after.rows || r.after.units).length)
  const gone = r.entries.filter((e) => e.type === 'removed')
  const removed =
    isTable && gone.length && gone.length <= 8
      ? t(' Removed IDs include ', '移除的编号包括 ') +
        gone.map((e) => matchedKey(r, e, 0, 50)).join(t(', ', '、')) +
        t('.', '。')
      : ''
  const lines = [
    t('Hi team,', '大家好，'),
    t('I checked both versions of ', '我核对了“') +
      d.title +
      t('. ', '”的两个版本。') +
      (isTable
        ? t(
            'The list went from ' + before + ' to ' + after + ' records. ',
            '清单从 ' + before + ' 条变为 ' + after + ' 条。',
          )
        : '') +
      comparisonTitle(r) +
      t('.', '。') +
      removed,
    ...(c ? impactLines(c) : []),
    r.counts.uncertain
      ? t(
          'Please confirm the unresolved records before using these figures.',
          '请先确认没有唯一匹配的记录，再使用以上结果。',
        )
      : t(
          'Please review the changes and let me know if anything needs correcting.',
          '请核对以上变化，如有需要更正的地方请告诉我。',
        ),
    t('Thanks,', '谢谢！'),
  ]
  return { subject: t('Update · ', '更新说明 · ') + d.title, lines }
}
export function differenceSheet(d, entries = comparison(d).entries, result = comparison(d)) {
  const r = result,
    flags = new Set(d.reviewed || []),
    labels = operations(),
    table = !!r.rule.keys
  const header = [
    t('Change', '变化'),
    t('Before row', '原位置'),
    t('After row', '新位置'),
    t('Before ID', '原编号'),
    t('After ID', '新编号'),
    t('Field or reason', '字段或原因'),
    t('Before', '原值'),
    t('After', '新值'),
    t('Reviewed', '已核对'),
  ]
  const rows = []
  for (const e of entries) {
    if (e.type === 'same') continue
    const from = e.from,
      to = e.to
    const side = (i, row) => (table && row ? JSON.stringify(r.rule.keys.map((p) => row.cells[p[i]])) : '')
    const key = (i, row) =>
      table && row ? (r.rule.keys.length === 1 ? row.cells[r.rule.keys[0][i]] : side(i, row)) : ''
    const prefix = [labels[e.type], from?.line ?? '', to?.line ?? '', key(0, from), key(1, to)]
    const mark = flags.has(rowId(e)) ? t('Yes', '是') : ''
    if (e.fields)
      for (const idx of e.fields) {
        const [a, b] = r.rule.values[idx]
        const name =
          r.before.headers[a] === r.after.headers[b]
            ? r.before.headers[a]
            : r.before.headers[a] + ' → ' + r.after.headers[b]
        rows.push([...prefix, name, from.cells[a], to.cells[b], mark])
      }
    else {
      const reason =
        e.reason === 'duplicate'
          ? t('Duplicate ID', '编号重复')
          : e.reason
            ? t('Missing ID', '编号不完整')
            : ''
      const values = (row, i) => {
        if (!row) return ''
        if (!table) return row.text
        if (!r.rule.values.length) return ''
        if (r.rule.values.length === 1) return row.cells[r.rule.values[0][i]]
        const source = i ? r.after : r.before
        return JSON.stringify(
          Object.fromEntries(r.rule.values.map((pair) => [source.headers[pair[i]], row.cells[pair[i]]])),
        )
      }
      const name =
        table && r.rule.values.length === 1
          ? from
            ? r.before.headers[r.rule.values[0][0]]
            : r.after.headers[r.rule.values[0][1]]
          : ''
      rows.push([...prefix, reason || name, values(from, 0), values(to, 1), mark])
    }
  }
  return { name: t('Changes', '变化明细'), header, rows, widths: [18, 13, 13, 23, 23, 28, 42, 42, 14] }
}
function statusSheet(r, side) {
  const source = side ? r.after : r.before,
    labels = operations()
  const index = new Map()
  for (const e of r.entries) {
    const row = side ? e.to : e.from
    if (row) index.set(row, e.type)
  }
  const highlight = []
  const rows = source.rows.map((row, i) => {
    const type = index.get(row)
    if (type !== 'same') highlight.push(i)
    return [labels[type], row.line, ...row.cells]
  })
  return {
    name: side ? t('Updated list', '最新清单') : t('Original list', '原清单'),
    header: [t('Change', '变化'), t('Source row', '源行号'), ...source.headers],
    rows,
    highlight,
    widths: [20, 15, ...source.headers.map(() => 24)],
  }
}
export function amountSheet(c, r) {
  const p = c.price,
    a = c.before,
    b = c.after
  const fn = { round: 'ROUND', ceil: 'ROUNDUP', floor: 'ROUNDDOWN' }[p.round]
  const rows = [
    [t('Unique records', '唯一记录'), a.n, b.n, b.n - a.n],
    [t('Units per record', '每条数量'), +p.quantity, +p.quantity, ''],
    [t('Extra allowance', '预留比例'), +p.reserve / 100, +p.reserve / 100, ''],
    [t('Units to order', '订购数量'), a.units, b.units, c.unitDelta],
    [t('Unit price', '单价'), a.rate, b.rate, Number((b.rate - a.rate).toFixed(4))],
    [t('Budget', '总预算'), +a.total, +b.total, +c.delta],
    [t('Volume at original price', '原价下的数量影响'), '', '', +c.volume],
    [t('Price at new volume', '新数量下的单价影响'), '', '', +c.rate],
    [t('Calculation', '计算方法'), priceMethod(p), '', ''],
    [t('Identification', '核对方式'), matchMethod(r), '', ''],
    [t('Unresolved rows excluded', '已排除的待核对行'), c.excluded, '', ''],
    [t('Changes', '清单调整'), comparisonTitle(r), '', ''],
  ]
  const formula = {
    D2: 'C2-B2',
    B5: fn + '(B2*B3*(1+B4),0)',
    C5: fn + '(C2*C3*(1+C4),0)',
    D5: 'C5-B5',
    D6: 'ROUND(C6-B6,4)',
    B7: 'ROUND(B5*B6,2)',
    C7: 'ROUND(C5*C6,2)',
    D7: 'ROUND(C7-B7,2)',
    D8: 'ROUND(C5*B6,2)-B7',
    D9: 'C7-ROUND(C5*B6,2)',
  }
  return {
    name: t('Budget', '预算对照'),
    header: [
      t('Measure', '项目') + ' · ' + p.currency,
      t('Before', '原来'),
      t('Now', '现在'),
      t('Change', '变化'),
    ],
    rows,
    widths: [34, 51, 23, 23],
    formula,
    highlight: [3, 5],
    percentRows: [2],
    moneyRows: [4, 5, 6, 7],
  }
}
export function newSheets(d, copy, summary, extra, finished) {
  if (d.outputTable) {
    const a = workingTable(d, d.outputTable)
    const detail = { name: t('Result', '处理结果'), header: a.headers, rows: a.rows.map((r) => r.cells) }
    const info = fmt(a.rows.length) + t(' rows · ', ' 行 · ') + fmt(a.headers.length) + t(' fields', ' 列')
    summary.push([detail.name, info])
    copy.sections.push({ kind: 'text', heading: detail.name, items: [{ text: info }] })
    if (!finished || extra) copy.sheets.push(detail)
  }
  if (!d.comparison) return
  const r = comparison(d),
    c = costs(r, d.price)
  const lines = describeComparison(d),
    heading = t('What changed', '变化摘要')
  copy.sections.push({ kind: 'text', heading, items: lines.map((text) => ({ text })) })
  for (const line of lines) summary.push([heading, line])
  if (c) copy.sheets.push(amountSheet(c, r))
  if (extra && !finished) {
    copy.sheets.push(differenceSheet(d))
    if (r.rule.keys) copy.sheets.push(statusSheet(r, 0), statusSheet(r, 1))
  }
}
export function packList(d) {
  const r = comparison(d),
    c = costs(r, d.price)
  requireThat(c, t('Add pricing first.', '请先设置数量和单价。'))
  const sheets = [amountSheet(c, r), statusSheet(r, 1)]
  const gone = r.entries.filter((e) => e.type === 'removed')
  if (gone.length && gone.length <= 25)
    sheets[0].rows.push([
      t('Removed identifiers', '移除的编号'),
      gone.map((e) => matchedKey(r, e)).join(t(', ', '、')),
      '',
      '',
    ])
  if (r.counts.uncertain)
    sheets.push(
      differenceSheet(
        d,
        r.entries.filter((e) => e.type === 'uncertain'),
      ),
    )
  return { title: d.title, language: t('en', 'zh'), sheets }
}
export async function exportSpecial(d, ext, download, edited) {
  const name = cleanFileName(d.title)
  const mail = edited || emailCopy(d)
  const file =
    ext === 'budget'
      ? packList(d)
      : {
          title: mail.subject,
          kind: t('Email draft', '邮件草稿'),
          goal: '',
          language: t('en', 'zh'),
          sections: [{ kind: 'text', heading: '', items: mail.lines.map((text) => ({ text })) }],
          sources: [],
          finished: true,
        }
  await loadFeature('publish')
  const type = ext === 'budget' ? 'xlsx' : 'docx'
  const out = await globalThis.ArcPublish.create(type, file)
  requireThat(out.size > 100, t('Empty export.', '未能生成文件。'))
  download(name + (ext === 'budget' ? '-budget.xlsx' : '-email.docx'), out)
}
