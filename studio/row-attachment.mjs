import { statusNames } from './analysis.mjs'
import { t, fmt, requireThat } from './common.mjs'

export function canAttach(report) {
  return report.kind === 'table' && !report.outputTable && !report.comparison && report.views.length > 0
}

export function rowChoices(analysis) {
  const options = { '': t('No details', '不附明细') }
  for (const [key, label] of Object.entries(statusNames())) {
    const count = analysis.reasons[key]
    if (count) options[key] = label + ' · ' + fmt(count)
  }
  options.all =
    t('All imported rows, even excluded ones', '全部导入行，包含筛除行') +
    ' · ' +
    fmt(analysis.records.length)
  return options
}

export function columnChoices(source) {
  let line = t('Source row', '原表行号')
  while (source.headers.includes(line)) line += '*'
  return [{ index: -1, title: line }, ...source.headers.map((title, index) => ({ index, title }))]
}

// A transient choice for one export. Resolve rows from the same calculation
// as the totals. Only the chosen columns leave this function.
export function attachedRows(report, stats, pick) {
  if (!canAttach(report) || !pick?.columns?.length) return
  const index = report.views.findIndex((v) => v.id === pick.view)
  const view = report.views[index]
  const source = report.sources.find((s) => s.id === view?.source)
  const analysis = stats.get(pick.view)
  const invalid = t('Choose the rows and fields again.', '请重新选择明细行和列。')
  requireThat(view && source && analysis && Array.isArray(pick.columns), invalid)
  const options = rowChoices(analysis)
  requireThat(typeof pick.reason === 'string' && pick.reason && Object.hasOwn(options, pick.reason), invalid)
  const columns = columnChoices(source).filter((c) => pick.columns.includes(c.index))
  requireThat(columns.length === pick.columns.length, invalid)
  const rows = []
  for (const { row, reason } of analysis.records) {
    if (pick.reason !== 'all' && reason !== pick.reason) continue
    rows.push(columns.map((c) => (c.index === -1 ? row.line : row.cells[c.index])))
  }
  requireThat(rows.length > 0, invalid)
  const kind = pick.reason === 'all' ? t('All rows', '全部行') : statusNames()[pick.reason]
  return {
    name: t('Details ', '明细 ') + (index + 1) + ' · ' + kind,
    header: columns.map((c) => c.title),
    rows,
  }
}
