import { workingTable, checkedEdits } from './adjustments.mjs'
import { categorySettings } from './categories.mjs'
import {
  id,
  t,
  tidy,
  size,
  cut,
  integer,
  titleFor,
  limits,
  requireThat,
  displayName,
  original,
} from './common.mjs'
import { checkView, analyze } from './analysis.mjs'
import { analysisPlan } from './table-plan.mjs'
import { extendedView } from '../src/measurements.mjs'
import { suggestBoard, readBoard, selections, newTopic } from './findings.mjs'
import { wantsMail } from './meeting.mjs'
import { inferKind, extractActions, clips } from './organize.mjs'
import { chooseTable, importedTitle } from './sheets.mjs'
import { allowSources } from './inputs.mjs'

import { comparison, checkComparison, checkedPrice, rowId } from './compare.mjs'
import { checkPrevious, previousVersion } from './versions.mjs'
const latest = 'arcbolt.work/3'
const enhanced = 'arcbolt.work/2'
const schema = 'arcbolt.work/1'
const kinds = ['actions', 'brief', 'table']
const invalid = () => t('This file is incomplete or incompatible.', '文件内容不完整或版本不兼容。')
function ok(test) {
  requireThat(test, invalid())
}
function str(v, n = 2000) {
  ok(typeof v === 'string' && v.length <= n)
  return v
}
function uid(v) {
  ok(typeof v === 'string' && /^[a-zA-Z0-9_-]{1,70}$/.test(v))
  return v
}
function list(v, max) {
  ok(Array.isArray(v) && v.length <= max)
  return v
}
function cleanSources(values) {
  const ids = new Set()
  return allowSources(
    list(values, limits.sources).map((src) => {
      ok(src && typeof src === 'object' && !ids.has(src.id))
      ids.add(src.id)
      const out = {
        id: uid(src.id),
        kind: src.kind,
        name: str(src.name, 300),
        warnings: list(src.warnings || [], 40).map((s) => str(s, 400)),
      }
      const unit = src.unit
      ok(['line', 'row', 'page', 'paragraph', 'slide'].includes(unit))
      out.unit = unit
      let last = 0
      const lineNo = (line) => {
        ok(integer(line, last + 1, 10000000))
        last = line
        return line
      }
      if (src.kind === 'table') {
        out.tab = str(src.tab || '', 300)
        ok(integer(src.headerLine, 0, 10000000))
        out.headerLine = last = src.headerLine
        out.headers = list(src.headers, limits.cols).map((s) => str(s, limits.field))
        const n = out.headers.length
        ok(
          n &&
            new Set(out.headers).size === n &&
            Array.isArray(src.rows) &&
            src.rows.length &&
            src.rows.length * n <= limits.cells,
        )
        out.rows = list(src.rows, limits.rows).map((r) => {
          ok(Array.isArray(r.cells) && r.cells.length === n)
          return {
            line: lineNo(r.line),
            cells: r.cells.map((v) => (Number.isFinite(v) ? v : str(v, limits.field))),
          }
        })
        if (src.range) {
          const { header, from, to } = src.range
          ok(
            integer(header, 1, 1048575) &&
              header === out.headerLine &&
              integer(from, header + 1, 1048576) &&
              integer(to, from, Math.min(1048576, from + limits.rows - 1)),
          )
          ok(out.rows[0].line >= from && last <= to)
          out.range = { header, from, to }
        }
      } else {
        ok(src.kind === 'text' && src.units?.length)
        out.units = list(src.units, limits.records).map((r) => ({
          line: lineNo(r.line),
          text: str(r.text, 120000),
        }))
      }
      return out
    }),
  )
}
export function cleanView(v, sources) {
  const table = sources.find((s) => s.id === v.source)
  ok(table)
  const data = {
    ...categorySettings(v),
    id: uid(v.id),
    source: table.id,
    op: str(v.op, 20),
    key: v.key,
    metric: v.metric,
    ...(v.op === 'ratio' ? { denominator: v.denominator } : {}),
    secondary: v.secondary,
    period: str(v.period, 15),
    filters: list(v.filters, 6).map((f) => ({ col: f.col, test: str(f.test, 20), value: str(f.value, 300) })),
    sort: str(v.sort, 10),
  }
  checkView(table, data)
  return data
}
function sanitizeData(v, sources) {
  ok(kinds.includes(v.kind) || (v.kind === 'compare' && v.schema !== schema))
  const title = str(v.title, 250),
    goal = str(v.goal, 4000),
    body = str(v.body, 50000)
  const ids = new Set()
  const rid = (n) => {
    ok(!ids.has(n))
    ids.add(n)
    return uid(n)
  }
  const valid = new Map(sources.map((s) => [s.id, new Set((s.rows || s.units).map((r) => r.line))]))
  const ref = (link) => {
    if (!link) return null
    ok(valid.get(link.source)?.has(link.line))
    return { source: link.source, line: link.line }
  }
  const views = list(v.views, 12).map((w) => {
    rid(w.id)
    return cleanView(w, sources)
  })
  if (views.some(extendedView) || v.caveats?.length) ok(v.schema === latest)
  const notes = list(v.notes, 500).map((n) => ({
    id: rid(n.id),
    ref: ref(n.ref),
    tag: ['note', 'quote', 'edited'].includes(n.tag) ? n.tag : 'note',
    ...(typeof n.decision === 'boolean' ? { decision: n.decision } : {}),
    text: str(n.text, 30000),
  }))
  const actions = list(v.actions, 2000).map((a) => ({
    id: rid(a.id),
    ref: ref(a.ref),
    text: str(a.text, 30000),
    owner: str(a.owner, 300),
    due: str(a.due, 300),
    done: !!a.done,
    ...(a.origin === 'ai' ? { origin: 'ai' } : {}),
  }))
  const comments = list(v.comments, 1000).map((c) => ({
    id: rid(c.id),
    target: uid(c.target),
    body: str(c.body, 5000),
    when: integer(c.when, 0, 1e14) ? c.when : 0,
    done: !!c.done,
    author: str(c.author || '', 100),
  }))
  const drafts = list(v.drafts || [], 50).map((d) => ({
    id: rid(d.id),
    by: str(d.by, 300),
    stale: !!d.stale,
    ungrounded: !!d.ungrounded,
    sections: list(d.sections, 50).map((s) => ({
      text: str(s.text, 6000),
      formulas: list(s.formulas || [], 12).map((v) => str(v, 600)),
      evidence: list(s.evidence, 60).map((e) => ({
        key: uid(e.key),
        where: str(e.where, 3000),
        text: str(e.text, 2000),
        ref: ref(e.ref),
        view: e.view ? uid(e.view) : null,
        group: e.group == null ? null : str(e.group, 1000),
      })),
    })),
  }))
  if (v.board) ok(v.schema === latest && v.kind === 'brief')
  if (v.mail || notes.some((n) => n.decision != null)) ok(v.schema === latest)
  const mail = v.mail
    ? {
        subject: str(v.mail.subject || '', 180),
        greeting: str(v.mail.greeting || '', 200),
        closing: str(v.mail.closing || '', 600),
        decisions: v.mail.decisions !== false,
        enabled: v.mail.enabled === true,
      }
    : null
  const compare = v.kind === 'compare'
  const rule = compare ? checkComparison(v.comparison, sources) : null
  const price = compare && rule.keys ? checkedPrice(v.price) : null
  const read = compare ? list(v.reviewed || [], 5000).map(uid) : []
  ok(new Set(read).size === read.length)
  return {
    ...(compare ? { comparison: rule, price, reviewed: read } : {}),
    kind: v.kind,
    board: v.board ? readBoard(v.board, sources) : null,
    mail,
    caveats: list(v.caveats || [], 20).map((v) => str(v, 320)),
    edits: checkedEdits(v.edits ?? [], sources),
    title,
    goal,
    body,
    views,
    notes,
    actions,
    comments,
    drafts,
    accepted: list(v.accepted || [], 2000).map(uid),
  }
}
export function readSnapshot(data, copy = true) {
  if (typeof data === 'string') {
    requireThat(size(data) <= limits.export, t('This project is too large to open.', '工作文件过大。'))
    try {
      data = JSON.parse(data)
    } catch {
      throw Error(invalid())
    }
  }
  ok([schema, enhanced, latest].includes(data?.schema))
  const sources = cleanSources(data.sources)
  if (sources.some((src) => src.range)) ok(data.schema === latest)
  const report = {
    ...sanitizeData(data, sources),
    sources,
    schema: data.schema,
    ...(data.schema !== schema
      ? {
          previous: checkPrevious(data.previous, copy),
          outputTable: data.outputTable ? uid(data.outputTable) : null,
        }
      : {}),
    id: copy ? id() : uid(data.id),
    updated: copy ? Date.now() : data.updated,
    revision: copy ? 0 : data.revision,
  }
  ok(integer(report.revision, 0, 1e9) && integer(report.updated, 0, 1e14))
  if (report.outputTable)
    ok(
      report.kind === 'table' && sources.some((src) => src.kind === 'table' && src.id === report.outputTable),
    )
  if (report.kind === 'compare') {
    const result = comparison(report)
    const valid = new Set(result.entries.map(rowId))
    ok(report.reviewed.every((key) => valid.has(key)))
  }
  return report
}
export function compareReport(sources, rule, goal = '', title = '', price = null) {
  allowSources(sources)
  const checked = checkComparison(rule, sources)
  const report = {
    ...writeRequest(goal.trim() || titleFor('compare')),
    kind: 'compare',
    schema: enhanced,
    goal: tidy(goal).slice(0, 4000),
    sources,
    comparison: checked,
    price: checked.keys ? checkedPrice(price) : null,
    reviewed: [],
    previous: null,
  }
  const result = comparison(report)
  report.title = cut(
    title || [result.before.tab || result.before.name, result.after.tab || result.after.name].join(' → '),
    130,
  )
  return report
}
export function outputReport(table) {
  const d = draft([table], '', 'brief', table.name)
  return { ...d, schema: enhanced, kind: 'table', outputTable: table.id, views: [], notes: [] }
}
export function linkVersion(old, stats, next) {
  if (next.schema !== latest) next.schema = enhanced
  next.previous = previousVersion(old, stats, next)
  serialize(next)
  return next
}
export function serialize(doc) {
  if (doc.board || doc.mail || doc.notes.some((n) => n.decision != null)) doc.schema = latest
  if (doc.views.some(extendedView) || doc.caveats?.length || doc.sources.some((s) => s.range))
    doc.schema = latest
  const raw = JSON.stringify(doc)
  requireThat(
    size(raw) <= limits.export,
    t('Project exceeds 24 MiB. Save smaller projects.', '工作文件超过 24 MiB，请拆分。'),
  )
  return raw
}
const tables = (srcs) => srcs.filter((x) => x.kind === 'table')
export function writeRequest(goal) {
  requireThat(
    tidy(goal) && goal.length <= 4000,
    t('Describe the task in up to 4,000 characters.', '请在 4,000 字内描述需求。'),
  )
  return {
    schema,
    id: id(),
    revision: 0,
    updated: Date.now(),
    kind: 'brief',
    title: cut(tidy(goal).split('\n')[0], 65),
    goal: tidy(goal),
    sources: [],
    body: '',
    notes: [],
    actions: [],
    comments: [],
    views: [],
    edits: [],
    drafts: [],
    accepted: [],
  }
}
export function draft(sources, goal = '', kind = 'auto', title = '', preferred = '', review = null) {
  requireThat(sources.length, t('Add materials or paste text first.', '请先添加文件或粘贴原文。'))
  allowSources(sources)
  const table = chooseTable(sources, goal, preferred)
  if (!kinds.includes(kind)) kind = inferKind(sources, goal, table)
  if (kind === 'table')
    requireThat(
      table,
      t('Choose a CSV, workbook or pasted table for a report.', '数据报告需要 CSV、工作簿或粘贴的表格。'),
    )
  const focus = (kind === 'table' && table) || sources[0]
  const name = focus.name.replace(/\.[^. ]+$/, '')
  const label =
    focus.kind === 'text'
      ? focus.units[0].text.replace(/^[#>*\s]+/, '')
      : focus.tab && tables(sources).length > 1
        ? name + ' · ' + focus.tab
        : name
  const board = kind === 'brief' ? suggestBoard(sources, goal) : null
  const headline =
    title ||
    (board ? (board.auto ? t('Recurring themes', '共同话题') : t('Source comparison', '资料对照')) : '') ||
    (kind !== 'brief' && importedTitle(table, sources)) ||
    (!label || label.length > 36 || /^\[.|^待办|^action:/i.test(label) ? titleFor(kind) : label)
  const { views, gaps } =
    kind === 'table' && !review?.template
      ? analysisPlan(table, goal, tables(sources).length === 1)
      : { views: [], gaps: [] }
  if (gaps.length) {
    requireThat(review, t('Check this calculation first · ', '请先确认统计口径 · ') + gaps[0].text)
    review.gaps = gaps
  }
  return {
    board,
    schema:
      board || views.some(extendedView) || sources.some((s) => s.range) || kind === 'actions'
        ? latest
        : schema,
    mail:
      kind === 'actions'
        ? { enabled: wantsMail(goal), decisions: true, subject: '', greeting: '', closing: '' }
        : null,
    caveats: [],
    id: id(),
    revision: 0,
    updated: Date.now(),
    kind,
    title: cut(headline, 130),
    goal: tidy(goal).slice(0, 4000),
    sources,
    body: '',
    notes: board || kind === 'table' ? [] : clips(sources, goal, kind),
    actions: kind === 'actions' ? extractActions(sources) : [],
    comments: [],
    views,
    edits: [],
    drafts: [],
    accepted: [],
  }
}
export function attentionCount(d) {
  return (
    (d.actions || []).filter((a) => !a.done).length +
    (d.comments || []).filter((c) => !c.done).length +
    (d.previous && !d.previous.reviewed ? 1 : 0)
  )
}
export function summarize(report) {
  return {
    id: report.id,
    title: report.title,
    kind: report.kind,
    revision: report.revision,
    updated: report.updated,
    attention: attentionCount(report),
    files: report.sources.map((s) => displayName(s)).slice(0, 3),
  }
}
export function calculate(report) {
  const groups = new Map()
  const tables = new Map()
  for (const view of report.views) {
    if (!tables.has(view.source)) tables.set(view.source, workingTable(report, view.source))
    groups.set(view.id, analyze(tables.get(view.source), view))
  }
  return groups
}
export function snapshotContent(report) {
  const { sources, id, updated, revision, schema, ...contents } = report
  return JSON.stringify(contents)
}
export class History {
  before = []
  after = []
  capture(report) {
    const data = snapshotContent(report)
    if (this.before.at(-1) === data) return
    this.before.push(data)
    this.after = []
    while (
      this.before.length > 30 ||
      (this.before.length > 1 && this.before.reduce((n, s) => n + s.length, 0) > 6000000)
    )
      this.before.shift()
  }
  step(report, back = true) {
    const from = back ? this.before : this.after,
      to = back ? this.after : this.before
    if (!from.length) return false
    to.push(snapshotContent(report))
    const restored = JSON.parse(from.pop())
    for (const name of Object.keys(report))
      if (!['sources', 'id', 'updated', 'revision', 'schema'].includes(name) && !(name in restored))
        delete report[name]
    Object.assign(report, restored)
    return true
  }
}
export function recipe(report, name) {
  const tt = tables(report.sources)
  return {
    ...(report.board ? { questions: report.board.items.map(({ title, query }) => ({ title, query })) } : {}),
    schema:
      report.board || report.views.some(extendedView) || report.mail?.enabled
        ? 'arcbolt.recipe/2'
        : 'arcbolt.recipe/1',
    ...(report.mail?.enabled ? { followUp: true } : {}),
    name: tidy(name).slice(0, 120) || titleFor(report.kind),
    kind: report.kind,
    views: report.views.map((v) => {
      const table = tt.find((s) => s.id === v.source)
      const column = (i) => (i === -1 ? null : table.headers[i])
      return {
        ...categorySettings(v),
        sheet: tt.indexOf(table),
        key: column(v.key),
        secondary: column(v.secondary),
        metric: v.op === 'count' ? null : column(v.metric),
        ...(v.op === 'ratio' ? { denominator: column(v.denominator) } : {}),
        op: v.op,
        period: v.period,
        sort: v.sort,
        filters: v.filters.map((f) => ({ ...f, col: column(f.col) })),
      }
    }),
  }
}
export function applyRecipe(template, sources, goal = '') {
  ok(['arcbolt.recipe/1', 'arcbolt.recipe/2'].includes(template?.schema) && kinds.includes(template.kind))
  const doc = draft(sources, goal, template.kind, '', '', { template: true })
  const tt = tables(sources)
  doc.views = list(template.views, 12).map((v) => {
    const sheet = integer(v.sheet, 0, limits.sources - 1) && tt[v.sheet]
    requireThat(
      sheet,
      t('Add the expected worksheets in their original order.', '请按原顺序添加所需的数据表。'),
    )
    const column = (name) => {
      if (name === null) return -1
      const i = sheet.headers.findIndex((h) => h.toLowerCase() === str(name, limits.field).toLowerCase())
      requireThat(i >= 0, t('Missing field', '缺少字段') + ' “' + cut(name, 80) + '” · ' + displayName(sheet))
      return i
    }
    return cleanView(
      {
        ...categorySettings(v),
        id: id(),
        source: sheet.id,
        key: column(v.key),
        metric: v.op === 'count' ? 0 : column(v.metric),
        ...(v.op === 'ratio' ? { denominator: column(v.denominator) } : {}),
        secondary: column(v.secondary),
        sort: v.sort,
        period: v.period,
        op: v.op,
        filters: list(v.filters, 6).map((f) => ({ col: column(f.col), value: f.value, test: f.test })),
      },
      sources,
    )
  })
  if (doc.views.some(extendedView)) doc.schema = latest
  if (template.questions) {
    ok(template.schema === 'arcbolt.recipe/2' && doc.kind === 'brief')
    requireThat(
      sources.some((s) => s.kind === 'text'),
      t('Add a document to reuse these questions.', '请添加文档后复用问题。'),
    )
    doc.schema = latest
    doc.notes = []
    doc.title = t('Source comparison', '资料对照')
    doc.board = readBoard(
      { items: list(template.questions, 12).map((q) => newTopic(str(q.title, 240), str(q.query, 900))) },
      sources,
    )
  }
  if (template.followUp && doc.mail) doc.mail.enabled = true
  calculate(doc)
  return doc
}
export function citeParts(report) {
  const ret = new Map()
  for (const a of [
    ...report.notes,
    ...selections(report),
    ...report.actions,
    ...report.drafts.flatMap((d) => d.sections.flatMap((s) => s.evidence)),
  ]) {
    if (!a.ref) continue
    const key = a.ref.source + '@' + a.ref.line
    if (!ret.has(key)) ret.set(key, { ref: a.ref, text: original(report.sources, a.ref) })
  }
  return [...ret.values()]
}
