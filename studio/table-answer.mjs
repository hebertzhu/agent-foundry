import { t, fmt, esc, requireThat, locationLabel, displayName, cleanFileName } from './common.mjs'
import { btn, check, field, label, select } from './ui.mjs'
import { workingTable } from './adjustments.mjs'
import { loadFeature } from './inputs.mjs'
import { download } from './delivery.mjs'

export function approvedTable(table, from = 0) {
  const header = JSON.stringify(table.headers)
  if (header.length > 2000) return { entries: [], wide: true }
  const entries = [{ key: 'S1', where: t('Column names', '列名'), table: table.id, text: header }]
  const rows = table.rows.slice(from, from + 59)
  let omitted = 0
  for (const row of rows) {
    const text = JSON.stringify(row.cells)
    if (text.length > 2000) {
      omitted++
      continue
    }
    entries.push({
      key: 'S' + (entries.length + 1),
      where: locationLabel(table, row.line) + (row.updates ? t(' · edited', ' · 已修正') : ''),
      ref: { source: table.id, line: row.line },
      text,
    })
  }
  return { entries, omitted, shown: rows.length }
}

export function lookupScope(s, excerpt) {
  const sheets = s.report.sources.filter((x) => x.kind === 'table')
  const sheet =
    sheets.find((x) => x.id === s.lookupFile) ||
    sheets.find((x) => x.id === s.report.views[0]?.source) ||
    sheets[0]
  const table = workingTable(s.report, sheet.id)
  s.lookupFile = sheet.id
  const total = table.rows.length
  const from = (s.lookupStart = Math.max(0, Math.min(total - 1, Number(s.lookupStart) || 0)))
  const { entries, wide, omitted, shown } = approvedTable(table, from)
  s.toSend = entries
  const selectTable =
    sheets.length > 1
      ? label(
          t('Table (name stays local)', '数据表（文件名留在本机）'),
          select('lookup-source', Object.fromEntries(sheets.map((x) => [x.id, displayName(x)])), sheet.id),
        )
      : '<p><strong>' + esc(displayName(table)) + '</strong></p>'
  const range =
    total > 59
      ? '<div class="row wrap answer-range">' +
        label(
          t('Starting record', '起始记录'),
          field('lookup-from', String(from + 1), 'type="number" min="1" max="' + total + '"'),
        ) +
        btn('lookup-range', 'ArrowRight', t('Preview next 59', '从此处预览 59 条'), { c: 'outline' }) +
        '</div>'
      : ''
  return `<p class="muted">${t('Send the column names and only the rows you check below. The model selects operations. Arcbolt computes locally. For a large table or to share headers alone, choose Plan spreadsheet analyses.', '发送表头与下方勾选的行。模型只选算法，本机复算。大表或只想发送表头时，选「按需求做统计」。')}</p>
 ${selectTable}${range}
 ${
   wide
     ? '<p class="warning">' +
       t('Headers exceed 2,000 characters. Choose fewer columns.', '表头超过 2,000 字，请先减少列数。') +
       '</p>'
     : `<div class="row wrap between"><strong>${t('Records ', '预览第 ')}${fmt(from + 1)}–${fmt(from + shown)}${t(' of ', ' 条，共 ')}${fmt(total)}${t('', ' 条')}</strong>
 ${btn('toggle-refs', '', t('Select all / clear', '全选或清空'), { c: 'textual' })}</div>
 ${omitted ? '<p class="warning">' + fmt(omitted) + t(' rows over 2,000 characters excluded.', ' 行超过 2,000 字，未列入预览。') + '</p>' : ''}
 <div class="refs">${excerpt(entries[0])}${entries
   .slice(1)
   .map((e) => excerpt(e, true, false))
   .join('')}</div>`
 }`
}

const labels = () => ({
  only: t('Single result', '单项结果'),
  count: t('Count rows', '记录数'),
  distinct: t('Count unique', '去重计数'),
  filled: t('Count nonempty', '非空计数'),
  sum: t('Sum', '合计'),
  average: t('Mean', '平均'),
  min: t('Minimum', '最小值'),
  max: t('Maximum', '最大值'),
  value: t('Read value', '取原值'),
  add: 'A + B',
  subtract: 'A − B',
  gap: '|A − B|',
  divide: 'A ÷ B',
  percent: 'A ÷ B × 100%',
  highest: t('Highest', '取最大'),
  lowest: t('Lowest', '取最小'),
  eq: '=',
  ne: '≠',
  gt: '>',
  lt: '<',
  ge: '≥',
  le: '≤',
  contains: t('contains', '包含'),
  excludes: t('excludes', '不含'),
  starts: t('starts with', '开头为'),
  ends: t('ends with', '结尾为'),
  empty: t('is empty', '为空'),
  present: t('is not empty', '非空'),
})
const whereText = (part, head) => {
  const name = (k) => head[Number(k.slice(1)) - 1],
    dict = labels()
  const plan = part.plan
  return [
    dict[plan.op] + (plan.column ? ' · ' + name(plan.column) : ''),
    ...(plan.where || []).map(([id, op, v]) => name(id) + ' ' + dict[op] + ' ' + (v ?? '')),
    ...['highest', 'lowest'].filter((k) => plan[k]).map((k) => dict[k] + ' · ' + name(plan[k])),
    plan.ids ? t('Explicit row selection', '模型逐行选取') : '',
    part.blanks ? part.blanks + t(' blank', ' 条空白') : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function lookupLine(job, result) {
  return result.value === null
    ? t('No supported result', '未得到可核实结果')
    : result.value + (result.plan.op === 'percent' ? '%' : '')
}
const rowNumbers = (job, ids) => ids.map((id) => job.sources.find((e) => e.key === id).ref.line).join(', ')
function scopeLine(job) {
  const { range, total, selected } = job.selection
  return (
    (range || total !== selected ? t('Selection only · ', '仅选区 · ') : t('Whole table · ', '整表 · ')) +
    selected +
    ' / ' +
    total +
    t(' records', ' 条记录')
  )
}
export function lookupView(job, node) {
  const item = node.result.lookup
  const header = JSON.parse(job.sources[0].text)
  const labelsById = Object.fromEntries(job.sources.map((e) => [e.key, e.where]))
  const result = lookupLine(job, item)
  const controls =
    node === job.nodes.at(-1) &&
    item.value !== null &&
    (job.state === 'review' || job.resolution === 'accepted')
  const rows = item.parts
    .map(
      (p, i) => `<div class="plan-output lookup-steps">
   <strong>${item.parts.length > 1 ? 'AB'[i] + '　' : ''}${esc(whereText(p, header))}　${esc(p.value)}</strong>
   <div class="row wrap">${p.refs.map((key) => btn('lookup-ref', '', labelsById[key], { c: 'meta', data: { key } })).join('') || t('No rows matched. Check the condition.', '没有命中记录，请检查筛选条件。')}</div>
   ${p.refs.length < p.matched.length ? '<small>' + t('Before ranking, matched rows ', '取最值前命中行 ') + esc(rowNumbers(job, p.matched)) + '</small>' : ''}
 </div>`,
    )
    .join('')
  return `<section class="lookup-result"><small>${esc(scopeLine(job))}</small>
  <h3>${esc(result)}</h3>
  ${item.parts.length > 1 ? '<p>' + esc(labels()[item.plan.op]) + '</p>' : ''}${rows}
  ${controls ? btn('save-lookup', 'Download', t('Export answer and source rows', '下载答案与依据行'), { c: 'outline' }) : ''}</section>`
}
export function inspectLookup(job, key) {
  const head = JSON.parse(job.sources[0].text)
  const entry = job.sources.find((e) => e.key === key)
  return (
    '<div class="callout"><strong>' +
    esc(entry.where) +
    '</strong><dl class="answer-row">' +
    JSON.parse(entry.text)
      .map((v, i) => '<dt>' + esc(head[i]) + '</dt><dd>' + esc(v) + '</dd>')
      .join('') +
    '</dl></div>'
  )
}

export function lookupNotice(job) {
  const result = job.nodes.at(-1).result.lookup
  return (
    '<div class="callout" id="figure-check"><strong>' +
    esc(scopeLine(job)) +
    '</strong><p>' +
    t(
      'Check every column and condition. A valid operation can still select the wrong rows. Only the selected rows were included.',
      '请核对每一步的列、条件和取数。计算有效也可能选错行，结果只涵盖勾选记录。',
    ) +
    '</p>' +
    btn('fix-figures', 'RefreshCcw', t('Revise the plan', '调整取数方案'), { c: 'textual' }) +
    check(
      'checkedFigures',
      result.value === null
        ? t('Keep the unanswered question', '保留未解答的问题')
        : t('I checked the chosen rows and operations', '我已核对选中行与计算步骤'),
    ) +
    '</div>'
  )
}

export function lookupBook(job) {
  const result = job.nodes.at(-1).result.lookup
  const header = JSON.parse(job.sources[0].text)
  const rows = job.sources
    .slice(1)
    .filter((e) => result.parts.some((p) => p.matched.includes(e.key)))
    .map((e) => [
      e.ref.line,
      result.parts
        .map((p, i) => (p.refs.includes(e.key) ? 'AB'[i] : ''))
        .filter(Boolean)
        .join(', '),
      ...JSON.parse(e.text),
    ])
  return {
    language: t('en', 'zh'),
    sheets: [
      {
        name: t('Answer', '答案'),
        header: [t('Question', '问题'), t('Answer', '答案'), t('Scope', '范围'), t('Calculation', '计算')],
        rows: [[job.goal, lookupLine(job, result), scopeLine(job), labels()[result.plan.op]]],
        widths: [56, 28, 33, 32],
      },
      {
        name: t('Steps', '计算步骤'),
        header: [
          t('Step', '步骤'),
          t('Rule', '执行条件'),
          t('Value', '数值'),
          t('Original row numbers', '原表行号'),
        ],
        rows: result.parts.map((p, i) => ['AB'[i], whereText(p, header), p.value, rowNumbers(job, p.refs)]),
        widths: [12, 60, 25, 50],
      },
      {
        name: t('Matching rows', '命中记录'),
        header: [t('Row', '原表行号'), t('Used in', '用于步骤'), ...header],
        rows,
        widths: [14, 15, ...header.map(() => 24)],
      },
    ],
  }
}
export async function saveLookup(job, reviewed) {
  requireThat(
    job.purpose === 'lookup' &&
      (reviewed || job.figuresReviewed) &&
      (job.state === 'review' || job.resolution === 'accepted'),
    t('Check the selected rows first.', '请先核对取数与条件。'),
  )
  await loadFeature('publish')
  download(
    cleanFileName(job.title.slice(0, 60)) + '-answer.xlsx',
    await globalThis.ArcPublish.create('xlsx', lookupBook(job)),
  )
}
