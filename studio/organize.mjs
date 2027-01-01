import { t, zh, id, tidy, cut, ranked, requireThat, refLabel, displayName } from './common.mjs'
import { boardIndex } from './findings.mjs'
import { crossSourceGoal } from './intent.mjs'
import { chooseTable, sheetRole } from './sheets.mjs'
import { showMeasure, showFraction } from './analysis.mjs'

import { actionFrom, assigned, explicitValue, isContext, taskFlag as flag, wantsMail } from './meeting.mjs'
export { actionFrom } from './meeting.mjs'

export function candidates(sources) {
  const items = []
  for (const src of sources) {
    if (src.kind !== 'text') continue
    for (const { line, text } of src.units) {
      for (const bit of text.split(/\n+|(?<=[。！？])(?=[^”’])/u)) {
        const str = tidy(bit)
        if (!str) continue
        items.push({ ref: { source: src.id, line }, text: str })
        if (items.length >= 100000) return items
      }
    }
  }
  return items
}
export function extractActions(sources) {
  const list = []
  for (const src of sources.filter((x) => x.kind === 'table')) {
    if (['cover', 'register', 'evidence', 'series'].includes(sheetRole(src))) continue
    const find = (re) => src.headers.findIndex((h) => re.test(h))
    const task = find(
      /^(task|action|item|title|todo|action item|事项|任务|工作项|待办|行动项|内容|标题|任务名称)$/i,
    )
    if (task < 0) continue
    const person = find(/负责人|责任人|owner|assignee|跟进人/i)
    const due = find(/截止|日期|due|deadline/i)
    const status = find(/完成|状态|进度|status|done/i)
    for (const row of src.rows) {
      if (!tidy(row.cells[task])) continue
      list.push({
        id: id(),
        text: tidy(row.cells[task]),
        owner: explicitValue(row.cells[person]),
        due: explicitValue(row.cells[due]),
        done: /^(done|completed|yes|true|完成|已完成|是|✓|1)$/i.test(tidy(row.cells[status])),
        ref: { source: src.id, line: row.line },
      })
      if (list.length > 2000) break
    }
  }
  for (const { text, ref } of candidates(sources)) {
    const parts = text.split(/[；;]\s*/)
    const separate = parts.length > 1 && parts.slice(1).every((bit) => assigned(bit))
    for (const bit of separate ? parts : [text]) {
      if (!assigned(bit)) continue
      if (/^(?:待办|跟进|下一步|行动项|tasks|actions?|todo)\s*[:：]?\s*$/i.test(bit)) continue
      list.push(actionFrom(bit, ref))
      if (list.length > 2000) break
    }
    if (list.length > 2000) break
  }
  requireThat(
    list.length <= 2000,
    t('Split this list into groups of up to 2,000 actions.', '请按每组最多 2,000 条拆分待办。'),
  )
  return list
}
export const noteFrom = (item, tag = 'quote') => ({ id: id(), text: item.text, ref: item.ref || null, tag })
export function clips(sources, goal = '', kind = 'brief') {
  const all = candidates(sources)
  const output = [],
    seen = new Set()
  const terms = tidy(goal)
    .toLowerCase()
    .split(/[\s,，、。?？]+/u)
    .filter((x) => x.length >= 3)
  for (const source of sources) {
    const relevant = all.filter((x) => x.ref.source === source.id && x.text.length > 4)
    const score = (s) =>
      (isContext(s) ? 10 : 0) +
      (terms.some((k) => s.toLowerCase().includes(k)) ? 6 : 0) +
      (/\d/.test(s) ? 2 : 0) +
      (s.length >= 16 && s.length < 240 ? 2 : 0) -
      (flag.test(s) ? 3 : 0)
    const best = relevant
      .filter((x) => kind !== 'actions' || isContext(x.text))
      .map((item, i) => ({ item, i, score: score(item.text) }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .slice(
        0,
        kind === 'actions'
          ? Math.min(30, Math.max(1, Math.floor(450 / sources.length)))
          : Math.max(1, Math.min(6, Math.ceil(10 / sources.length))),
      )
      .sort((a, b) => a.i - b.i)
    for (const { item } of best) {
      if (seen.has(item.text)) continue
      seen.add(item.text)
      const block = noteFrom(item)
      if (block.text.length > 700) block.text = cut(block.text, 700)
      output.push(block)
    }
  }
  return output
}
export function searchSources(sources, query = '', limit = 50) {
  const out = [],
    words = query.toLowerCase().trim().split(/\s+/)
  for (const s of sources) {
    for (const u of s.units || s.rows) {
      const text = s.kind === 'table' ? u.cells.join(' · ') : u.text
      const str = text.toLowerCase()
      if (!words.every((w) => str.includes(w))) continue
      const i = words[0] ? Math.max(0, str.indexOf(words[0]) - 65) : 0
      out.push({ ref: { source: s.id, line: u.line }, text: (i ? '…' : '') + cut(text.slice(i), 300) })
      if (out.length === limit) return out
    }
  }
  return out
}
export function inferKind(sources, goal = '', sheet = chooseTable(sources, goal)) {
  if (!sheet && crossSourceGoal(goal) && !wantsMail(goal) && !/待办|行动项|action items/i.test(goal))
    return 'brief'
  if (
    /待办|行动项|任务清单|to[ -]?do|action items|minutes|会议纪要|分工|会议记录|会议决定/i.test(goal) ||
    (wantsMail(goal) &&
      !sheet &&
      candidates(sources).some((item) => assigned(item.text) || isContext(item.text)))
  )
    return 'actions'
  if (sheet && sheetRole(sheet) === 'tasks') return 'actions'
  if (sheet) return 'table'
  if (/简报|摘要|研究|调研|报告|brief|research|summary/i.test(goal)) return 'brief'
  return candidates(sources).some((v) => assigned(v.text)) ? 'actions' : 'brief'
}
export function materialIndex(report, aggregates, query = '', max = 50) {
  const entries = []
  const push = (a) => entries.push({ key: 'S' + (entries.length + 1), ...a })
  const allocation = report.views.map((v) => ({
    id: v.id,
    size: aggregates.get(v.id)?.groups.length || 0,
    slots: 0,
  }))
  let spare = Math.max(
    0,
    max - report.views.length - Math.min(10, report.notes.length + report.actions.length),
  )
  while (spare > 0) {
    const open = allocation.filter((bucket) => bucket.slots < bucket.size)
    if (!open.length) break
    for (const bucket of open) {
      if (!spare) break
      bucket.slots++
      spare--
    }
  }
  for (const view of report.views) {
    const a = aggregates.get(view.id)
    if (!a) continue
    const perView = allocation.find((r) => r.id === view.id).slots
    push({
      view: view.id,
      where: a.method,
      text: JSON.stringify({
        value: a.total,
        display: showMeasure(a.overall, a.perc),
        calculation: showFraction(a.overall) || undefined,
        excludedFromRanking: a.unavailable || undefined,
        rowsRead: a.records.length,
        units: a.perc ? 'ratio' : 'number',
        counts: a.reasons,
        totalGroups: a.groups.length,
        shown: Math.min(a.groups.length, perView),
        order: view.sort,
        maximum: a.highest?.value,
        maxTies: a.ties,
        missingGroup: a.issues.missingKey,
      }),
    })
    for (const g of a.groups.slice(0, perView))
      push({
        view: view.id,
        group: g.key,
        where: a.method,
        text: JSON.stringify({
          group: g.label,
          value: g.value,
          display: showMeasure(g, a.perc),
          calculation: showFraction(g) || undefined,
          n: g.n,
        }),
      })
  }
  if (report.board) {
    for (const entry of boardIndex(report, max - entries.length)) push(entry)
    return entries.slice(0, max)
  }
  for (const note of [...report.notes, ...report.actions]) {
    if (entries.length >= max) break
    const content =
      note.owner !== undefined
        ? [note.text, note.owner, note.due, note.done ? t('Done', '已完成') : ''].filter(Boolean).join(' · ')
        : note.text
    push({
      ref: note.ref,
      where:
        refLabel(report.sources, note.ref) +
        (note.tag === 'edited'
          ? t(' (edited)', '（已改写）')
          : note.origin === 'ai'
            ? t(' (AI suggestion)', '（AI 建议）')
            : ''),
      text: cut(content, 550),
    })
  }
  const rest = candidates(report.sources).filter(
    (x) => !entries.some((e) => e.ref?.source === x.ref.source && e.ref.line === x.ref.line),
  )
  for (const item of query ? ranked(rest, query, (x) => x.text, max, false) : rest) {
    if (entries.length >= max) break
    push({ ref: item.ref, where: refLabel(report.sources, item.ref), text: cut(item.text, 550) })
  }
  return entries.slice(0, max)
}
