import Papa from 'papaparse'
import { createLegacyTextEncodingDetector } from './encoding.mjs'
import { id, t, tidy, limits, integer, requireThat, cut, size } from './common.mjs'

export const formats = '.csv,.tsv,.xlsx,.txt,.md,.markdown,.docx,.pptx,.pdf,.json,.jsonl,.srt,.vtt'
const suffix = (name) => name.split('.').at(-1).toLowerCase()
const unable = () =>
  t(
    'No readable text. If this is a scan, paste text from OCR first.',
    '未读到正文。扫描件可先粘贴文字识别结果。',
  )
function field(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  // Keep source whitespace. Normalization belongs to the matching or analysis rule.
  const s = String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
  requireThat(
    s.length <= limits.field,
    t('A cell exceeds 30,000 characters. Split it first.', '有单元格超过 3 万字，请先拆分。'),
  )
  return s
}
export function uniqueHeaders(input) {
  const seen = new Set()
  return input.map((v, i) => {
    const name = tidy(v) || t('Column ', '列 ') + (i + 1)
    let key = name,
      j = 1
    while (seen.has(key.toLowerCase())) key = name + ' (' + ++j + ')'
    seen.add(key.toLowerCase())
    return key
  })
}
export function makeTable(name, records, tab = '', warnings = [], headerLine = 0, capacity = limits) {
  requireThat(
    records.length <= capacity.rows + 100,
    capacity.message || t('Keep at most 50,000 rows in one table.', '每张表最多支持 5 万行。'),
  )
  const available = records.filter((r) => r.cells.some((x) => tidy(x) !== ''))
  const h = headerLine ? available.findIndex((r) => r.line === headerLine) : 0
  requireThat(
    h >= 0 && available.length > h + 1,
    t('Choose a header followed by at least one row.', '需要一行表头和至少一行数据。'),
  )
  const header = available[h],
    rows = available.slice(h + 1)
  const width = available.slice(h).reduce((n, r) => Math.max(n, r.cells.length), 0)
  requireThat(
    width > 0 &&
      width <= limits.cols &&
      width * rows.length <= capacity.cells &&
      rows.length <= capacity.rows,
    capacity.message ||
      t(
        'Use a smaller table (up to 256 columns and 400,000 cells).',
        '请缩小表格范围，最多 256 列、40 万个单元格。',
      ),
  )
  const headers = uniqueHeaders(Array.from({ length: width }, (_, i) => field(header.cells[i])))
  if (available.length !== records.length)
    warnings.push(t('Fully blank rows omitted.', '已忽略整行空白的记录。'))
  if (headers.some((v, i) => v !== tidy(header.cells[i])))
    warnings.push(t('Blank or repeated headers were disambiguated.', '已为缺失或重名的列添加区分标识。'))
  // XLSX skips trailing empty cells. Their column coordinates remain unambiguous.
  if (
    rows.some((r) => r.cells.length > header.cells.length || (!tab && r.cells.length < header.cells.length))
  )
    warnings.push(
      t(
        'Some rows have different widths. Check the column mapping.',
        '有些行的列数不同，请核对列的对应关系。',
      ),
    )
  const source = {
    id: id(),
    kind: 'table',
    unit: 'row',
    name,
    tab,
    headers,
    headerLine: header.line,
    warnings: [...new Set(warnings)],
    rows: rows.map((r) => ({
      line: r.line,
      cells: Array.from({ length: width }, (_, i) => field(r.cells[i])),
    })),
  }
  return source
}
export function reheader(src, line) {
  if (line === src.headerLine) return src
  const changed = makeTable(
    src.name,
    [{ line: src.headerLine, cells: src.headers }, ...src.rows],
    src.tab,
    src.warnings.slice(),
    line,
  )
  changed.id = src.id
  if (src.range) changed.range = { ...src.range, header: line, from: line + 1 }
  return changed
}
export function makeText(name, input, unit = 'line', warnings = []) {
  const lines = typeof input === 'string' ? input.replace(/\r\n?/g, '\n').split('\n') : input
  const units = []
  let chars = 0
  for (const [i, value] of lines.entries()) {
    const text = tidy(value)
    if (!text) continue
    chars += text.length
    requireThat(
      chars <= limits.chars && units.length < limits.records && text.length <= 120000,
      t('Split the text into smaller files.', '文本过长，请拆分为较小的文件。'),
    )
    units.push({ line: i + 1, text })
  }
  requireThat(units.length > 0, unable())
  return { id: id(), name, kind: 'text', unit, units, warnings }
}
export function decode(bytes, encoding) {
  if (encoding) return new TextDecoder(encoding, { fatal: true }).decode(bytes)
  if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    const detector = createLegacyTextEncodingDetector()
    detector.push(bytes)
    return new TextDecoder(detector.encoding(), { fatal: true }).decode(bytes)
  }
}
export function parseCSV(name, text, delimiter = '', capacity = limits) {
  const records = []
  let previous = 0,
    line = 1,
    count = 0,
    issue = ''
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  Papa.parse(clean, {
    delimiter,
    delimitersToGuess: [',', '\t', ';', '|'],
    newline: '\n',
    skipEmptyLines: false,
    step(result, parser) {
      const end = result.meta.cursor
      const cells = result.data
      const error = result.errors.find((e) => e.code !== 'UndetectableDelimiter')
      if (error) {
        issue = t('Check the quotation marks near line ', '请检查引号，所在行约为 ') + line
        parser.abort()
        return
      }
      count += cells.length
      if (
        count > capacity.cells + limits.cols ||
        cells.length > limits.cols ||
        records.length > capacity.rows + 100
      ) {
        issue = capacity.message || t('Table exceeds the row or cell limit.', '表格超出行数或单元格限制。')
        parser.abort()
        return
      }
      if (previous < clean.length) records.push({ line, cells })
      for (let i = previous; i < end; i++) if (clean.charCodeAt(i) === 10) line++
      previous = end
    },
  })
  requireThat(!issue, issue)
  return makeTable(name, records, '', [], 0, capacity)
}
export function pasted(text, name = t('Pasted notes', '粘贴的材料'), type = 'auto') {
  const lines = tidy(text).split(/\r?\n/).slice(0, 15).filter(Boolean)
  const tab =
    lines.length > 1 &&
    ['\t', ',', ';', '|'].find((sep) => {
      const n = lines[0].split(sep).length
      if (sep === '|' && lines[0].startsWith('|') && lines[1].includes('---')) return false
      return (
        n > 1 && lines.filter((x) => x.split(sep).length === n).length >= Math.max(2, lines.length * 0.75)
      )
    })
  return type === 'table' || (type === 'auto' && tab) ? parseCSV(name, text, tab || '') : makeText(name, text)
}
function fromJSON(name, text, lines) {
  let data
  try {
    data = lines
      ? text
          .split(/\r?\n/g)
          .map((s, i) => (s.trim() ? { line: i + 1, data: JSON.parse(s) } : null))
          .filter(Boolean)
      : JSON.parse(text)
  } catch {
    throw Error(t('This JSON could not be read.', '无法解析该 JSON。'))
  }
  requireThat(
    Array.isArray(data) && data.length <= limits.rows,
    t(
      'Expected a JSON array of records. Use Open for Arcbolt files.',
      '请使用记录数组。Arcbolt 交接文件请用「打开」导入。',
    ),
  )
  const entries = lines ? data : data.map((item, i) => ({ line: i + 1, data: item }))
  const names = new Set()
  for (const { data: item } of entries) {
    requireThat(
      item && typeof item === 'object' && !Array.isArray(item),
      t('Expected an array of objects.', '每条记录应为一个对象。'),
    )
    for (const key of Object.keys(item)) names.add(key)
    requireThat(
      names.size <= limits.cols && names.size * entries.length <= limits.cells,
      t('Too many fields.', '字段过多。'),
    )
  }
  const keys = [...names]
  const cells = (item) =>
    keys.map((k) =>
      !Object.hasOwn(item, k) || item[k] == null
        ? ''
        : typeof item[k] === 'object'
          ? JSON.stringify(item[k])
          : item[k],
    )
  return makeTable(name, [
    { line: 0, cells: keys },
    ...entries.map((e) => ({ line: e.line, cells: cells(e.data) })),
  ])
}
export const cachedScripts = new Map()
export function loadFeature(file, fromSite = false) {
  requireThat(['office', 'pdf', 'publish', 'big-inline'].includes(file), 'Unknown module')
  if (!cachedScripts.has(file))
    cachedScripts.set(
      file,
      new Promise((resolve, reject) => {
        const el = document.createElement('script')
        const prefix = fromSite
          ? document.documentElement.dataset.app === 'parent'
            ? '../app/'
            : './app/'
          : ''
        el.src = prefix + file + '.js'
        el.onload = () => resolve()
        el.onerror = () => {
          cachedScripts.delete(file)
          reject(
            Error(t('Could not load the local file tools. Try again.', '未能载入本地文件工具，请重试。')),
          )
        }
        document.head.append(el)
      }),
    )
  return cachedScripts.get(file)
}
export async function parseFile(file, encoding = '') {
  requireThat(file.size > 0, t('This file is empty.', '文件为空。'))
  requireThat(file.size <= limits.file, t('Choose a file under 16 MiB.', '请选择不超过 16 MiB 的文件。'))
  const name = cut(tidy(file.name), 256),
    ext = suffix(name)
  requireThat(
    formats.split(',').includes('.' + ext),
    t(
      'Unsupported file type. Use XLSX, CSV, DOCX, PPTX, PDF or plain text.',
      '暂不支持此格式。可另存为 XLSX、CSV、DOCX、PPTX、PDF 或纯文本。',
    ),
  )
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (['xlsx', 'pptx', 'docx'].includes(ext)) {
    await loadFeature('office')
    return globalThis.ArcOffice.read(name, bytes, ext, { makeText, makeTable, t })
  }
  if (ext === 'pdf') {
    await loadFeature('pdf')
    const { pages, partial } = await globalThis.ArcPdf.pages(bytes, t)
    return [
      makeText(
        name,
        pages,
        'page',
        partial ? [t('Some pages have no extractable text.', '部分页面没有可提取的文字。')] : [],
      ),
    ]
  }
  let text
  try {
    text = decode(bytes, encoding)
  } catch {
    throw Error(
      t('Cannot decode this file. Save as UTF-8 and retry.', '无法识别文字编码，请另存为 UTF-8 后再试。'),
    )
  }
  requireThat(
    !text.includes('\0'),
    t('This appears to be binary data. Choose a text file.', '内容可能为二进制数据，请使用文本文件。'),
  )
  if (ext === 'json' || ext === 'jsonl') return [fromJSON(name, text, ext === 'jsonl')]
  if (ext === 'csv' || ext === 'tsv') return [parseCSV(name, text, ext === 'tsv' ? '\t' : '')]
  return [makeText(name, text)]
}
export function allowSources(sources) {
  requireThat(
    sources.length <= limits.sources && size(JSON.stringify(sources)) <= limits.export - 1024 * 1024,
    t(
      'Use at most 20 sources and 23 MiB of extracted data per project.',
      '每份成果最多使用 20 份材料，提取后的内容总量不能超过 23 MiB。',
    ),
  )
  const taken = new Set()
  for (const src of sources) {
    const base = src.name
    let i = 1
    while (taken.has(src.name + '\0' + (src.tab || ''))) src.name = base + ' (' + ++i + ')'
    taken.add(src.name + '\0' + (src.tab || ''))
  }
  return sources
}
