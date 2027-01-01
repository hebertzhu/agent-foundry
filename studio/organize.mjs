import { t, zh, id, tidy, cut, ranked, requireThat, refLabel, displayName } from './common.mjs'
import { chooseTable, sheetRole } from './sheets.mjs'
import { showMeasure, showFraction } from './analysis.mjs'

const flag =
  /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]|todo\b|action(?: item)?s?\b|follow[- ]up\b|待办|行动项|任务|跟进|下一步|需执行|负责人|安排|请(?=\S))/i
const owner =
  /(?:负责人|责任人|owner|assignee)\s*[:：=]\s*([\p{L}\p{N}_.-]{1,30})|(?:^|[\s:：,，·])@([\p{L}\p{N}_.-]{1,30})|([\p{L}\p{N}_.-]{1,15})[ \t]*(?:负责|牵头)/iu
const deadline =
  /(?:\b(?:19|20)\d{2}[-/.]\d\d?[-/.]\d\d?\b|(?:(?:19|20)\d{2}年)?\d{1,2}月\d{1,2}[日号]?|(?:下|本|这)?(?:周|星期)[一二三四五六日天]|今天|明天|后天|月底|(?:by|due)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|today)\b)/i
const decision =
  /^\s*(?:[-*•#]+\s*)?(?:决定|决议|结论|已定|确认|decision|agreed|resolved|finding|结论摘要|风险|risk|注意|提醒)/i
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
function ownerOf(text) {
  const m = owner.exec(text)
  return m ? m.slice(1).find(Boolean) || '' : ''
}
function assigned(text) {
  if (flag.test(text)) return true
  if (
    decision.test(text) ||
    /^#{1,6}\s/.test(text) ||
    /\bversion\s+v?\d+\.\d+|\/commit\/[\da-f]{7,}/i.test(text)
  )
    return false
  const name = ownerOf(text)
  return !!name && !text.includes('@' + name + '/')
}
export function actionFrom(text, ref = null) {
  const done = /^\s*(?:[-*•]\s*)?\[[xX✓]\]|^(?:已完成|done)\b/i.test(text)
  return {
    id: id(),
    text:
      text
        .replace(
          /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]\s*)?(?:(?:todo|action(?: item)?|待办|行动项|任务)\s*[:：]\s*)?/i,
          '',
        )
        .trim() || text,
    owner: ownerOf(text),
    due: deadline.exec(text)?.[0] || '',
    done,
    ref,
  }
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
        owner: tidy(row.cells[person]),
        due: tidy(row.cells[due]),
        done: /^(done|completed|yes|true|完成|已完成|是|✓|1)$/i.test(tidy(row.cells[status])),
        ref: { source: src.id, line: row.line },
      })
      if (list.length > 2000) break
    }
  }
  for (const { text, ref } of candidates(sources)) {
    if (!assigned(text)) continue
    if (/^(?:待办|跟进|下一步|行动项|tasks|actions?|todo)\s*[:：]?\s*$/i.test(text)) continue
    list.push(actionFrom(text, ref))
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
      (decision.test(s) ? 10 : 0) +
      (terms.some((k) => s.toLowerCase().includes(k)) ? 6 : 0) +
      (/\d/.test(s) ? 2 : 0) +
      (s.length >= 16 && s.length < 240 ? 2 : 0) -
      (flag.test(s) ? 3 : 0)
    const best = relevant
      .filter((x) => kind !== 'actions' || decision.test(x.text))
      .map((item, i) => ({ item, i, score: score(item.text) }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .slice(0, kind === 'actions' ? 4 : Math.max(1, Math.min(6, Math.ceil(10 / sources.length))))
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
  if (/待办|行动项|任务清单|to[ -]?do|action items|minutes|会议纪要|分工/i.test(goal)) return 'actions'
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
