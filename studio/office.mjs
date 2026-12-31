// Read text and cell values only. Never resolve a reference outside the selected ZIP.
import { unzipSync, strFromU8 } from 'fflate'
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
function reader(bytes, t) {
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
        if (!xmlPath.test(name)) return false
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
    let missing = 0,
      calculated = 0,
      hidden = 0,
      errors = 0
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
            missing++
            col++
            continue
          }
          calculated++
        }
        let v
        if (kind === 'inlineStr') v = textOf(cell)
        else if (raw == null || raw === '') {
          col++
          continue
        } else if (kind === 's') v = shared[Number(raw)] ?? ''
        else if (kind === 'b') v = raw === '1' ? 'TRUE' : 'FALSE'
        else if (kind === 'e') {
          v = ''
          errors++
        } else if (kind === 'str' || kind === 'd') v = raw
        else {
          const n = Number(raw),
            style = styles[+cell.getAttribute('s')]
          v = !Number.isFinite(n)
            ? raw
            : style === 'date'
              ? excelDate(n, base1904)
              : style === 'percent'
                ? Number((n * 100).toPrecision(14)) + '%'
                : n
        }
        requireThat(col >= 0 && col < limits.cols, t('Sheet exceeds 256 columns.', '工作表超过 256 列。'))
        cells[col++] = v
      }
      if (!cells.length) continue
      if (['true', '1'].includes(node.getAttribute('hidden'))) hidden++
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
    if (errors)
      warnings.push(t('Excel error values treated as blank', '错误单元格按空白处理') + ' × ' + errors)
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
