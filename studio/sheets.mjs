import { describe, exportedSeries } from './analysis.mjs'
import { tidy, displayName } from './common.mjs'

// Classify the structure, not just the tab name. A user may have a real data
// sheet named "Report" or "Sources". These helpers never reorder the import.
export function sheetRole(table) {
  const tab = table.tab || ''
  const headers = table.headers.join('|')
  if (exportedSeries(table)) return 'series'
  if (/^(Report|报告)$/i.test(tab) && ['Field|Details', '项目|内容'].includes(headers)) return 'cover'
  if (/^(Evidence|依据)\s*\d+$/i.test(tab) && /^(?:Row\|Status|行号\|(?:修正后)?计入情况)/i.test(headers))
    return 'evidence'
  if (
    /^(?:Sources|来源|Corrections|修正记录|Notes & excerpts|摘录与笔记|Category key \d+|分类对照 \d+|引用原文|Quoted passages)$/i.test(
      tab,
    ) &&
    /^(?:Material\|Units\|Count|材料\|类型\|数量|Source\|Row\|Column|来源\|行号\|列名|Text\|Source|内容\|来源|来源\|原文|Source\|Quote)/i.test(
      headers,
    )
  )
    return 'register'
  if (/^(?:分类对照|Category key)\s*\d+$/i.test(tab) && table.headers.length === 2) return 'register'
  if (
    table.headers.some((h) => /^(task|todo|action item|待办|任务|行动项)$/i.test(h)) ||
    (table.headers.some((h) => /^(action|item|事项|任务名称|工作项)$/i.test(h)) &&
      table.headers.some((h) => /owner|assignee|due|deadline|负责人|截止|进度/i.test(h)))
  )
    return 'tasks'
  return 'data'
}

const profiles = new WeakMap()
function characteristics(table) {
  if (profiles.has(table)) return profiles.get(table)
  const cols = describe(table)
  const role = sheetRole(table)
  const metric = cols.some(
    (c) => c.number && !/^(编号|行号|序号|年份|手机|邮编|电话|row|id|year|phone|zip)$/i.test(c.name),
  )
  const repeated = cols.some(
    (c) => !c.number && !c.date && c.unique > 1 && c.unique < Math.min(500, table.rows.length),
  )
  const notes =
    /^(?:说明|封面|使用说明|目录|read ?me|instructions?|legend|contents|cover|index|notes?)$/i.test(
      table.tab || '',
    )
  const rank =
    role === 'series'
      ? 9
      : role === 'tasks'
        ? 8
        : role === 'cover' || role === 'register'
          ? -4
          : role === 'evidence'
            ? -2
            : (metric ? 4 : 0) + (repeated ? 2 : 0) + (table.rows.length > 1 ? 1 : 0) - (notes ? 4 : 0)
  const fields = cols
    .map((c) => (role === 'series' ? c.name.split(' · ')[0] : c.name).trim().toLowerCase())
    .filter((x) => x.length >= 2)
  const v = { rank, role, fields }
  profiles.set(table, v)
  return v
}
function mentioned(words, name) {
  if (!name || name.length < 2) return false
  const token = name.toLowerCase()
  if (!words.includes(token)) return false
  if (!/^[a-z\d_ ]+$/.test(token)) return true
  return (' ' + words.replace(/[^a-z\d_]+/g, ' ') + ' ').includes(' ' + token + ' ')
}
export function chooseTable(sources, goal = '', preferred = '') {
  const tables = sources.filter((s) => s.kind === 'table')
  if (tables.length < 2) return tables[0]
  const fixed = tables.find((x) => x.id === preferred)
  if (fixed) return fixed
  const text = tidy(goal).toLowerCase().slice(0, 4000)
  // Preserve file order on equally relevant files. An explicit request for
  // a tab or columns can take priority over the first useful worksheet.
  let best,
    points = -Infinity
  const firstFile = tables[0].name
  for (const table of tables) {
    const { rank, role, fields } = characteristics(table)
    let score = rank
    if (table.name === firstFile && rank >= 3) score += 7
    if (text) {
      const file = table.name.replace(/\.[^.]+$/, '')
      // A request to "make a report" must not choose the exported Report tab.
      const supporting = ['cover', 'register', 'evidence'].includes(role)
      if ((!supporting && mentioned(text, table.tab)) || mentioned(text, displayName(table))) score += 150
      if (mentioned(text, file)) score += 55
      if (!supporting) score += Math.min(4, fields.filter((h) => mentioned(text, h)).length) * 18
    }
    if (score > points) {
      best = table
      points = score
    }
  }
  return best
}

export function importedTitle(table, sources) {
  if (!table || !['series', 'tasks'].includes(sheetRole(table))) return ''
  const covers = sources.filter(
    (x) => x.kind === 'table' && x.name === table.name && sheetRole(x) === 'cover',
  )
  if (covers.length !== 1) return ''
  const [cover] = covers
  const [first, second] = cover.rows
  return first && second && /^(标题|title)$/i.test(first.cells[0]) && /^(类型|type)$/i.test(second.cells[0])
    ? tidy(first.cells[1])
    : ''
}
