import { palette } from './categories.mjs'
import { fixedPattern, fixedValue, sheetFormat } from './precision.mjs'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'
import writeXlsxFile from 'write-excel-file/universal-single-thread'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  HeadingLevel,
  AlignmentType,
  Footer,
  PageNumber,
  Header,
  TableLayoutType,
} from 'docx'
import PptxGenJS from 'pptxgenjs'

const navy = '122943',
  deep = '0E2036',
  blue = '2058D6',
  muted = '536780',
  paper = 'F0F5FC',
  line = 'DAE4F1'
const width = (s) => Array.from(String(s)).reduce((n, c) => n + (c.codePointAt(0) > 255 ? 2 : 1), 0)
const short = (s, n) => {
  let len = 0,
    out = ''
  if (width(s) <= n) return String(s)
  for (const c of String(s)) {
    len += width(c)
    if (len > n - 2) break
    out += c
  }
  return out + '…'
}
const number = (x, pct, decimals) =>
  decimals != null
    ? fixedValue(x, pct, decimals)
    : new Intl.NumberFormat('en-US', {
        maximumFractionDigits: pct ? 2 : 5,
        ...(pct ? { style: 'percent' } : {}),
      }).format(x)
const text = (v) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
const local = (doc, en, cn) => (doc.language === 'zh' ? cn : en)
const fonts = (cn) => (cn ? 'Microsoft YaHei' : 'Aptos')
async function workbook(doc) {
  const names = new Set()
  const font = fonts(doc.language === 'zh')
  let cells = 0
  const tables = doc.sheets.map((sheet) => {
    const title = sheet.name.replace(/[:*?\\/\[\]]/g, ' ').slice(0, 31)
    if (names.has(title)) throw Error('Duplicate worksheet')
    names.add(title)
    const columns = sheet.header.map((h, i) => ({
      width: Math.min(100, Math.max(sheet.widths?.[i] || 17, Math.min(55, width(h) + 5))),
    }))
    cells += (sheet.rows.length + 1) * columns.length
    if (cells > 1100000)
      throw Error(
        local(doc, 'Export fewer reports or omit source rows.', '请减少分析页数量，或取消附带原始行。'),
      )
    const marked = new Set(sheet.highlight || [])
    const data = [
      sheet.header.map((h) => ({
        value: text(h),
        fontFamily: font,
        fontWeight: 'bold',
        backgroundColor: '#' + navy,
        textColor: '#FFFFFF',
        height: 30,
        alignVertical: 'center',
        wrap: true,
      })),
    ]
    for (let i = 0; i < sheet.rows.length; i++) {
      const row = sheet.rows[i]
      const height = Math.min(
        330,
        Math.max(
          23,
          ...row.map((v, j) =>
            typeof v === 'string'
              ? 18 * (Math.ceil(width(v) / Math.max(4, columns[j].width - 4)) + v.split('\n').length - 1) + 4
              : 0,
          ),
        ),
      )
      data.push(
        row.map((v, j) => {
          const value = typeof v === 'number' ? v : text(v)
          if (typeof value === 'string' && value.length > 32767)
            throw Error(
              local(
                doc,
                'A cell is too long for Excel. Export Markdown instead.',
                '单元格超出 Excel 长度限制，请导出 Markdown。',
              ),
            )
          const formula = sheet.formula?.[String.fromCharCode(65 + j) + (i + 2)]
          const { percent, places } = sheetFormat(sheet, i, j)
          return {
            value,
            ...(formula ? { formula } : {}),
            type: typeof value === 'number' ? Number : String,
            fontFamily: font,
            fontSize: 11,
            textColor: '#' + (j === 0 ? navy : deep),
            backgroundColor: marked.has(i) ? '#D8F4E9' : i % 2 ? '#' + paper : '#FFFFFF',
            ...(marked.has(i) ? { fontWeight: 'bold' } : {}),
            alignVertical: 'center',
            height,
            ...(typeof value === 'number'
              ? {
                  align: 'right',
                  format:
                    places != null
                      ? fixedPattern(percent, places)
                      : percent
                        ? '0.00%'
                        : sheet.moneyRows?.includes(i)
                          ? '#,##0.00##'
                          : Number.isInteger(v)
                            ? '#,##0'
                            : '#,##0.00####',
                }
              : { wrap: true }),
          }
        }),
      )
    }
    return {
      data,
      columns,
      sheet: title,
      stickyRowsCount: 1,
      showGridLines: false,
      autoFilter:
        sheet.rows.length > 0
          ? { from: { row: 1, column: 1 }, to: { row: data.length, column: columns.length } }
          : false,
    }
  })
  // Some readers expect a named Normal style even with complete per-cell styles.
  const bytes = new Uint8Array(await writeXlsxFile(tables).toArrayBuffer())
  const files = unzipSync(bytes)
  const styles = strFromU8(files['xl/styles.xml'])
  if (!styles.includes('<cellStyleXfs') && !styles.includes('<cellStyles')) {
    const named = styles
      .replace(
        '<cellXfs ',
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs ',
      )
      .replace(
        '</cellXfs>',
        '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
      )
    files['xl/styles.xml'] = strToU8(named)
  }
  return new Blob([zipSync(files, { level: 4 })], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
function word(doc) {
  const font = { ascii: 'Aptos', hAnsi: 'Aptos', eastAsia: 'Microsoft YaHei', cs: 'Arial' }
  const run = (s, size = 22, color = navy, bold = false) =>
    new TextRun({ text: text(s), font, size, color, bold })
  const p = (s, opts = {}) =>
    new Paragraph({
      spacing: { after: opts.after ?? 120, before: opts.before || 0, line: opts.line || 330 },
      keepNext: !!opts.keep,
      ...(opts.heading ? { heading: opts.heading } : {}),
      children: String(s)
        .split('\n')
        .flatMap((v, i) => [
          ...(i ? [new TextRun({ break: 1 })] : []),
          run(v, opts.size, opts.color, opts.bold),
        ]),
    })
  const caption = (s) => p(s, { size: 18, color: muted, line: 270, after: 125 })
  const h = (s) =>
    p(s, {
      size: 30,
      bold: true,
      before: 270,
      after: 110,
      line: 400,
      keep: true,
      heading: HeadingLevel.HEADING_1,
    })
  const border = { style: BorderStyle.SINGLE, size: 4, color: line },
    none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  function grid(headers, rows) {
    const colSizes =
      headers.length === 5
        ? [3220, 1260, 1510, 1160, 2050]
        : headers.length === 4
          ? [3670, 1300, 1000, 3230]
          : [3800, 3050, 2350]
    const tr = (values, i) =>
      new TableRow({
        tableHeader: i === -1,
        cantSplit: values.every((s) => width(s) < 400),
        children: values.map(
          (v, j) =>
            new TableCell({
              width: { size: colSizes[j], type: WidthType.DXA },
              shading: { fill: i === -1 ? navy : i % 2 === 1 ? paper : 'FFFFFF' },
              children: [
                new Paragraph({
                  alignment: typeof v === 'number' ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  spacing: { before: 36, after: 36, line: 265 },
                  children: [run(v, 19, i === -1 ? 'FFFFFF' : navy, i === -1)],
                }),
              ],
            }),
        ),
      })
    return new Table({
      width: { type: WidthType.DXA, size: 9200 },
      columnWidths: colSizes,
      layout: TableLayoutType.FIXED,
      margins: { top: 52, bottom: 52, left: 92, right: 92 },
      borders: {
        top: none,
        bottom: border,
        left: none,
        right: none,
        insideHorizontal: border,
        insideVertical: none,
      },
      rows: [tr(headers, -1), ...rows.map(tr)],
    })
  }
  const children = [
    ...(doc.finished ? [] : [p(doc.kind, { size: 20, color: blue, bold: true, keep: true })]),
    p(doc.title, {
      size: doc.finished ? 38 : 48,
      bold: true,
      line: doc.finished ? 500 : 650,
      heading: HeadingLevel.TITLE,
      keep: true,
    }),
  ]
  if (doc.headline) children.push(p(doc.headline, { size: 25, color: blue, bold: true, keep: true }))
  if (doc.goal) children.push(p(doc.goal, { size: 22, color: muted, after: 260 }))
  for (const s of doc.sections) {
    if (s.heading) children.push(h(s.heading))
    if (s.headline) children.push(p(s.headline, { size: 26, bold: true, color: blue, line: 390, keep: true }))
    if (s.total) children.push(p(s.total, { size: 21, bold: true, keep: true }))
    if (s.description) children.push(caption(s.description))
    if (s.items) {
      for (const i of s.items) {
        const head = doc.finished && /^#{1,3}\s+(.+)/.exec(i.text)
        children.push(
          head
            ? p(head[1], {
                size: 25,
                color: blue,
                bold: true,
                before: 90,
                after: 54,
                keep: true,
                heading: HeadingLevel.HEADING_2,
              })
            : p(i.text, { keep: !!i.source, ...(doc.finished ? { line: 290, after: 88 } : {}) }),
        )
        if (i.source) children.push(caption(i.source))
      }
    } else {
      if (s.rows.length > 3000)
        throw Error(
          local(
            doc,
            'Word exports up to 3,000 rows per table. Use XLSX for larger tables.',
            'Word 每张表支持 3,000 行，请改用 XLSX 导出大表。',
          ),
        )
      children.push(
        grid(
          s.heads,
          s.kind === 'groups'
            ? s.rows.map(([k, v, ...rest]) => [
                k,
                (s.perc || s.decimals != null) && typeof v === 'number' ? number(v, s.perc, s.decimals) : v,
                ...rest,
              ])
            : s.rows,
        ),
      )
    }
    if (s.source) children.push(caption(s.source))
  }
  if (doc.sources.length)
    children.push(
      h(local(doc, 'Source register', '材料目录')),
      grid(local(doc, ['Source', 'Unit', 'Count', 'Notes'], ['材料', '单位', '数量', '说明']), doc.sources),
    )
  const instance = new Document({
    creator: 'Arcbolt',
    title: doc.title,
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1280, bottom: 1200, left: 1353, right: 1353, header: 650, footer: 600 },
          },
        },
        headers: doc.finished
          ? {}
          : {
              default: new Header({
                children: [p('ARCBOLT     /     ' + doc.kind, { size: 16, color: blue, bold: true })],
              }),
            },
        footers: doc.finished
          ? {}
          : {
              default: new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      run(short(doc.title, 65) + '     /     ', 16, muted),
                      new TextRun({ children: [PageNumber.CURRENT], size: 16, color: muted }),
                    ],
                  }),
                ],
              }),
            },
        children,
      },
    ],
  })
  return Packer.toBlob(instance)
}
// Estimate CJK and Latin line widths separately from the Office font renderer.
// Preserve full text in notes and avoid stranding a last item on its own page.
function chunksForSlide(items, columns = 71, cap = 4) {
  const chunks = []
  for (const item of items) {
    let part = '',
      line = 0,
      lines = 1
    for (const c of text(item.text)) {
      const w = width(c)
      if (c === '\n' || line + w > columns) {
        if (lines >= cap) {
          chunks.push({ ...item, text: part, lines })
          part = ''
          lines = 1
        } else lines++
        line = 0
      }
      if (c === '\n' && !part) continue
      part += c
      if (c !== '\n') line += w
    }
    if (part) chunks.push({ ...item, text: part, lines })
  }
  return chunks
}
function flowPages(chunks, mail) {
  const pages = []
  for (const entry of chunks) {
    const height = (mail ? 0.21 : 0.43) + entry.lines * (mail ? 0.316 : 0.326) + (entry.source ? 0.32 : 0)
    let prev = pages.at(-1)
    if (!prev || prev.height + height > 4.62) {
      prev = { height: 0, items: [] }
      pages.push(prev)
    }
    prev.items.push({ ...entry, height })
    prev.height += height
  }
  for (let i = 1; i < pages.length; i++) {
    const page = pages[i],
      before = pages[i - 1],
      candidate = before.items.at(-1)
    if (page.items.length === 1 && before.items.length >= 3 && page.height + candidate.height <= 4.62) {
      page.items.unshift(before.items.pop())
      page.height += candidate.height
      before.height -= candidate.height
    }
  }
  return pages
}
function chartFormat(rows, percent, decimals) {
  if (decimals != null) return fixedPattern(percent, decimals)
  const values = rows.map((r) => r[1]).filter(Number.isFinite)
  if (percent) return values.some((v) => v !== 0 && Math.abs(v) < 0.00005) ? '0.00E+00' : '0.00%'
  if (values.every(Number.isInteger)) return '#,##0'
  if (values.some((v) => v !== 0 && Math.abs(v) < 0.00001)) return '0.00E+00'
  return values.some((v) => Math.abs(v * 100 - Math.round(v * 100)) > 1e-7) ? '#,##0.00###' : '#,##0.00'
}
function present(doc) {
  const deck = new PptxGenJS(),
    cn = doc.language === 'zh',
    font = fonts(cn)
  deck.layout = 'LAYOUT_WIDE'
  deck.author = 'Arcbolt'
  deck.title = doc.title
  deck.subject = doc.kind
  deck.theme = { headFontFace: font, bodyFontFace: font, lang: cn ? 'zh-CN' : 'en-US' }
  const W = 13.333
  let numberOfSlides = 0
  function box(slide, body, x, y, w, h, size, color = navy, bold = false, align = 'left') {
    slide.addText(text(body), {
      x,
      y,
      w,
      h,
      fontFace: font,
      fontSize: size,
      bold,
      color,
      align,
      margin: 0,
      valign: 'middle',
      wrap: true,
      fit: 'shrink',
      paraSpaceAfter: 0,
      breakLine: false,
    })
  }
  function rect(slide, x, y, w, h, color, alpha = 0) {
    slide.addShape(deck.ShapeType.rect, {
      x,
      y,
      w,
      h,
      line: { transparency: 100 },
      fill: { color, transparency: alpha },
    })
  }
  const newSlide = (title, category, detail = '') => {
    if (++numberOfSlides > 120)
      throw Error(
        local(
          doc,
          'This deck exceeds 120 slides. Narrow the selection or use Word.',
          '此汇报超过 120 页，请缩小范围或使用 Word。',
        ),
      )
    const s = deck.addSlide()
    s.background = { color: 'F9FBFE' }
    rect(s, 0.67, 0.49, 0.34, 0.08, blue)
    box(s, short(category || doc.kind, 96), 1.16, 0.32, 11.2, 0.4, 11, blue, true)
    box(s, title, 0.67, 0.91, 12, 0.72, 28, navy, true)
    rect(s, 0.67, 6.76, 12, 0.013, line)
    box(s, short(detail || doc.title, 132), 0.67, 6.87, 11.15, 0.29, 10, muted)
    box(s, String(numberOfSlides).padStart(2, '0'), 11.9, 6.85, 0.7, 0.3, 11, blue, true, 'right')
    return s
  }
  const cover = deck.addSlide()
  numberOfSlides++
  cover.background = { color: deep }
  for (let i = 0; i < 7; i++)
    cover.addShape(deck.ShapeType.parallelogram, {
      x: 9.01 + i * 0.32,
      y: 1.45 + i * 0.52,
      w: 2.31,
      h: 0.35,
      rotate: 306,
      line: { transparency: 100 },
      fill: { color: i === 2 ? '86E9F3' : '4875FA', transparency: Math.abs(i - 2) * 17 },
    })
  box(cover, (doc.finished ? '' : 'ARCBOLT    /    ') + doc.kind, 0.8, 0.69, 10, 0.48, 15, '8DB9FF', true)
  box(cover, doc.title, 0.77, 1.92, 8.2, 2.1, 40, 'FFFFFF', true)
  const chart = doc.sections.find((s) => s.headline)
  const summary =
    doc.headline ||
    doc.sections[0]?.items?.[0]?.text ||
    (chart ? chart.total + '\n' + chart.headline : '') ||
    doc.sections[0]?.description ||
    doc.goal
  box(cover, short(doc.goal || summary || doc.kind, 132), 0.8, 4.3, 8, 1.28, 19, 'CBDAF5')
  if (doc.sources.length)
    box(
      cover,
      local(doc, 'Prepared from ', '基于 ') + doc.sources.length + local(doc, ' sources', ' 份材料整理'),
      0.8,
      6.51,
      8,
      0.34,
      12,
      'B6CAE9',
    )
  cover.addNotes([doc.goal || doc.title])
  for (const s of doc.sections) {
    if (s.kind === 'groups') {
      const pie = s.chart === 'pie',
        linear = s.chart === 'trend'
      const slide = newSlide(
        pie || linear ? s.heading : s.headline,
        pie || linear ? doc.kind : s.heading,
        s.source,
      )
      box(slide, s.total, 0.7, 1.79, 6.8, 0.46, 16, blue, true)
      box(slide, s.description, 7.6, 1.8, 5, 0.43, 12, muted, false, 'right')
      const rows = pie || linear ? s.rows : s.rows.slice(0, 8)
      const format = chartFormat(rows, s.perc, s.decimals)
      if (rows.some((r) => typeof r[1] !== 'number') || (s.heads.length > 3 && !linear)) {
        // A chart would turn an unavailable value into a bar of height zero.
        const table = [
          s.heads,
          ...rows.map(([group, value, ...rest]) => [
            group,
            typeof value === 'number' ? number(value, s.perc, s.decimals) : value,
            ...rest,
          ]),
        ]
        slide.addTable(
          table.map((row, i) =>
            row.map((v, j) => ({
              text: short(v, j === 0 ? 35 : j === 1 ? 32 : 18),
              options: {
                bold: !i || j === 1,
                align: j ? 'right' : 'left',
                color: !i ? 'FFFFFF' : j === 1 ? blue : navy,
                fill: { color: !i ? navy : i % 2 ? 'FFFFFF' : paper },
              },
            })),
          ),
          {
            x: 0.7,
            y: 2.4,
            w: 11.93,
            h: Math.min(3.8, table.length * 0.58),
            colW: s.heads.length === 5 ? [3.35, 3.12, 1.46, 2, 2] : [4.9, 4.6, 2.43],
            rowH: Math.min(0.58, 3.8 / table.length),
            autoPage: false,
            margin: [0.02, 0.1, 0.02, 0.1],
            border: { type: 'none', pt: 0, color: 'FFFFFF' },
            valign: 'middle',
            fontFace: font,
            fontSize: 12,
            paraSpaceAfter: 0,
            paraSpaceBefore: 0,
          },
        )
      } else if (pie && rows.length) {
        const data = [s.heads[0], s.heads[1], local(doc, 'Share', '占比')]
        const table = [
          data,
          ...rows.map(([label, value]) => [
            label,
            number(value, s.perc, s.decimals),
            new Intl.NumberFormat('en-US', {
              style: 'percent',
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(value / s.totalValue),
          ]),
        ]
        const color = (i) => palette[i].toUpperCase()
        const rowH = Math.min(0.58, 3.91 / table.length)
        const top = 2.45 + (3.91 - table.length * rowH) / 2
        const lineProps = { type: 'none', pt: 0, color: 'FFFFFF' }
        slide.addTable(
          table.map((row, i) =>
            row.map((v, j) => ({
              text: short(v, j === 0 ? 38 : 20),
              options: {
                color: !i ? 'FFFFFF' : navy,
                bold: !i || j > 0,
                align: j ? 'right' : 'left',
                fill: { color: !i ? navy : i % 2 ? 'FFFFFF' : paper },
                border: [
                  lineProps,
                  lineProps,
                  lineProps,
                  i && j === 0 ? { type: 'solid', pt: 5, color: color(i - 1) } : lineProps,
                ],
              },
            })),
          ),
          {
            x: 0.73,
            y: top,
            w: 7.09,
            h: table.length * rowH,
            colW: [3.87, 2.02, 1.2],
            rowH,
            margin: [0.018, 0.1, 0.018, 0.1],
            fontFace: font,
            fontSize: rows.length > 8 ? 11.5 : 14,
            autoPage: false,
            paraSpaceAfter: 0,
            paraSpaceBefore: 0,
            valign: 'middle',
          },
        )
        slide.addChart(
          deck.ChartType.pie,
          [{ name: s.heads[1], labels: rows.map((r) => r[0]), values: rows.map((r) => r[1]) }],
          {
            x: 8.1,
            y: 2.26,
            w: 4.37,
            h: 4.16,
            showLegend: false,
            showTitle: false,
            showValue: false,
            showPercent: rows.length <= 5,
            showCatName: false,
            dataLabelPosition: 'bestFit',
            dataLabelFormatCode: '0.00%',
            dataLabelColor: 'FFFFFF',
            dataLabelFormatFontFace: font,
            dataLabelFormatFontSize: 12,
            chartColors: rows.map((_, i) => color(i)),
            showBorder: false,
            dataBorder: { pt: 1, color: 'FFFFFF' },
            firstSliceAng: 270,
          },
        )
      } else if (linear && rows.length) {
        slide.addChart(
          deck.ChartType.line,
          [{ name: s.heads[1], labels: rows.map((r) => short(r[0], 20)), values: rows.map((r) => r[1]) }],
          {
            x: 0.65,
            y: 2.39,
            w: 11.93,
            h: 3.96,
            showValue: rows.length <= 10,
            chartColors: [blue],
            showLegend: false,
            showTitle: false,
            lineSize: 2,
            lineDataSymbol: 'circle',
            lineDataSymbolSize: 5,
            catAxisLabelFontSize: 11,
            catAxisLabelColor: navy,
            valGridLine: { color: line, size: 0.5 },
            valAxisLabelFontSize: 10,
            valAxisLabelColor: muted,
            valAxisLabelFormatCode: format,
            dataLabelPosition: 't',
            dataLabelFormatCode: format,
            catAxisLineShow: false,
            valAxisLineShow: false,
          },
        )
      } else if (rows.length) {
        slide.addChart(
          deck.ChartType.bar,
          [{ name: s.heads[1], labels: rows.map((r) => short(r[0], 27)), values: rows.map((r) => r[1]) }],
          {
            x: 0.58,
            y: 2.46,
            w: 12,
            h: 3.86,
            barDir: 'bar',
            barGrouping: 'clustered',
            catAxisLabelPos: 'low',
            ...(rows.every((r) => r[1] >= 0) ? { valAxisMinVal: 0 } : {}),
            ...(rows.every((r) => r[1] <= 0) && rows.some((r) => r[1] < 0) ? { valAxisMaxVal: 0 } : {}),
            catAxisOrientation: 'maxMin',
            showValue: true,
            chartColors: [blue],
            showLegend: false,
            showTitle: false,
            showCatName: false,
            catAxisLabelFontFace: font,
            catAxisLabelFontSize: 12,
            catAxisLabelColor: navy,
            valAxisLabelFontSize: 10,
            valAxisLabelColor: muted,
            dataLabelPosition: 'outEnd',
            dataLabelColor: navy,
            dataLabelFormatCode: format,
            valAxisLabelFormatCode: format,
            showCatAxisTitle: false,
            showValAxisTitle: false,
            valGridLine: { color: line, size: 0.5 },
            showBorder: false,
            showMarker: false,
            catAxisLineShow: false,
            valAxisLineShow: false,
          },
        )
      }
      if (s.rows.length > rows.length)
        box(
          slide,
          local(doc, 'Showing the first 8 of ', '只展示前 8 组，共 ') +
            s.rows.length +
            local(doc, ' groups in the current order.', ' 组，顺序同报告。'),
          0.74,
          6.31,
          11,
          0.26,
          10,
          muted,
        )
      slide.addNotes([s.source, s.description, ...rows.map((r) => r.join('  /  '))])
    } else if (s.kind === 'actions') {
      for (let i = 0; i < s.rows.length; i += 5) {
        const slide = newSlide(s.heading, doc.kind, s.description)
        const rows = s.rows.slice(i, i + 5)
        const widths = [6.14, 1.7, 2.25, 1.3]
        const xs = [0.76, 7.3, 9.1, 11.4]
        rect(slide, 0.67, 1.92, 12, 0.52, navy)
        s.heads.slice(0, 4).forEach((v, j) => box(slide, v, xs[j], 1.97, widths[j], 0.36, 12, 'FFFFFF', true))
        rows.forEach((row, j) => {
          const top = 2.44 + j * 0.817
          rect(slide, 0.67, top, 12, 0.812, j % 2 === 0 ? 'FFFFFF' : paper)
          for (let k = 0; k < 4; k++)
            box(slide, row[k] || '—', xs[k], top + 0.055, widths[k], 0.69, 14, k === 3 ? blue : navy, k === 3)
        })
        slide.addNotes(rows.map((r) => r.join('  /  ')))
      }
    } else {
      const mail = !!s.mail
      const chunks = chunksForSlide(s.items, mail ? 85 : 70)
      let n = 0
      for (const page of flowPages(chunks, mail)) {
        const slide = newSlide(s.heading || doc.title, doc.kind)
        const { items } = page
        let y = 1.95
        const extra = mail ? 0 : Math.min(0.4, (4.6 - page.height) / items.length)
        items.forEach((item, k) => {
          const h = item.height + extra
          const x = mail ? 0.78 : 1.54
          if (!mail) box(slide, String(++n).padStart(2, '0'), 0.7, y + 0.02, 0.6, 0.43, 15, blue, true)
          const bodyH = h - (mail ? 0.08 : 0.22) - (item.source ? 0.32 : 0)
          box(
            slide,
            item.text,
            x,
            y,
            12.47 - x,
            bodyH,
            mail ? 16 : 18,
            mail && k === 0 ? blue : navy,
            mail && k === 0,
          )
          if (item.source) box(slide, short(item.source, 120), x, y + bodyH, 12.47 - x, 0.27, 10, muted)
          if (!mail && k !== items.length - 1) rect(slide, x, y + h - 0.096, 12.47 - x, 0.012, line)
          y += h
        })
        slide.addNotes(items.map((m) => [m.text, m.source].filter(Boolean).join('\n')))
      }
    }
  }
  for (let i = 0; i < doc.sources.length; i += 6) {
    const s = newSlide(local(doc, 'Sources', '材料来源'), doc.kind)
    const entries = doc.sources.slice(i, i + 6)
    entries.forEach(([name, unit, n, note], k) => {
      const top = 1.96 + k * 0.77
      box(s, name, 0.72, top, 8.7, 0.46, 16, navy, true)
      box(s, unit + '   ' + number(n), 9.7, top, 2.8, 0.46, 14, blue, true, 'right')
      if (note) box(s, short(note, 125), 0.72, top + 0.47, 11.8, 0.24, 10, muted)
    })
    s.addNotes(entries.map((r) => r.join('  /  ')))
  }
  return deck.write({ outputType: 'blob', compression: true })
}
export async function create(format, doc) {
  if (format === 'xlsx') return workbook(doc)
  if (format === 'docx') return word(doc)
  if (format === 'pptx') return present(doc)
  throw Error('Unsupported export')
}
