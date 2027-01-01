import { attachedRows } from './row-attachment.mjs'
import { scopeNote } from './table-plan.mjs'
import { zipSync } from 'fflate'
import { newSheets } from './review-export.mjs'
import { editLog } from './adjustments.mjs'
import {
  rangeInfo,
  locationLabel,
  t,
  fmt,
  tidy,
  cleanFileName,
  refLabel,
  titleFor,
  displayName,
  requireThat,
} from './common.mjs'
import { documents } from './findings.mjs'
import { decisionNotes, followUp } from './meeting.mjs'
import { combined, combinedHeadline } from './combined.mjs'
import { statusNames, renderValue, showMeasure, showFraction } from './analysis.mjs'
import { calculate, citeParts, serialize, readSnapshot } from './report.mjs'
import { loadFeature } from './inputs.mjs'

export function citedNames(report) {
  const ids = new Set([
    ...report.actions.map((a) => a.ref?.source),
    ...(report.kind === 'actions' ? decisionNotes(report).map((n) => n.ref?.source) : []),
    ...(report.board?.items.flatMap((q) => q.kept.map((item) => item.ref.source)) || []),
  ])
  return report.sources.filter((s) => ids.has(s.id)).map(displayName)
}

export function makeDelivery(
  report,
  sourceRows = false,
  finished = true,
  title = '',
  selected = [],
  nameCitations = false,
) {
  // Never derive the public title or file name from a private request or source.
  // Treat a stale UI choice as untrusted even if its checkbox is disabled.
  sourceRows = !finished && !!sourceRows
  const named = !finished || nameCitations === true
  const tables = calculate(report)
  const sections = [],
    sheets = []
  const copy = {
    title: (finished ? tidy(title).slice(0, 130) : report.title) || titleFor(report.kind),
    goal: finished ? '' : report.goal,
    finished,
    sections,
    sheets,
    language: t('en', 'zh'),
    kind: titleFor(report.kind),
    sourceRows,
  }
  const percentRows = []
  const decimalRows = {}
  const summary = [
    [t('Title', '标题'), copy.title],
    [t('Type', '类型'), copy.kind],
  ]
  if (copy.goal) summary.push([t('Request', '需求'), report.goal])
  const attachment = finished && !Array.isArray(selected) && attachedRows(report, tables, selected)
  if (attachment) {
    sheets.push(attachment)
    summary.push([
      attachment.name,
      fmt(attachment.rows.length) + t(' rows · ', ' 行 · ') + attachment.header.join(t(', ', '、')),
    ])
  }
  newSheets(report, copy, summary, sourceRows, finished, Array.isArray(selected) ? selected : [])
  const prose = (heading, items) => {
    if (items.length) sections.push({ kind: 'text', heading, items })
  }
  const skipped = report.caveats || []
  const caveats = [
    ...(finished && skipped.length
      ? [
          fmt(skipped.length) +
            t(
              ' requested steps were skipped. Only the methods listed here were applied.',
              ' 项要求未执行。本次仅按下列口径统计。',
            ),
        ]
      : skipped),
    ...[scopeNote(report)].filter(Boolean),
    ...report.sources.map(rangeInfo).filter(Boolean),
  ]
  if (caveats.length) {
    const heading = t('Calculation limits', '计算限制')
    prose(
      heading,
      caveats.map((text) => ({ text })),
    )
    for (const text of caveats) summary.push([heading, text])
  }
  const joint = combined(report.views, tables)
  if (joint) {
    const { stats, first, groups } = joint
    copy.headline = combinedHeadline(report, joint)
    summary.push([t('Overview', '汇总'), copy.headline])
    sheets.push({
      name: t('Overview', '汇总'),
      header: [first.axis, ...stats.map((a) => a.title || a.label)],
      rows: first.groups.map((g) => [g.label, ...groups(g.key).map((r) => r?.problem ?? r?.value ?? '')]),
      percents: stats.flatMap((a, j) => (a.perc ? [j + 1] : [])),
      decimalColumns: [null, ...stats.map((a) => a.decimals)],
      widths: [34, ...stats.map(() => 28)],
    })
  }
  if (report.body) {
    const body = report.body.split('\n').filter((v) => v.trim())
    prose(
      finished ? '' : t('Summary', '结论与说明'),
      body.map((text) => ({ text })),
    )
    for (const text of body) summary.push([t('Summary', '结论与说明'), text])
  }
  for (const [index, v] of report.views.entries()) {
    const a = tables.get(v.id)
    const s = report.sources.find((x) => x.id === v.source)
    const heading = a.title || a.axis + '  /  ' + a.label
    const count = report.edits?.filter((e) => e.source === s.id).length
    const coverage = Object.entries(a.reasons)
      .filter(([k, n]) => n > 0)
      .map(([k, n]) => statusNames()[k] + ' ' + fmt(n))
      .concat(count ? [t('Corrections ', '修正 ') + fmt(count)] : [])
      .join(' · ')
    const total = [a.label, showMeasure(a.overall, a.perc), showFraction(a.overall)]
      .filter(Boolean)
      .join('  ')
    const fraction = ['share', 'ratio'].includes(v.op)
    const rows = a.groups.map((g) => [
      g.label,
      g.problem ?? g.value,
      g.n,
      ...(fraction ? [g.numerator ?? '', g.denominator ?? ''] : []),
    ])
    const heads = [
      a.axis,
      a.label,
      t('Rows', '记录数'),
      ...(fraction ? [t('Numerator', '分子'), t('Denominator', '分母')] : []),
    ]
    const source = [
      finished ? [a.axis, a.label, a.filters].filter(Boolean).join(' / ') : a.method,
      a.definition,
      rangeInfo(s),
      a.unavailable
        ? fmt(a.unavailable) +
          t(
            a.unavailable === 1 ? ' group omitted from ranking.' : ' groups omitted from ranking.',
            ' 组不参与排名。',
          )
        : '',
    ]
      .filter(Boolean)
      .join(' · ')
    sections.push({
      kind: 'groups',
      chart: a.chart,
      heading,
      source,
      description: coverage,
      total,
      headline: a.headline,
      heads,
      rows,
      perc: a.perc,
      decimals: a.decimals,
      totalValue: a.total,
    })
    if (a.perc) percentRows.push(summary.length + 1)
    if (a.decimals != null) decimalRows[summary.length + 1] = a.decimals
    summary.push(
      [heading, a.headline],
      [t('Overall', '总体'), a.overall.problem ?? a.total],
      ...(fraction ? [[t('Division', '合计相除'), showFraction(a.overall)]] : []),
      [t('Method', '统计口径'), source],
      [t('Coverage', '范围'), coverage],
    )
    sheets.push({
      name: t('Analysis ', '分析 ') + (index + 1),
      header: heads,
      rows,
      percent: a.perc ? 1 : -1,
      decimalColumns: [null, a.decimals],
      widths: [42, 28, 18, 20, 20],
    })
    if (sourceRows && !finished) {
      const workRows = a.records.map((rec, i) => [
        rec.row.line,
        statusNames()[rec.reason],
        ...s.rows[i].cells,
      ])
      sheets.push({
        name: t('Evidence ', '依据 ') + (index + 1),
        header: [
          t('Row', '行号'),
          count ? t('Status after edits', '修正后计入情况') : t('Status', '计入情况'),
          ...s.headers,
        ],
        rows: workRows,
        widths: [12, 17],
      })
    }
    if (a.mapping && sourceRows)
      sheets.push({
        name: t('Category key ', '分类对照 ') + (index + 1),
        header: [s.headers[v.key], a.mapping.name],
        rows: a.mapping.pairs,
        widths: [45, 36],
      })
  }
  const decisions = report.kind === 'actions' ? decisionNotes(report) : []
  if (decisions.length) {
    const heading = t('Decisions', '会议决定')
    prose(
      heading,
      decisions.map((n) => ({
        text: n.text,
        ...(named ? { source: refLabel(report.sources, n.ref) } : {}),
      })),
    )
    for (const n of decisions) {
      summary.push([heading, n.text])
      if (named && n.ref) summary.push([t('Source', '来源'), refLabel(report.sources, n.ref)])
    }
  }
  if (report.actions.length) {
    const heads = [
      t('Task', '事项'),
      t('Owner', '负责人'),
      t('Due', '截止'),
      t('Status', '进度'),
      t('Source', '来源'),
    ]
    const rows = report.actions.map((a) => [
      a.text,
      a.owner,
      a.due,
      a.done ? t('Done', '已完成') : t('Open', '待办'),
      refLabel(report.sources, a.ref),
    ])
    const heading = t('Action list', '行动清单')
    const description =
      t('Completed', '已完成') +
      ' ' +
      report.actions.filter((x) => x.done).length +
      ' / ' +
      report.actions.length
    if (!named) {
      heads.pop()
      for (const row of rows) row.pop()
    }
    sections.push({ kind: 'actions', heading, heads, rows, description })
    sheets.push({ name: heading, header: heads, rows, widths: [60, 18, 20, 14, 44] })
    summary.push([heading, description])
  }
  if (report.kind === 'actions' && report.mail?.enabled) {
    const heading = t('Follow-up email', '跟进邮件')
    const mail = followUp(report)
    copy.mail = mail
    const items = [mail.subject, ...mail.body.split('\n').filter(Boolean)].map((text) => ({ text }))
    sections.push({ kind: 'text', heading, items, mail: true })
    sheets.push({
      name: heading,
      header: [t('Message', '邮件内容')],
      rows: items.map((i) => [i.text]),
      widths: [95],
    })
  }
  if (report.board) {
    const docs = documents(report.sources)
    const heading = t('Source comparison', '资料对照')
    const rows = []
    for (const q of report.board.items) {
      const items = []
      if (tidy(q.answer)) {
        const label = t('Your assessment', '整理者判断')
        items.push({ text: q.answer, source: label })
        rows.push([q.title, label, q.answer, ''])
      }
      for (const item of q.kept) {
        const i = docs.findIndex((d) => d.id === item.ref.source)
        requireThat(i >= 0, t('Invalid quote. Review the comparison.', '请重新核对资料对照中的引文。'))
        const quote = docs[i].units.find((u) => u.line === item.ref.line)?.text
        requireThat(
          quote?.slice(item.at, item.at + item.text.length) === item.text,
          t('Source changed. Check the original.', '原文已变更，请重新核对。'),
        )
        const loc = locationLabel(docs[i], item.ref.line)
        const source = named ? refLabel(docs, item.ref) : t('Source ', '材料 ') + (i + 1) + ' · ' + loc
        items.push({ text: item.text, source })
        rows.push([q.title, t('Quotation', '原文'), item.text, source])
      }
      prose(q.title, items)
    }
    if (rows.length) {
      summary.push([heading, rows.length])
      sheets.push({
        name: heading,
        header: [t('Question', '问题'), t('Type', '类型'), t('Text', '内容'), t('Source', '出处')],
        rows,
        widths: [36, 18, 80, 42],
      })
    }
  }
  const privateNotes = report.notes.filter((n) => !decisions.includes(n))
  if (!finished && privateNotes.length) {
    const heading = t('Notes & excerpts', '摘录与笔记')
    const items = privateNotes.map((n) => ({
      text: n.text,
      source: refLabel(report.sources, n.ref) + (n.tag === 'edited' ? t(' · edited', ' · 已改写') : ''),
    }))
    prose(heading, items)
    sheets.push({
      name: heading,
      header: [t('Text', '内容'), t('Source', '来源')],
      rows: items.map((a) => [a.text, a.source]),
      widths: [80, 48],
    })
  }
  if (!finished)
    for (const d of report.drafts) {
      const heading =
        t('AI draft', 'AI 草案') + ' · ' + d.by + (d.stale ? t(' · recheck sources', ' · 需重新核对') : '')
      const items = d.sections.map((s) => ({
        text: s.text,
        source: [
          ...(s.formulas || []),
          ...s.evidence.map((e) => e.key + ' · ' + e.where + ' — ' + e.text),
        ].join(' / '),
      }))
      prose(heading, items)
      for (const item of items) summary.push([heading, item.text], [t('Evidence', '依据'), item.source])
    }
  requireThat(
    !finished || sections.length > (caveats.length ? 1 : 0),
    t(
      'Select a quotation, add a result or write a summary. Review copies can include notes.',
      '请先选择引文、添加结果或填写正文。仅有笔记时可导出复核版。',
    ),
  )
  const sources = finished
    ? []
    : report.sources.map((s) => [
        displayName(s),
        s.kind === 'table' ? t('Rows', '行') : t('Text blocks', '文字片段'),
        (s.rows || s.units).length,
        s.warnings.join(' · '),
      ])
  if (!finished)
    for (const s of report.sources)
      if (s.warnings.length) summary.push([displayName(s), s.warnings.join(' · ')])
  sheets.unshift({
    name: t('Report', '报告'),
    header: [t('Field', '项目'), t('Details', '内容')],
    rows: summary,
    percentRows,
    decimalRows,
    widths: [34, 90],
  })
  if (!finished)
    sheets.push({
      name: t('Sources', '来源'),
      header: [t('Material', '材料'), t('Units', '类型'), t('Count', '数量'), t('Notes', '说明')],
      rows: sources,
      widths: [46, 20, 16, 64],
    })
  if (sourceRows && !finished) {
    const log = editLog(report)
    if (log.length)
      sheets.push({
        name: t('Corrections', '修正记录'),
        header: [
          t('Source', '来源'),
          t('Row', '行号'),
          t('Column', '列名'),
          t('Original', '原始值'),
          t('Used', '采用值'),
          t('Reason', '修正说明'),
        ],
        rows: log.map((e) => [displayName(e.sheet), e.line, e.column, e.original, e.value, e.note]),
        widths: [38, 10, 25, 28, 28, 50],
      })
    const quotes = citeParts(report)
    if (quotes.length)
      sheets.push({
        name: t('Excerpts', '引用原文'),
        header: [t('Source', '来源'), t('Original text', '原文')],
        rows: quotes.map((q) => [refLabel(report.sources, q.ref), q.text]),
        widths: [36, 90],
      })
  }
  copy.sources = sources
  return copy
}
function safeCell(v) {
  const text = String(v ?? '')
  // A literal negative decimal has no operators, links or function calls.
  const negative = /^-\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text)
  const quote = !negative && typeof v !== 'number' && /^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/.test(text) ? "'" : ''
  return '"' + quote + text.replaceAll('"', '""') + '"'
}
export const csv = (sheet) =>
  '\uFEFF' + [sheet.header, ...sheet.rows].map((r) => r.map(safeCell).join(',')).join('\r\n') + '\r\n'
const md = (v) =>
  String(v ?? '')
    .replace(/([\\`*_{}[\]()<>|#!~])/g, '\\$1')
    .replace(/\r?\n/g, '  \n')
export function markdown(doc) {
  const out = ['# ' + md(doc.title), '', md(doc.goal), '']
  if (doc.headline) out.push('**' + md(doc.headline) + '**', '')
  for (const s of doc.sections) {
    if (s.heading) out.push('## ' + md(s.heading), '')
    if (s.source) out.push(md(s.source), '')
    if (s.headline) out.push('**' + md(s.headline) + '**', '')
    if (s.total) out.push(md(s.total), '')
    if (s.description) out.push(md(s.description), '')
    if (s.items)
      for (const item of s.items) {
        out.push(md(item.text), '')
        if (item.source) out.push('> ' + md(item.source), '')
      }
    else if (s.kind === 'actions')
      for (const [text, owner, due, status, ref] of s.rows) {
        out.push(
          '- [' +
            (['Done', '已完成'].includes(status) ? 'x' : ' ') +
            '] ' +
            md([text, owner, due, ref].filter(Boolean).join(' · ')),
        )
      }
    else {
      const row = (values) => '| ' + values.map((x) => md(x).replace(/\r?\n/g, ' ')).join(' | ') + ' |'
      out.push(row(s.heads), row(s.heads.map(() => '---')))
      for (const [key, value, ...rest] of s.rows)
        out.push(
          row([
            key,
            (s.perc || s.decimals != null) && typeof value === 'number'
              ? renderValue(value, s.perc, s.decimals)
              : value,
            ...rest,
          ]),
        )
    }
    out.push('')
  }
  if (doc.sources.length) out.push('## ' + t('Sources', '来源'), '')
  for (const [name, unit, count, note] of doc.sources)
    out.push('- ' + md([name, unit + ' ' + count, note].filter(Boolean).join(' · ')))
  return out.join('\n') + '\n'
}
export function download(name, blob) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.download = name
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export const firstSheet = (doc) =>
  doc.sheets[1]?.name === t('Sources', '来源') ? doc.sheets[0] : doc.sheets[1] || doc.sheets[0]
export const formats = (doc, includeCSV = false) => [
  'docx',
  'xlsx',
  'pptx',
  'md',
  ...(doc.mail ? ['txt'] : []),
  ...(includeCSV ? ['csv'] : []),
]
const textFiles = {
  md: (doc) => new Blob([markdown(doc)], { type: 'text/markdown;charset=utf-8' }),
  csv: (doc) => new Blob([csv(firstSheet(doc))], { type: 'text/csv;charset=utf-8' }),
  txt: (doc) => new Blob([doc.mail.text], { type: 'text/plain;charset=utf-8' }),
}
export async function createOutput(doc, ext) {
  requireThat(formats(doc, true).includes(ext), t('Unsupported format.', '无法导出此格式。'))
  if (Object.hasOwn(textFiles, ext)) return textFiles[ext](doc)
  await loadFeature('publish')
  const out = await globalThis.ArcPublish.create(ext, doc)
  requireThat(out.size > 100, t('Empty export.', '未能生成文件。'))
  return out
}
export async function bundle(doc, includeCSV = false, progress = () => {}) {
  const archive = Object.create(null)
  const list = formats(doc, includeCSV)
  let size = 0
  for (const [i, ext] of list.entries()) {
    progress(ext, i + 1, list.length)
    await new Promise((resolve) => setTimeout(resolve, 0))
    let file
    try {
      file = await createOutput(doc, ext)
    } catch (error) {
      throw Error(
        ext.toUpperCase() +
          ' · ' +
          error.message +
          t(
            ' No archive was saved. Download individual files below.',
            ' 未生成压缩包。可以单独下载其他格式。',
          ),
      )
    }
    size += file.size
    requireThat(
      size <= 64 * 1024 * 1024,
      t('Files exceed 64 MiB. Download them separately.', '合计超过 64 MiB，请单独下载。'),
    )
    const name = (ext === 'txt' ? 'Follow-up' : ext === 'csv' ? 'Table' : 'Report') + '.' + ext
    archive[name] = [
      new Uint8Array(await file.arrayBuffer()),
      { level: Object.hasOwn(textFiles, ext) ? 5 : 0 },
    ]
  }
  return new Blob([zipSync(archive)], { type: 'application/zip' })
}
export function handoff(report) {
  const raw = serialize(readSnapshot(serialize(structuredClone(report)), false))
  return download(
    cleanFileName(report.title) + '.arcbolt.json',
    new Blob([raw], { type: 'application/json' }),
  )
}
export async function deliver(doc, ext, includeCSV = false, progress, active = () => true) {
  const file = ext === 'zip' ? await bundle(doc, includeCSV, progress) : await createOutput(doc, ext)
  if (!active()) return
  const suffix = doc.finished ? '' : t('-review', '-内部复核')
  download(cleanFileName(doc.title) + suffix + '.' + ext, file)
}
