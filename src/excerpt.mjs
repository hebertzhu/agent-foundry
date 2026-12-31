// Excerpt formatter from T3 Code v0.1.18, packages/shared/src/diffExcerpt.ts.
// Copyright (c) 2026 T3 Tools Inc. MIT. See licenses/T3Code.txt.
// Type annotations removed. Preserve unified diff coordinates, including pure additions.
function diffChangeMarker(change) {
  if (change === 'add') return '+'
  if (change === 'delete') return '-'
  return ' '
}
function diffRange(lines, side) {
  const [numberKey, positionKey] =
    side === 'old' ? ['oldLineNumber', 'oldPosition'] : ['newLineNumber', 'newPosition']
  const count = lines.filter((line) => line[numberKey] !== null).length
  const position = lines[0]?.[positionKey] ?? 1
  return { start: count === 0 ? position - 1 : position, count }
}
function formatDiffExcerpt(lines) {
  const runs = []
  let previous
  for (const line of lines) {
    const run = runs.at(-1)
    if (
      !run ||
      !previous ||
      line.oldPosition !== previous.oldPosition + (previous.oldLineNumber === null ? 0 : 1) ||
      line.newPosition !== previous.newPosition + (previous.newLineNumber === null ? 0 : 1)
    ) {
      runs.push([line])
    } else {
      run.push(line)
    }
    previous = line
  }
  return runs
    .flatMap((run) => {
      const oldRange = diffRange(run, 'old')
      const newRange = diffRange(run, 'new')
      return [
        `@@ -${oldRange.start},${oldRange.count} +${newRange.start},${newRange.count} @@`,
        ...run.map((line) => `${diffChangeMarker(line.change)}${line.content}`),
      ]
    })
    .join('\n')
}
export { diffChangeMarker, formatDiffExcerpt }
