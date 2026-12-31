import { settingsForCalculation, chartIssue } from './categories.mjs'
import Decimal from 'decimal.js-light'
import { id, t, zh, fmt, requireThat, integer, tidy, displayName } from './common.mjs'

const Value = Decimal.clone({ precision: 32, rounding: Decimal.ROUND_HALF_UP })
const missing = /^(?:\s*|n\/?a|none|null|nan|#n\/a|-+|—|未填|缺失|未知)$/i
export const blank = (v) => v == null || (typeof v === 'string' && missing.test(v.trim()))
export const ops = () => ({
  sum: t('Sum', '求和'),
  avg: t('Average', '平均值'),
  count: t('Count rows', '记录数'),
  distinct: t('Distinct values', '去重计数'),
  min: t('Minimum', '最小值'),
  max: t('Maximum', '最大值'),
})
export const periods = () => ({
  raw: t('As recorded', '原值'),
  month: t('Month', '按月'),
  quarter: t('Quarter', '按季度'),
  year: t('Year', '按年'),
  day: t('Day', '按日'),
})
export const tests = () => ({
  ne: t('is not', '排除'),
  eq: t('is', '等于'),
  contains: t('contains', '包含'),
  notContains: t('excludes text', '不包含'),
  gt: t('greater than', '大于'),
  ge: t('at least', '不小于'),
  lt: t('less than', '小于'),
  le: t('at most', '不大于'),
  present: t('has a value', '有值'),
  empty: t('is empty', '为空'),
})
export function numeric(value) {
  if (typeof value === 'number')
    return Number.isFinite(value) && Math.abs(value) < 1e100 ? new Value(value) : null
  let s = String(value ?? '')
    .trim()
    .normalize('NFKC')
    .replace(/−/g, '-')
  if (!s || s.length > 100) return null
  const accounting = s[0] === '(' && s.endsWith(')')
  if (accounting) s = s.slice(1, -1)
  s = s.replace(/^([+-]?)\s*[$¥€£₹]\s*/, '$1').trim()
  const percent = s.endsWith('%')
  if (percent) s = s.slice(0, -1).trim()
  if (accounting && /^[+-]/.test(s)) return null
  if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d{1,2})?$/i.test(s)) return null
  const n = new Value(s.replace(/,/g, '').replace(/^\+/, '')),
    result = accounting ? n.neg() : n
  if (result.abs().gte('1e100')) return null
  return percent ? result.div(100) : result
}
export function dateKey(value, period) {
  const s = tidy(value)
  if (!period || period === 'raw') return s
  const parts = /^(\d{4})[-/.年](\d{1,2})(?:[-/.月](\d{1,2})日?)?(?:[T\s].*)?月?$/.exec(s)
  if (!parts) return null
  const [, a, b, c] = parts,
    year = Number(a),
    month = Number(b),
    day = Number(c || 1)
  if (
    year < 1000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > new Date(Date.UTC(year, month, 0)).getUTCDate() ||
    (period === 'day' && !c)
  )
    return null
  const prefix = a + '-' + b.padStart(2, '0')
  return period === 'month'
    ? prefix
    : period === 'quarter'
      ? a + ' Q' + Math.ceil(month / 3)
      : period === 'year'
        ? a
        : prefix + '-' + c.padStart(2, '0')
}
const amounts =
  /销售额|营收|收入|金额|成交额|数量|费用|利润|成本|销量|总价|分数|访问量|订单数|\b(?:sales|revenue|amount|profit|value|score|total|price|cost|qty|quantity)\b/i
const categ =
  /区域|地区|城市|部门|类别|渠道|产品|品类|负责人|门店|国家|种类|\b(?:region|category|city|country|species|team|product|department|channel|market|segment|store)\b/i
const identifier = /编号|序号|号码|手机|电话|邮编|\b(?:id|code|zip|year|day|month|number|phone)\b/i
export function describe(table) {
  return table.headers.map((name, col) => {
    const vals = table.rows
      .slice(0, 500)
      .map((r) => r.cells[col])
      .filter((v) => !blank(v))
    const n = vals.length
    const date = n > 0 && vals.filter((v) => dateKey(v, 'month')).length >= n * 0.75
    const number = !date && n > 0 && vals.filter((v) => numeric(v) !== null).length >= n * 0.7
    return { name, col, date, number, unique: new Set(vals).size, empty: !n }
  })
}
// Exports have one row per original group and a separate count column.
// Averages and distinct counts are not additive across groups.
export function exportedSeries(table, goal = '') {
  if (!/^(analysis|分析)\s*\d+$/i.test(table.tab || '') || table.headers.length !== 3) return ''
  const [, name, count] = table.headers
  if (!/^(Rows|记录数)(?: \(\d+\))?$/i.test(count)) return ''
  let op
  if (/^(Count rows|记录数)$/i.test(name) || / · (Sum|求和)$/i.test(name)) op = 'sum'
  else if (/ · (Minimum|最小值)$/i.test(name)) op = 'min'
  else if (/ · (Maximum|Average|Distinct values|最大值|平均值|去重计数)$/i.test(name)) op = 'max'
  else return ''
  // A request mentioning an average may be naming the existing column.
  // Its rows are groups, not observations with equal weights.
  const lowest = /最低|最小|最少|\b(?:min|minimum|smallest|lowest|fewest)\b/i.test(goal)
  const highest = /最高|最大|最多|\b(?:max|maximum|largest|highest|most)\b/i.test(goal)
  return lowest === highest ? op : lowest ? 'min' : 'max'
}
export function suggest(table, goal = '') {
  const cols = describe(table),
    words = goal.toLowerCase()
  const series = exportedSeries(table, goal)
  if (series) {
    return filterSuggestion(table, cols, goal, {
      id: id(),
      source: table.id,
      key: 0,
      secondary: -1,
      metric: 1,
      op: series,
      period: 'raw',
      filters: [],
      sort: series === 'min' ? 'asc' : 'desc',
    })
  }
  // Row counts have no numeric target. A numeric field such as a magnitude
  // or store number remains a valid grouping column.
  const countRows = /计数|多少条|记录数|行数|\bcount\b|number of (?:rows|records)/i.test(goal)
  const distinct = /去重|不重复|\b(?:distinct|unique)\b/i.test(goal)
  const average = /平均|均值|\b(?:average|mean|avg)\b/i.test(goal)
  const frequency = countRows && !distinct && !average
  const normalized = ' ' + words.replace(/[^a-z\d_]+/g, ' ') + ' '
  const mentioned = (c) => {
    const name = c.name.toLowerCase()
    return /^[a-z\d_ ]+$/.test(name) ? normalized.includes(' ' + name + ' ') : words.includes(name)
  }
  const groupNames = [
    ...words.matchAll(
      /(?:\b(?:by|per|for each)\b|按照?|每个|每种|各个)\s*["“‘'「【]?([^,，。；;?!？！\n]+)/gi,
    ),
  ].map((x) => x[1].trim())
  const explicit = cols
    .filter(
      (c) =>
        !c.empty &&
        mentioned(c) &&
        groupNames.some((v) => {
          const name = c.name.toLowerCase()
          return v.startsWith(name) && !(/[a-z\d_]$/.test(name) && /^[a-z\d_]/.test(v.slice(name.length)))
        }),
    )
    .sort((a, b) => b.name.length - a.name.length)[0]
  const choose = (a, score) => a.map((c) => ({ c, score: score(c) })).sort((a, b) => b.score - a.score)[0]?.c
  const metric = frequency
    ? undefined
    : choose(
        cols.filter((c) => c !== explicit && (distinct ? !c.empty : c.number)),
        (c) =>
          (mentioned(c) ? 50 + c.name.length : 0) +
          (amounts.test(c.name) ? 20 : 0) -
          (identifier.test(c.name) && !distinct ? 60 : 0) +
          Math.min(5, c.unique / 5),
      )
  const key =
    explicit ||
    choose(
      cols.filter((c) => c !== metric && !c.empty),
      (c) =>
        (mentioned(c) ? 60 : 0) +
        (categ.test(c.name) ? 18 : 0) +
        (c.date && /月|month|quarter|year|季度/i.test(goal) ? 100 : 0) +
        (c.unique > 1 && c.unique < 40 ? 7 : 0) -
        (c.number ? 16 : 0) -
        (identifier.test(c.name) ? 10 : 0),
    )
  const question = ops()
  const op =
    average && metric
      ? 'avg'
      : distinct && metric
        ? 'distinct'
        : frequency || !metric || identifier.test(metric.name)
          ? 'count'
          : /最大值|maximum/i.test(goal)
            ? 'max'
            : /最小值|minimum/i.test(goal)
              ? 'min'
              : 'sum'
  const period = key?.date
    ? /季度|quarter/i.test(goal)
      ? 'quarter'
      : /按年|by year/i.test(goal)
        ? 'year'
        : /按日|按天|daily/i.test(goal)
          ? 'day'
          : 'month'
    : 'raw'
  const onePerRow =
    op === 'count' && key && !key.date && !mentioned(key) && key.unique === table.rows.length && !goal.trim()
  const view = {
    id: id(),
    source: table.id,
    key: onePerRow ? -1 : (key?.col ?? -1),
    secondary: -1,
    metric: metric?.col ?? 0,
    op: Object.hasOwn(question, op) ? op : 'count',
    period,
    filters: [],
    sort: op === 'min' ? 'asc' : 'desc',
  }
  return filterSuggestion(table, cols, goal, view)
}

function filterSuggestion(table, cols, goal, view) {
  // Only suggest a filter when the requested exclusion exactly names an existing category.
  for (const match of goal.matchAll(
    /(?:排除|剔除|不含|exclude|excluding|without)\s*["“']?([\p{L}\d._-]+)/giu,
  )) {
    const token = match[1].toLowerCase()
    const hits = cols.filter(
      (c) => !c.number && table.rows.some((r) => tidy(r.cells[c.col]).toLowerCase() === token),
    )
    if (hits.length === 1 && view.filters.length < 6)
      view.filters.push({ col: hits[0].col, test: 'ne', value: match[1] })
  }
  return view
}

export function matchFilter(f, cell) {
  const v = tidy(cell),
    s = tidy(f.value)
  const a = v.toLowerCase(),
    b = s.toLowerCase()
  switch (f.test) {
    case 'ne':
      return a !== b
    case 'eq':
      return a === b
    case 'contains':
      return a.includes(b)
    case 'notContains':
      return !a.includes(b)
    case 'present':
      return !blank(v)
    case 'empty':
      return blank(v)
    default: {
      const x = numeric(v),
        y = numeric(s)
      if (x === null || y === null) return false
      return f.test === 'gt' ? x.gt(y) : f.test === 'ge' ? x.gte(y) : f.test === 'le' ? x.lte(y) : x.lt(y)
    }
  }
}
export function checkView(table, view) {
  const good = (i) => integer(i, 0, table.headers.length - 1)
  requireThat(table.kind === 'table' && table.id === view.source, t('Select a sheet.', '请选择工作表。'))
  requireThat(
    (view.key === -1 || good(view.key)) &&
      (view.secondary === -1 || good(view.secondary)) &&
      good(view.metric),
    t('Map the missing columns before running.', '请先匹配缺失的列。'),
  )
  requireThat(
    view.secondary === -1 || view.key !== view.secondary,
    t('Choose two different groups.', '两级分组不能相同。'),
  )
  requireThat(
    Object.hasOwn(ops(), view.op) &&
      Object.hasOwn(periods(), view.period) &&
      ['asc', 'desc', 'name', 'order'].includes(view.sort) &&
      Array.isArray(view.filters) &&
      view.filters.length <= 6,
    t('Unsupported analysis settings.', '统计设置不受支持。'),
  )
  for (const f of view.filters) {
    requireThat(
      good(f.col) && Object.hasOwn(tests(), f.test) && typeof f.value === 'string' && f.value.length <= 300,
      t('Invalid filter column.', '筛选列无效。'),
    )
    if (!['empty', 'present'].includes(f.test))
      requireThat(tidy(f.value), t('Enter a filter value first.', '请先填写筛选值。'))
    if (['gt', 'ge', 'lt', 'le'].includes(f.test))
      requireThat(numeric(f.value) !== null, t('The filter requires a number.', '请填写数字作为比较条件。'))
  }
}
function emptyGroup() {
  return { n: 0, sum: new Value(0), min: null, max: null, unique: null }
}
function add(g, op, value) {
  g.n++
  if (op === 'count') return
  if (op === 'distinct') {
    ;(g.unique ??= new Set()).add(value)
    return
  }
  if (g.min === null || value.lt(g.min)) g.min = value
  if (g.max === null || value.gt(g.max)) g.max = value
  g.sum = g.sum.add(value)
}
function finish(g, op) {
  if (!g.n) return null
  const v =
    op === 'count'
      ? g.n
      : op === 'distinct'
        ? g.unique.size
        : op === 'avg'
          ? g.sum.div(g.n)
          : op === 'sum'
            ? g.sum
            : g[op]
  return typeof v === 'number' ? v : v.toSignificantDigits(15).toNumber()
}
export const statusNames = () => ({
  used: t('Included', '已计入'),
  filtered: t('Filtered out', '已筛除'),
  missing: t('No value', '缺少数值'),
  invalid: t('Not numeric', '非数字'),
  undated: t('Unrecognized date', '日期无法识别'),
})
export function analyze(table, view) {
  checkView(table, view)
  const { chart, title, map: translateCategory, mapping } = settingsForCalculation(view)
  const map = new Map(),
    all = emptyGroup()
  const reasons = { used: 0, filtered: 0, missing: 0, invalid: 0, undated: 0 }
  const { metric, key, secondary, op } = view
  const issues = { missingKey: 0 },
    records = []
  const perc =
    op !== 'distinct' &&
    op !== 'count' &&
    table.rows.slice(0, 40).some((r) => String(r.cells[metric]).trim().endsWith('%'))
  for (const row of table.rows) {
    const cells = row.cells,
      raw = cells[metric]
    let reason = 'used',
      v,
      group
    if (!view.filters.every((f) => matchFilter(f, cells[f.col]))) reason = 'filtered'
    else if (op !== 'count' && blank(raw)) reason = 'missing'
    else {
      v = op === 'distinct' ? tidy(raw) : op === 'count' ? 1 : numeric(raw)
      if (v === null) reason = 'invalid'
    }
    if (reason === 'used') {
      const parts = []
      for (const col of [key, secondary]) {
        if (col === -1) continue
        const cell = cells[col]
        const part = blank(cell) ? '' : dateKey(cell, col === key ? view.period : 'raw')
        if (part === null) {
          reason = 'undated'
          break
        }
        parts.push(col === key ? translateCategory(part) : part)
      }
      if (reason === 'used') {
        if (parts.includes('')) issues.missingKey++
        group = JSON.stringify(parts)
        if (!map.has(group)) map.set(group, { ...emptyGroup(), key: group, parts, lines: [] })
        const g = map.get(group)
        g.lines.push(row.line)
        add(g, op, v)
        add(all, op, v)
      }
    }
    reasons[reason]++
    records.push({ row, reason, group })
  }
  const groups = [...map.values()].map((g) => ({
    key: g.key,
    parts: g.parts,
    label: g.parts.map((p) => p || t('(Blank)', '（空白）')).join(' · ') || t('All rows', '全部记录'),
    n: g.n,
    lines: g.lines,
    value: finish(g, op),
  }))
  const byName = (a, b) => a.label.localeCompare(b.label, zh ? 'zh' : 'en', { numeric: true })
  if (view.sort !== 'order')
    groups.sort(
      view.sort === 'name'
        ? byName
        : (a, b) => (view.sort === 'asc' ? 1 : -1) * (a.value - b.value) || byName(a, b),
    )
  const highest = groups.reduce((a, b) => (!a || b.value > a.value ? b : a), null)
  const lowest = groups.reduce((a, b) => (!a || b.value < a.value ? b : a), null)
  const labels = groups.filter((x) => x.value === highest?.value)
  const total = finish(all, op)
  const imported = metric === 1 && exportedSeries(table)
  const label =
    op === 'count'
      ? ops().count
      : imported === op && (op === 'sum' || table.headers[metric].endsWith(' · ' + ops()[op]))
        ? table.headers[metric]
        : table.headers[metric] + ' · ' + ops()[op]
  const axis =
    [key, secondary]
      .filter((k) => k >= 0)
      .map((k) => (k === key && mapping ? mapping.name : table.headers[k]))
      .join(' / ') || t('All rows', '全部记录')
  const filters = view.filters
    .map((f) =>
      [table.headers[f.col], tests()[f.test], ['empty', 'present'].includes(f.test) ? '' : f.value]
        .join(' ')
        .trim(),
    )
    .join(' · ')
  const method = [
    displayName(table),
    table.amended ? fmt(table.amended) + t(' corrections', ' 处修正') : '',
    mapping ? table.headers[key] + ' → ' + axis : axis,
    view.period === 'raw' ? '' : periods()[view.period],
    label,
    filters,
  ]
    .filter(Boolean)
    .join('  /  ')
  const show = (value) => renderValue(value, perc)
  function describeCount() {
    const amount = show(highest.value)
    if (labels.length === groups.length && highest.value === 1)
      return t(
        'Each group appears once · ' + fmt(groups.length) + ' groups',
        fmt(groups.length) + ' 个分组各有 1 条记录',
      )
    if (labels.length > 1)
      return t(
        fmt(labels.length) + ' groups tie at ' + amount + ' rows',
        fmt(labels.length) + ' 组并列最多，每组 ' + amount + ' 条',
      )
    return t(
      highest.label + ' appears most often · ' + amount + ' rows',
      highest.label + ' 出现最多，共 ' + amount + ' 条',
    )
  }
  function describeMinimum() {
    const value = show(lowest.value)
    const n = groups.filter((g) => g.value === lowest.value).length
    return n === 1
      ? t(lowest.label + ' is lowest at ' + value, lowest.label + ' 最低，为 ' + value)
      : t(fmt(n) + ' groups tie for lowest at ' + value, fmt(n) + ' 组并列最低，均为 ' + value)
  }
  const headline =
    highest === null
      ? t('No matching records', '没有可统计的记录')
      : groups.length === 1
        ? (key < 0 ? '' : highest.label + ' · ') + label + ' ' + show(total)
        : op === 'min'
          ? describeMinimum()
          : op === 'count'
            ? describeCount()
            : zh
              ? labels.length > 1
                ? labels.length + ' 组并列最高，均为 ' + show(highest.value)
                : highest.label + ' 最高，为 ' + show(highest.value)
              : labels.length > 1
                ? labels.length + ' groups tie at ' + show(highest.value)
                : highest.label + ' leads at ' + show(highest.value)
  const issue = chartIssue(chart, op, groups, total)
  requireThat(!issue, issue)
  return {
    groups,
    chart,
    title,
    mapping,
    total,
    reasons,
    issues,
    records,
    highest,
    lowest,
    ties: labels.length,
    label,
    axis,
    filters,
    method,
    headline,
    perc,
  }
}
export function renderValue(v, percent = false) {
  if (v === null || v === undefined) return '—'
  if (percent) return fmt(v * 100, 4) + '%'
  return v !== 0 && Math.abs(v) < 0.0001
    ? v.toPrecision(5)
    : fmt(v, Math.abs(v) < 1 ? 5 : Math.abs(v) < 1000 ? 4 : Math.abs(v) < 100000 ? 3 : 2)
}
