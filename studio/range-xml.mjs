import { SaxesParser } from 'saxes'
import { Unzip, UnzipInflate } from 'fflate'
import { integer, limits, requireThat } from './common.mjs'

// Inflate the chosen sheet incrementally. Keep just the header and the
// requested Excel line numbers. Never materialize a DOM for the full sheet.
export async function rowsInRange(bytes, file, range, api) {
  const { t, columnIndex, decode, issues, status, signal } = api
  const { header, from, to } = range
  const over = t('Choose a smaller range.', '请缩小读取范围。')
  const invalid = t('Unsupported worksheet structure.', '工作表结构不受支持。')
  requireThat(
    integer(header, 1, 1048575) &&
      integer(from, header + 1, 1048576) &&
      integer(to, from, Math.min(1048576, from + limits.rows - 1)),
    over,
  )
  const rows = []
  const local = (n) => n.name.split(':').at(-1)
  const parser = new SaxesParser()
  let inside = false,
    line = 0,
    row = null,
    col = 0,
    cell = null,
    part = '',
    done = false
  let scanned = 0,
    bytesHeld = 0,
    columns = 0,
    cells = 0,
    depth = 0,
    partDepth = 0
  parser.on('doctype', () => {
    throw Error(invalid)
  })
  parser.on('error', () => {
    throw Error(invalid)
  })
  parser.on('opentag', (node) => {
    if (done) return
    requireThat(++depth <= 80, invalid)
    const tag = local(node),
      a = node.attributes
    if (tag === 'sheetData') {
      requireThat(!inside, invalid)
      inside = true
      return
    }
    if (!inside) return
    if (tag === 'row') {
      const n = a.r == null ? line + 1 : Number(a.r)
      requireThat(integer(n, line + 1, 1048576), t('Incorrect row numbering.', '工作表行号异常。'))
      line = n
      if (n > to) {
        done = true
        return
      }
      if (n !== header && n < from) return
      if (a.hidden === '1' || a.hidden === 'true') issues.hidden++
      row = { line: n, cells: [] }
      col = 0
    } else if (row && tag === 'c') {
      if (a.r) {
        const index = columnIndex(a.r)
        requireThat(index >= col && +a.r.replace(/^[A-Z]+/, '') === line, invalid)
        col = index
      }
      requireThat(
        col < limits.cols && ++cells <= limits.cells + limits.cols,
        t('Selection exceeds 256 columns or 400,000 cells.', '所选范围超过 256 列或 40 万格。'),
      )
      cell = { kind: a.t, raw: '', inline: '', format: Number(a.s || 0), formula: false }
    } else if (cell) {
      if (tag === 'f') cell.formula = true
      if (tag === 'v' || (tag === 't' && cell.kind === 'inlineStr')) {
        part = tag === 'v' ? 'raw' : 'inline'
        partDepth = depth
      }
    }
  })
  const write = (s) => {
    if (!part || !cell || done) return
    requireThat(cell[part].length + s.length <= limits.field, over)
    cell[part] += s
  }
  parser.on('text', write)
  parser.on('cdata', write)
  parser.on('closetag', (node) => {
    if (done) return
    const tag = local(node)
    if (part && depth === partDepth) part = ''
    depth--
    if (!inside) return
    if (tag === 'sheetData') {
      inside = false
      done = true
      return
    }
    if (tag === 'c' && cell && row) {
      if (cell.formula && !cell.raw) issues.missing++
      else {
        if (cell.formula) issues.calculated++
        const value = decode(cell)
        if (value != null) {
          bytesHeld += typeof value === 'number' ? 8 : value.length
          requireThat(bytesHeld <= limits.export, over)
          row.cells[col] = value
        }
      }
      cell = null
      col++
    }
    if (tag === 'row') {
      if (row) {
        columns = Math.max(columns, row.cells.length)
        requireThat(columns * rows.length <= limits.cells, over)
        rows.push(row)
        row = null
      }
      if (line >= to) done = true
    }
  })
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let entries = 0,
    found = false
  const zip = new Unzip((entry) => {
    requireThat(++entries <= 6000, invalid)
    if (entry.name !== file || done) return
    requireThat(!found && [0, 8].includes(entry.compression), invalid)
    found = true
    entry.ondata = (error, chunk, final) => {
      if (done) return
      if (error) throw Error(invalid)
      scanned += chunk.byteLength
      requireThat(scanned <= 384 * 1024 * 1024, over)
      parser.write(decoder.decode(chunk, { stream: !final }))
      if (final && !done) parser.close()
    }
    entry.start()
  })
  zip.register(UnzipInflate)
  let lastYield = performance.now()
  for (let at = 0; at < bytes.length && !done; at += 8192) {
    signal?.throwIfAborted()
    const end = Math.min(bytes.length, at + 8192)
    zip.push(bytes.subarray(at, end), end === bytes.length)
    if (performance.now() - lastYield > 35) {
      status?.(line)
      await new Promise((resolve) => setTimeout(resolve, 0))
      lastYield = performance.now()
    }
  }
  signal?.throwIfAborted()
  requireThat(found && done, invalid)
  requireThat(
    rows[0]?.line === header && rows.length > 1,
    t('Check the header and row range. No data found.', '没找到表头或所选范围内没有数据，请核对行号。'),
  )
  return rows
}
