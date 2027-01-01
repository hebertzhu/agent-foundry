import { tidy, t, requireThat, displayName, limits, cut } from './common.mjs'
import { reheader, uniqueHeaders, makeTable } from './inputs.mjs'
import { keyOf, tableChanges } from './compare.mjs'

const emptyName = /^(?:column|列)\s*\d+$/i
const numeric = /^[+−-]?[$¥]?\s*\d[\d .,:/%-]*$/
const generic =
  /^(?:id|key|number|code|name|reference|item|no|store|country|date|time|month|year|source|sku|email|order|product|region|area|品名|名称|订单|编号|门店|项目|型号|区域|地区|物种|国家|科目|月份|日期|时间|类别|来源|产品|单位|客户|姓名|店号|年|月)$/i
const marker =
  /(?:编号|代码|编码|单号|货号|店号|条码|工号|日期|月份|门店|姓名|sku|identifier|(?:^|[^a-z])(?:id|no|ref|code|isbn|part|store|item|date|month|year|source)(?:$|[^a-z])|[a-z]Id$)/
const mutable =
  /(?:^|[^a-z])(?:mean|amount|price|sum|total|count|qty|cost|balance|revenue|status|average|paid|sales|rate|value|units?|change|profit|quantity)(?:$|[^a-z])|销量|销售|金额|平均|费用|单价|预算|总价|数量|余额|状态|备注/i
const label = (v) =>
  tidy(v)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_.#()[\]：:/-]+/g, '')
function fieldName(s) {
  return label(s).replace(/^(.{2,}?)(?:number|id|编号|号码)$/i, '$1')
}
const present = (v) => tidy(v) !== ''

export function guessHeader(table) {
  const n = table.headers.length
  const current = table.headerLine
  if (!current || n < 2 || table.rows.length < 2) return current
  const rows = [{ line: current, cells: table.headers }, ...table.rows.slice(0, 32)]
  let best = current,
    high = 0
  for (let k = 0; k < Math.min(25, rows.length - 1); k++) {
    const v = rows[k].cells.map(tidy).filter((c) => c && !emptyName.test(c))
    const words = v.filter((c) => !numeric.test(c) && c.length < 72)
    if (words.length < 2) continue
    const likely = words.filter(
      (c) => generic.test(label(c)) || marker.test(c.toLowerCase()) || mutable.test(c),
    )
    const pure = words.length / v.length
    const score =
      (2 * words.length) / n +
      pure +
      Math.min(2, likely.length) * 0.55 +
      (new Set(words).size === words.length ? 0.45 : 0) +
      (k === 0 ? 1.12 : 0) -
      k * 0.025
    if (score > high) {
      high = score
      best = rows[k].line
    }
  }
  return best
}
export function withHeader(source, line = guessHeader(source)) {
  if (source.kind !== 'table' || source.headerLine === line) return source
  return reheader(source, line)
}
export function mappedColumns(a, b) {
  const pairs = [],
    picked = new Set()
  const same = (f, v, w) => !!f(v) && f(v) === f(w)
  for (const f of [tidy, label, fieldName]) {
    for (let i = 0; i < a.headers.length; i++) {
      if (pairs.some((pair) => pair[0] === i)) continue
      const j = b.headers.findIndex((h, k) => !picked.has(k) && same(f, a.headers[i], h))
      if (j < 0) continue
      if (
        f !== tidy &&
        (a.headers.filter((h) => same(f, a.headers[i], h)).length !== 1 ||
          b.headers.filter((h) => same(f, b.headers[j], h)).length !== 1)
      )
        continue
      picked.add(j)
      pairs.push([i, j])
    }
  }
  return pairs.sort((p, q) => p[0] - q[0])
}
function distinctKeys(rows, columns) {
  const s = new Set()
  for (const row of rows) {
    const value = keyOf(row, columns, {})
    if (value) s.add(value)
  }
  return s
}
function rankKeys(a, b, pairs) {
  const l = a.rows,
    r = b.rows
  // Prefer a declared identifier, including collisions, over a unique person
  // name, status or amount that happens to line up on this import.
  const declared = pairs.filter(([i, j]) =>
    [a.headers[i], b.headers[j]].some((h) =>
      /^(?:id|sku|uuid|isbn|identifier|编号|店号|工号|货号|编码)$/i.test(label(h)),
    ),
  )
  if (declared.length === 1) return declared
  if (l.length + r.length > 100000) {
    // Avoid a full cartesian search on a large file. Offer structurally named
    // identifiers only, then measure all rows with the selected combination.
    const identifiers = pairs.filter(
      ([i]) =>
        !mutable.test(a.headers[i]) &&
        (marker.test(a.headers[i].toLowerCase()) || generic.test(label(a.headers[i]))),
    )
    return identifiers.length ? identifiers.slice(0, 2) : pairs.slice(0, 1)
  }
  function score(combination) {
    const x = distinctKeys(
      l,
      combination.map((p) => p[0]),
    )
    const y = distinctKeys(
      r,
      combination.map((p) => p[1]),
    )
    let common = 0
    for (const v of x) if (y.has(v)) common++
    const ratio = Math.min(x.size / l.length, y.size / r.length)
    const affinity = common / Math.min(l.length, r.length)
    return ratio * 6 + affinity * 2 + (ratio === 1 ? 1.7 : 0) - 0.35 * (combination.length - 1)
  }
  const ranked = pairs
    .map((pair) => {
      const h = a.headers[pair[0]]
      let priority = mutable.test(h) ? -6 : marker.test(h.toLowerCase()) || generic.test(label(h)) ? 1 : 0
      if (/(^|\W)(id|sku|key|ref|vch no)(\W|$)|号$|编码$|编号$|代码$/i.test(h)) priority += 1.5
      if (emptyName.test(h)) priority -= 2
      return { pair, priority }
    })
    .sort((p, q) => q.priority - p.priority)
    .slice(0, 16)
  let best,
    high = -Infinity
  const test = (list) => {
    const keys = list.map((v) => v.pair)
    const value = score(keys) + list.reduce((n, v) => n + v.priority, 0) / list.length
    if (value > high + 1e-8) {
      best = keys
      high = value
    }
  }
  for (const v of ranked) test([v])
  const subset =
    high >= 10.7 ? [] : ranked.filter((v) => v.priority >= 0).slice(0, l.length + r.length > 150000 ? 3 : 7)
  for (let i = 0; i < subset.length; i++) for (const u of subset.slice(i + 1)) test([subset[i], u])
  return best.sort((p, q) => p[0] - q[0])
}
export function suggestMatch(a, b) {
  const rule = { before: a.id, after: b.id }
  if (a.kind === 'text') return rule
  const pairs = mappedColumns(a, b)
  const keys = pairs.length ? rankKeys(a, b, pairs) : [[0, 0]]
  return { ...rule, keys, values: pairs.filter((p) => !keys.includes(p)), digits: false, fold: false }
}
export function betterMatch(a, b, rule, c) {
  if (rule.digits || c.added + c.removed + c.uncertain === 0) return
  const n = tableChanges(a, b, { ...rule, digits: true }, true).counts
  if (n.matched > c.matched) return n
}
export function canCompare(sources) {
  return ['table', 'text'].some((k) => sources.filter((s) => s.kind === k).length >= 2)
}
export function preferredPair(sources, kind = '') {
  const tables = sources.filter((s) => s.kind === 'table'),
    texts = sources.filter((s) => s.kind === 'text')
  if (kind === 'text') return texts.slice(0, 2)
  if (kind === 'table') return tables.slice(0, 2)
  return (tables.length >= 2 ? tables : texts).slice(0, 2)
}
import { crossSourceGoal } from './intent.mjs'
export function inferComparison(sources, goal = '', choice = '') {
  if (choice === 'compare') return true
  if (choice && choice !== 'auto') return false
  const explicit =
    /(比较|比对|对比|对照|核对两|差异|变动|有哪些变化|哪里变了|对账|新增.+移除|compare|what.changed|reconcil|diff\b)/i.test(
      goal,
    )
  if (!canCompare(sources)) return false
  if (
    sources.every((s) => s.kind === 'text') &&
    crossSourceGoal(goal) &&
    !/修订|版本|增删|before and after|revisions?|changes? between versions/i.test(goal)
  )
    return false
  if (explicit) return true
  if (tidy(goal)) return false
  const [a, b] = preferredPair(sources)
  if (a.kind === 'text') return sources.length === 2
  if (sources.filter((x) => x.kind === 'table').length !== 2) return false
  const left = withHeader(a),
    right = withHeader(b)
  return mappedColumns(left, right).length > 0 || (left.headers.length <= 3 && right.headers.length <= 3)
}

export function joinTable(result, cols) {
  const { before: a, after: b, entries } = result
  const connected = new Map()
  for (const e of entries) if (e.from) connected.set(e.from, e)
  requireThat(
    cols.length && cols.every((i) => Number.isInteger(i) && b.headers[i]),
    t('Choose fields from the second table.', '请从第二张表选择要补充的字段。'),
  )
  const headers = uniqueHeaders([
    ...a.headers,
    ...cols.map((i) => b.headers[i]),
    t('Match', '匹配结果'),
    t('Left row', '原表行'),
    t('Right row', '对应行'),
  ])
  const rows = a.rows.map((row, i) => {
    const e = connected.get(row)
    const state = e.to
      ? t('Matched', '匹配')
      : e.type === 'uncertain'
        ? t('Needs review', '待核对')
        : t('Not found', '未找到')
    return {
      line: i + 2,
      cells: [...row.cells, ...cols.map((j) => e.to?.cells[j] ?? ''), state, row.line, e.to?.line ?? ''],
    }
  })
  const label = cut(displayName(a), 100) + ' + ' + cut(displayName(b), 100)
  return makeTable(label, [{ line: 1, cells: headers }, ...rows])
}
export function stackTables(sources, columns) {
  requireThat(
    sources.length >= 2 && sources.every((s) => s.kind === 'table') && columns.length,
    t('Select at least two tables and one field.', '请至少选两张表和一个字段。'),
  )
  const n = sources.reduce((a, s) => a + s.rows.length, 0)
  requireThat(
    n <= limits.rows && n * (columns.length + 2) <= limits.cells && columns.length + 2 <= limits.cols,
    t(
      'Too many cells for one result. Select fewer tables or fields.',
      '合并后超出单表限制，请少选一些工作表或字段。',
    ),
  )
  const names = columns.map((i) => sources[0].headers[i])
  const rows = [
    { line: 1, cells: uniqueHeaders([...names, t('Source sheet', '来源表'), t('Source row', '来源行')]) },
  ]
  for (const table of sources) {
    const map = new Map(table.headers.map((v, i) => [v.toLowerCase(), i]))
    const cols = names.map((h) => map.get(h.toLowerCase()))
    const source = table.tab && sources.every((s) => s.name === table.name) ? table.tab : displayName(table)
    for (const r of table.rows)
      rows.push({ line: rows.length + 1, cells: [...cols.map((c) => r.cells[c] ?? ''), source, r.line] })
  }
  return makeTable(t('Combined rows', '合并明细'), rows)
}
