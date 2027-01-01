// Read text and cell values only. Never resolve a reference outside the selected ZIP.
import { unzipSync, strFromU8, strToU8, zipSync } from 'fflate'
import { rowsInRange } from './range-xml.mjs'
import { limits, requireThat } from './common.mjs'

const elements = (doc, tag) => (doc ? [...doc.getElementsByTagNameNS('*', tag)] : [])
const first = (doc, tag) => doc?.getElementsByTagNameNS('*', tag)[0]
const textOf = (node) =>
  elements(node, 't')
    .map((n) => n.textContent)
    .join('')
const relId = (node) => [...node.attributes].find((a) => a.localName === 'id' && a.prefix)?.value
const xmlPath =
  /^(?:xl\/(?:workbook|_rels\/workbook\.xml|sharedStrings|styles|worksheets\/sheet\d+)|word\/document|ppt\/(?:presentation|_rels\/presentation\.xml|slides\/slide\d+))\.(?:xml|rels)$/
function reader(bytes, t, metadataOnly = false) {
  let total = 0,
    count = 0
  let docs
  const over = t(
    'The expanded file is too large. Export a smaller selection.',
    '解压内容过大，请只导出需要的部分。',
  )
  try {
    docs = unzipSync(bytes, {
      filter: ({ name, originalSize }) => {
        requireThat(++count <= 6000, over)
        if (
          !xmlPath.test(name) ||
          (metadataOnly && (!name.startsWith('xl/') || name.startsWith('xl/worksheets/')))
        )
          return false
        total += originalSize
        requireThat(total <= limits.archive, over)
        return true
      },
    })
  } catch (e) {
    if (e.message === over) throw e
    throw Error(t('Unreadable or password-protected Office file.', 'Office 文件无法读取或设有密码。'))
  }
  return (name, optional = false) => {
    if (!docs[name] && optional) return null
    requireThat(docs[name], t('Office file is missing required content.', 'Office 文件缺少必要的内容。'))
    const s = strFromU8(docs[name])
    requireThat(
      !/<!DOCTYPE|<!ENTITY/i.test(s),
      t('Unsupported XML declaration.', '文件包含不支持的 XML 声明。'),
    )
    const doc = new DOMParser().parseFromString(s, 'application/xml')
    requireThat(!doc.querySelector('parsererror'), t('Invalid Office XML.', 'Office 文件中的内容格式有误。'))
    return doc
  }
}
function related(read, root, entry) {
  const rels = elements(read(root + '/_rels/' + entry + '.xml.rels'), 'Relationship')
  return new Map(
    rels
      .filter((r) => r.getAttribute('TargetMode') !== 'External')
      .map((r) => {
        const target = r.getAttribute('Target')
        const path = target.startsWith('/') ? target.slice(1) : root + '/' + target
        return [r.getAttribute('Id'), path]
      }),
  )
}
function dates(read) {
  const doc = read('xl/styles.xml', true)
  const custom = new Map(
    elements(doc, 'numFmt').map((el) => [
      +el.getAttribute('numFmtId'),
      (el.getAttribute('formatCode') || '').replace(/"[^"]*"|\[[^\]]*]|\\./g, ''),
    ]),
  )
  return elements(first(doc, 'cellXfs'), 'xf').map((el) => {
    const k = +el.getAttribute('numFmtId')
    const fmt = custom.get(k) || ''
    if (
      (k >= 14 && k <= 17) ||
      k === 22 ||
      (k >= 27 && k <= 31) ||
      (k >= 34 && k <= 36) ||
      (k >= 50 && k <= 58) ||
      /[yd]/i.test(fmt)
    )
      return 'date'
    return [9, 10].includes(k) || fmt.includes('%') ? 'percent' : ''
  })
}
function excelDate(num, is1904) {
  const d = Math.floor(num)
  if (!is1904 && d === 60) return '1900-02-29'
  const result = new Date(
    Date.UTC(is1904 ? 1904 : 1899, is1904 ? 0 : 11, is1904 ? 1 : d < 60 ? 31 : 30) +
      Math.round(num * 86400000),
  )
  if (!Number.isFinite(result.getTime())) return String(num)
  return result.toISOString().slice(0, num === d ? 10 : 19)
}
function columnIndex(ref) {
  let k = 0
  for (const s of ref.match(/^[A-Z]+/)?.[0] || '') k = k * 26 + (s.charCodeAt(0) - 64)
  return k - 1
}
function cellValue({ kind, raw, inline, format }, context, issues) {
  if (kind === 'inlineStr') return inline
  if (raw == null || raw === '') return undefined
  if (kind === 's') {
    const value = context.shared[Number(raw)]
    if (value == null) issues.errors++
    return value ?? ''
  }
  if (kind === 'b') return raw === '1' ? 'TRUE' : 'FALSE'
  if (kind === 'e') {
    issues.errors++
    return ''
  }
  if (kind === 'str' || kind === 'd') return raw
  const n = Number(raw),
    style = context.styles[format]
  if (!Number.isFinite(n)) return raw
  if (style === 'date') return excelDate(n, context.base1904)
  return style === 'percent' ? Number((n * 100).toPrecision(14)) + '%' : n
}
function warningsFor({ missing, calculated, errors, hidden }, t) {
  const warnings = []
  if (missing)
    warnings.push(
      t('Formulas without a saved result, treated as blank', '公式缺少缓存结果，按空白处理') +
        ' × ' +
        missing,
    )
  if (calculated)
    warnings.push(
      t('Saved formula values, not recalculated', '使用已保存的公式值，未重新计算') + ' × ' + calculated,
    )
  if (hidden) warnings.push(t('Hidden or filtered rows included', '含隐藏或被筛选的行') + ' × ' + hidden)
  if (errors) warnings.push(t('Invalid cells treated as blank', '错误单元格按空白处理') + ' × ' + errors)
  return warnings
}
function workbook(name, read, { t, makeTable }) {
  const book = read('xl/workbook.xml')
  const base1904 = ['1', 'true'].includes(first(book, 'workbookPr')?.getAttribute('date1904'))
  const links = related(read, 'xl', 'workbook')
  const shared = elements(read('xl/sharedStrings.xml', true), 'si').map(textOf)
  const styles = dates(read)
  const result = []
  let skipped = 0
  for (const sheet of elements(book, 'sheet')) {
    const tab = sheet.getAttribute('name')
    const file = links.get(relId(sheet))
    if (
      !file?.startsWith('xl/worksheets/') ||
      ['hidden', 'veryHidden'].includes(sheet.getAttribute('state'))
    ) {
      skipped++
      continue
    }
    const doc = read(file)
    const records = []
    const issues = { missing: 0, calculated: 0, hidden: 0, errors: 0 }
    const context = { shared, base1904, styles }
    const sheetData = first(doc, 'sheetData')
    for (const node of elements(sheetData, 'row')) {
      const cells = []
      let col = 0
      for (const cell of elements(node, 'c')) {
        const addr = cell.getAttribute('r')
        if (addr) col = columnIndex(addr)
        const kind = cell.getAttribute('t')
        const raw = first(cell, 'v')?.textContent
        if (first(cell, 'f')) {
          if (raw == null || raw === '') {
            issues.missing++
            col++
            continue
          }
          issues.calculated++
        }
        const v = cellValue(
          {
            kind,
            raw,
            inline: kind === 'inlineStr' ? textOf(cell) : '',
            format: +cell.getAttribute('s'),
          },
          context,
          issues,
        )
        if (v == null) {
          col++
          continue
        }
        requireThat(col >= 0 && col < limits.cols, t('Sheet exceeds 256 columns.', '工作表超过 256 列。'))
        cells[col++] = v
      }
      if (!cells.length) continue
      if (['true', '1'].includes(node.getAttribute('hidden'))) issues.hidden++
      const line = Number(node.getAttribute('r')) || records.length + 1
      requireThat(
        Number.isInteger(line) && line > (records.at(-1)?.line || 0),
        t('Incorrect row numbering.', '工作表行号异常。'),
      )
      records.push({ line, cells })
    }
    if (records.length < 2) {
      skipped++
      continue
    }
    const warnings = warningsFor(issues, t)
    if (first(doc, 'mergeCell'))
      warnings.push(t('Merged cells keep only the first value.', '合并单元格只保留首格值。'))
    result.push(makeTable(name, records, tab, warnings))
    requireThat(result.length <= limits.sources, t('Select up to 20 sheets.', '请保留 20 张以内的工作表。'))
  }
  requireThat(
    result.length,
    t('This workbook needs a visible sheet with a header and data.', '需要可见且有表头和数据的工作表。'),
  )
  if (skipped)
    result[0].warnings.push(t('Skipped hidden or empty sheets', '已跳过隐藏或空白工作表') + ' × ' + skipped)
  return result
}
export function openRange(name, bytes, { t, makeTable }) {
  const read = reader(bytes, t, true)
  const book = read('xl/workbook.xml')
  const links = related(read, 'xl', 'workbook')
  const sheets = elements(book, 'sheet')
    .filter((s) => !['hidden', 'veryHidden'].includes(s.getAttribute('state')))
    .map((s) => ({ tab: s.getAttribute('name'), file: links.get(relId(s)) }))
    .filter((s) => /^xl\/worksheets\/sheet\d+\.xml$/.test(s.file))
  requireThat(sheets.length, t('No visible worksheets.', '没有可见的工作表。'))
  const context = {
    base1904: ['1', 'true'].includes(first(book, 'workbookPr')?.getAttribute('date1904')),
    shared: elements(read('xl/sharedStrings.xml', true), 'si').map(textOf),
    styles: dates(read),
  }
  return {
    sheets: sheets.map((s) => s.tab),
    async take(i, range, status, signal) {
      const { tab, file } = sheets[i]
      const issues = { missing: 0, calculated: 0, errors: 0, hidden: 0 }
      const decode = (cell) => cellValue(cell, context, issues)
      const rows = await rowsInRange(bytes, file, range, { t, columnIndex, decode, issues, status, signal })
      const warnings = warningsFor(issues, t)
      const table = makeTable(name, rows, tab, warnings, range.header)
      table.range = { ...range }
      return table
    },
  }
}
function paragraphs(doc) {
  return elements(doc, 'p').map((p) =>
    [...p.getElementsByTagName('*')]
      .map((n) => {
        if (n.localName === 't') return n.textContent
        if (n.localName === 'tab') return '\t'
        if (['br', 'cr'].includes(n.localName)) return '\n'
        return ''
      })
      .join(''),
  )
}
export function read(name, bytes, ext, api) {
  const { t, makeText } = api
  const load = reader(bytes, t)
  if (ext === 'xlsx') return workbook(name, load, api)
  const warnings = [
    t('Body text only. Images, layout and notes are omitted.', '仅读取正文，不含图片、版式及备注。'),
  ]
  if (ext === 'docx') return [makeText(name, paragraphs(load('word/document.xml')), 'paragraph', warnings)]
  const links = related(load, 'ppt', 'presentation')
  const slides = elements(load('ppt/presentation.xml'), 'sldId').map((n) => {
    const path = links.get(relId(n))
    if (!path?.startsWith('ppt/slides/')) return ''
    return paragraphs(load(path)).join('\n')
  })
  return [makeText(name, slides, 'slide', warnings)]
}

// Append to an explicitly selected, self-contained workbook. Preserve the
// other ZIP members verbatim after decompression. No formula evaluation.
const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
function letters(value) {
  let out = ''
  for (let i = value + 1; i > 0; i = Math.floor((i - 1) / 26))
    out = String.fromCharCode(65 + ((i - 1) % 26)) + out
  return out
}
function serial(iso, base1904) {
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d\d:\d\d:\d\d)?$/.test(iso)) return
  if (iso === '1900-02-29' && !base1904) return 60
  const ms = Date.parse(iso + (iso.length === 10 ? 'T00:00:00Z' : 'Z'))
  if (!Number.isFinite(ms)) return
  const n = (ms - Date.UTC(base1904 ? 1904 : 1899, base1904 ? 0 : 11, base1904 ? 1 : 30)) / 86400000
  const result = !base1904 && n < 61 ? n - 1 : n
  if (result >= 0 && excelDate(result, base1904) === iso) return result
}
function hasData(c) {
  return !!first(c, 'f') || !!first(c, 'v')?.textContent || !!first(c, 'is')?.textContent
}
export function openCopy(bytes, t) {
  const fail = t(
    'Choose a plain XLSX without macros, external links or embedded objects.',
    '请选择不含宏、外部链接或嵌入对象的普通 XLSX。',
  )
  const size = t('This template exceeds the workbook limit.', '此模板超过工作簿上限。')
  const invalid = t(
    'Unsupported workbook layout. Use a simple data sheet.',
    '工作簿结构不支持，请选择普通数据表。',
  )
  let total = 0
  const names = new Set()
  const entries = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      requireThat(
        /^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:app|core|custom)\.xml|xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|theme\/theme\d+\.xml|worksheets\/(?:sheet\d+\.xml|_rels\/sheet\d+\.xml\.rels)|printerSettings\/printerSettings\d+\.bin))$/.test(
          name,
        ) && !names.has(name),
        fail,
      )
      names.add(name)
      total += originalSize
      requireThat(names.size <= 500 && total <= limits.archive, size)
      return true
    },
  })
  const parse = (name, optional = false) => {
    if (!entries[name] && optional) return null
    requireThat(entries[name], invalid)
    const s = strFromU8(entries[name])
    requireThat(!/<!DOCTYPE|<!ENTITY/i.test(s), invalid)
    const doc = new DOMParser().parseFromString(s, 'application/xml')
    requireThat(!first(doc, 'parsererror'), invalid)
    return doc
  }
  for (const name of names)
    if (name.endsWith('.rels')) {
      for (const link of elements(parse(name), 'Relationship')) {
        const dst = link.getAttribute('Target') || ''
        requireThat(
          (link.getAttribute('TargetMode') || 'Internal') === 'Internal' &&
            !/^[a-z][a-z0-9+.-]*:|^[/\\]{2}|\\/i.test(dst),
          fail,
        )
      }
    }
  requireThat(
    !/macroEnabled|vbaProject|externalLink|oleObject|activeX/i.test(
      strFromU8(entries['[Content_Types].xml'] || new Uint8Array()),
    ),
    fail,
  )
  const book = parse('xl/workbook.xml')
  requireThat(
    !first(book, 'workbookProtection')?.attributes.length && !first(book, 'externalReferences'),
    invalid,
  )
  const base1904 = ['1', 'true'].includes(first(book, 'workbookPr')?.getAttribute('date1904'))
  const links = related(parse, 'xl', 'workbook'),
    dateStyles = dates(parse)
  const shared = elements(parse('xl/sharedStrings.xml', true), 'si').map(textOf)
  const sheetList = elements(book, 'sheet').filter(
    (s) => !['hidden', 'veryHidden'].includes(s.getAttribute('state')),
  )
  requireThat(sheetList.length > 0 && sheetList.length <= limits.sources, size)
  const paths = new Set()
  function inspect(sheet) {
    const path = links.get(relId(sheet)),
      name = sheet.getAttribute('name')
    requireThat(/^xl\/worksheets\/sheet\d+\.xml$/.test(path) && !paths.has(path), invalid)
    paths.add(path)
    const doc = parse(path)
    const area = first(doc, 'sheetData')
    requireThat(area?.namespaceURI === spreadsheet, invalid)
    let last = 0,
      width = 0,
      head = 0,
      order = 0
    const labels = [],
      booleans = new Set()
    const blocked = !!(
      first(doc, 'sheetProtection') ||
      first(doc, 'mergeCell') ||
      first(doc, 'tableParts') ||
      first(doc, 'autoFilter')
    )
    const rows = elements(area, 'row')
    const seed = []
    for (const row of rows) {
      const n = Number(row.getAttribute('r'))
      requireThat(n > order && Number.isInteger(n) && n <= 1048576, invalid)
      order = n
      const cells = elements(row, 'c')
      const populated = cells.some(hasData)
      if (populated) {
        last = n
        if (!head) head = n
      }
      for (const cell of cells) {
        const ref = cell.getAttribute('r') || ''
        const i = columnIndex(ref)
        requireThat(i >= 0 && i < limits.cols && ref === letters(i) + n, invalid)
        const kind = cell.getAttribute('t')
        width = Math.max(width, i + 1)
        if (kind === 'b') booleans.add(i)
        if (n === head) {
          const value = first(cell, 'v')?.textContent || ''
          labels[i] = kind === 'inlineStr' ? textOf(cell) : kind === 's' ? (shared[+value] ?? '') : value
        }
        const style = cell.getAttribute('s')
        if (style && (dateStyles[+style] || !populated)) seed[i] = style
      }
    }
    return { path, doc, area, rows, name, last, width, labels, booleans, blocked, seed }
  }
  const sheets = sheetList.map(inspect)
  const tabs = sheets.map(({ name, last, width, labels, blocked }) => ({
    name,
    last,
    width,
    labels: Array.from({ length: width }, (_, i) => labels[i] || ''),
    blocked,
  }))
  function append(sheet, matrix) {
    const { doc, area, last, width, seed, booleans } = sheet
    requireThat(!sheet.blocked && matrix.length && last + matrix.length <= 1048576, invalid)
    const newWidth = matrix[0].length
    requireThat(newWidth && newWidth <= limits.cols && newWidth * matrix.length <= 100000, size)
    const create = (tag) => doc.createElementNS(spreadsheet, tag)
    const emptyRows = new Map(
      sheet.rows
        .filter((row) => Number(row.getAttribute('r')) > last)
        .map((row) => [+row.getAttribute('r'), row]),
    )
    const anchors = [...emptyRows.values()]
    let cursor = 0
    for (const [k, values] of matrix.entries()) {
      const n = k + 1 + last
      requireThat(values.length === newWidth, invalid)
      const prior = emptyRows.get(n)
      const row = prior || create('row')
      if (!prior) {
        row.setAttribute('r', String(n))
        area.insertBefore(row, anchors[cursor] || null)
      } else cursor++
      const blanks = elements(row, 'c')
      const prev = new Map(blanks.map((cell) => [columnIndex(cell.getAttribute('r')), cell]))
      requireThat(!blanks.some(hasData), invalid)
      const extra = blanks.find((cell) => columnIndex(cell.getAttribute('r')) >= newWidth) || null
      for (const cell of blanks) if (columnIndex(cell.getAttribute('r')) < newWidth) cell.remove()
      for (let j = 0; j < values.length; j++) {
        let value = values[j]
        const cell = prev.get(j) || create('c')
        const style = cell.getAttribute('s') || seed[j]
        if ((value === '' || value == null) && !prev.has(j)) continue
        row.insertBefore(cell, extra)
        cell.setAttribute('r', letters(j) + n)
        if (style) cell.setAttribute('s', style)
        if (value === '' || value == null) continue
        cell.replaceChildren()
        const asDate = style && dateStyles[+style] === 'date' ? serial(String(value), base1904) : undefined
        if (asDate !== undefined) value = asDate
        const bool = booleans.has(j) && ['TRUE', 'FALSE'].includes(value)
        if (typeof value === 'number' || bool) {
          cell.setAttribute('t', bool ? 'b' : 'n')
          const v = create('v')
          v.textContent = bool ? (value === 'TRUE' ? '1' : '0') : String(value)
          cell.append(v)
        } else {
          const string = String(value)
          requireThat(string.length <= 32767, size)
          cell.setAttribute('t', 'inlineStr')
          const span = create('is'),
            v = create('t')
          v.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve')
          v.textContent = string
          span.append(v)
          cell.append(span)
        }
      }
    }
    const dimension = first(doc, 'dimension')
    const end = Math.max(last + matrix.length, +sheet.rows.at(-1)?.getAttribute('r') || 0)
    dimension?.setAttribute('ref', 'A1:' + letters(Math.max(width, newWidth) - 1) + end)
    return strToU8(new XMLSerializer().serializeToString(doc))
  }
  let used = false
  function write(plans) {
    requireThat(
      !used && plans.length && new Set(plans.map((v) => v.tab)).size === plans.length,
      t('Choose a different target sheet for each result.', '请为不同结果指定不同的工作表。'),
    )
    used = true
    const out = { ...entries }
    for (const plan of plans) {
      const sheet = sheets[plan.tab]
      requireThat(
        sheet && (!plan.emptyOnly || !sheet.last),
        t(
          'Choose an empty sheet. Existing rows will not be overwritten.',
          '请选择空白工作表，已有记录不会被覆盖。',
        ),
      )
      out[sheet.path] = append(sheet, plan.matrix)
    }
    requireThat(Object.values(out).reduce((sum, v) => sum + v.length, 0) <= limits.archive, size)
    return new Blob([zipSync(out, { level: 4 })], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
  }
  return { tabs, write }
}
