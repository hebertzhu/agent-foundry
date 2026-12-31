// Source rows are immutable. Only these small overrides travel with undo and redo.
import { integer, limits, requireThat, t } from './common.mjs'
export const maxEdits = 500
export function checkedEdits(list, sources) {
  const invalid = () => t('Invalid worksheet correction.', '表格修正记录无效。')
  requireThat(Array.isArray(list) && list.length <= maxEdits, invalid())
  if (!list.length) return []
  const seen = new Set()
  const tables = new Map(
    sources
      .filter((s) => s.kind === 'table')
      .map((s) => [s.id, { width: s.headers.length, rows: new Set(s.rows.map((r) => r.line)) }]),
  )
  return list.map((e) => {
    const ref = tables.get(e?.source)
    requireThat(
      ref &&
        ref.rows.has(e.line) &&
        integer(e.col, 0, ref.width - 1) &&
        typeof e.value === 'string' &&
        e.value.length <= limits.field &&
        typeof e.note === 'string' &&
        e.note.length <= 300,
      invalid(),
    )
    const key = JSON.stringify([e.source, e.line, e.col])
    requireThat(!seen.has(key), invalid())
    seen.add(key)
    return { source: e.source, line: e.line, col: e.col, value: e.value, note: e.note }
  })
}
export function workingTable(report, id) {
  const src = report.sources.find((x) => x.id === id)
  const edits = report.edits?.filter((e) => e.source === id)
  if (!src || !edits?.length) return src
  const byLine = new Map()
  for (const e of edits) {
    if (!byLine.has(e.line)) byLine.set(e.line, [])
    byLine.get(e.line).push(e)
  }
  const rows = src.rows.map((row) => {
    const updates = byLine.get(row.line)
    if (!updates) return row
    const cells = row.cells.slice()
    for (const e of updates) cells[e.col] = e.value
    return { ...row, cells, updates }
  })
  return { ...src, rows, amended: edits.length }
}
export function editLog(report) {
  const rowsById = new Map()
  return (report.edits || []).map((e) => {
    const sheet = report.sources.find((s) => s.id === e.source)
    if (!rowsById.has(sheet.id)) rowsById.set(sheet.id, new Map(sheet.rows.map((r) => [r.line, r.cells])))
    const original = rowsById.get(sheet.id).get(e.line)[e.col]
    return { ...e, sheet, column: sheet.headers[e.col], original }
  })
}
