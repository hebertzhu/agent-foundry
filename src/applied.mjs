// Pure projection shared by table previews and the local question validator.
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
