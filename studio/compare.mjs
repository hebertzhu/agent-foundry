// Match identifiers as text. Never overwrite a record or guess which duplicate wins.
import { diffArrays } from 'diff'
import Decimal from 'decimal.js-light'
import { t, tidy, fmt, integer, requireThat, cut } from './common.mjs'
import { workingTable } from './adjustments.mjs'

const Amount = Decimal.clone({ precision: 38, rounding: Decimal.ROUND_HALF_UP })
const invalid = () => t('Check the comparison settings.', '请检查对照设置。')
const ok = (condition) => requireThat(condition, invalid())
const sourcesFor = (sources, rule) =>
  [rule?.before, rule?.after].map((k) => sources.find((src) => src.id === k))
export const operations = () => ({
  added: t('Added', '新增'),
  removed: t('Removed', '移除'),
  changed: t('Changed', '有变化'),
  uncertain: t('Needs review', '待核对'),
  same: t('Same', '一致'),
})
export function checkComparison(input, sources) {
  const [a, b] = sourcesFor(sources, input)
  ok(a && b && a !== b && a.kind === b.kind)
  const rule = { before: a.id, after: b.id }
  if (a.kind === 'text') return rule
  const left = new Set(),
    right = new Set()
  const columns = (list, min, max) => {
    ok(Array.isArray(list) && integer(list.length, min, max))
    return list.map((pair) => {
      ok(Array.isArray(pair) && pair.length === 2)
      const [i, j] = pair
      ok(
        integer(i, 0, a.headers.length - 1) &&
          integer(j, 0, b.headers.length - 1) &&
          !left.has(i) &&
          !right.has(j),
      )
      left.add(i)
      right.add(j)
      return [i, j]
    })
  }
  const keys = columns(input.keys, 1, 16),
    values = columns(input.values, 0, 256)
  ok(typeof input.digits === 'boolean' && typeof input.fold === 'boolean')
  ok(input.trim === undefined || typeof input.trim === 'boolean')
  return {
    ...rule,
    keys,
    values,
    digits: input.digits,
    fold: input.fold,
    ...(input.trim ? { trim: true } : {}),
  }
}
export function checkedPrice(price) {
  if (price == null) return null
  const amount = (v, max, min = 0, whole = false) => {
    const s = String(v ?? '')
    requireThat(
      (typeof v === 'number' || typeof v === 'string') &&
        /^\d{1,10}(?:\.\d{1,4})?$/.test(s) &&
        Number(v) >= min &&
        Number(v) <= max &&
        (!whole || Number.isInteger(+s)),
      t(
        'Check quantities and prices. Use up to four decimal places.',
        '请检查数量与单价，最多保留四位小数。',
      ),
    )
    return s
  }
  ok(['USD', 'CNY', 'EUR', 'GBP', 'JPY', 'HKD', 'CAD', 'AUD', 'INR'].includes(price.currency))
  ok(['round', 'ceil', 'floor'].includes(price.round))
  return {
    currency: price.currency,
    round: price.round,
    quantity: amount(price.quantity, 100000, 1, true),
    reserve: amount(price.reserve, 1000),
    old: amount(price.old, 1000000000),
    now: amount(price.now, 1000000000),
  }
}

export const trimmedKey = (v, rule) => {
  let x = String(v ?? '')
  if (!x.trim()) return ''
  if (rule.trim) x = x.trim()
  if (rule.digits && /^[0-9]+$/.test(x)) x = x.replace(/^0+(?=\d)/, '')
  return rule.fold ? x.toLowerCase() : x
}
export function keyOf(row, cols, rule) {
  if (cols.length === 1) return trimmedKey(row.cells[cols[0]], rule)
  const key = cols.map((i) => trimmedKey(row.cells[i], rule))
  return key.includes('') ? '' : JSON.stringify(key)
}
function index(rows, cols, rule) {
  const map = new Map()
  for (const row of rows) {
    const key = keyOf(row, cols, rule)
    if (!key) continue
    const item = map.get(key)
    if (!item) map.set(key, row)
    else if (Array.isArray(item)) item.push(row)
    else map.set(key, [item, row])
  }
  return map
}
function counter() {
  return {
    added: 0,
    removed: 0,
    changed: 0,
    uncertain: 0,
    same: 0,
    unpairedBefore: 0,
    unpairedAfter: 0,
    matched: 0,
    modifiedCells: 0,
  }
}
export function tableChanges(before, after, input, summaryOnly = false) {
  const rule = checkComparison(input, [before, after])
  ok(before.id === rule.before && after.id === rule.after && before.kind === 'table')
  const a = rule.keys.map((p) => p[0]),
    b = rule.keys.map((p) => p[1])
  const x = index(before.rows, a, rule),
    y = index(after.rows, b, rule)
  const counts = counter(),
    entries = []
  function record(type, from, to, fields, reason) {
    counts[type]++
    if (from && to) counts.matched++
    if (type === 'uncertain') counts[from ? 'unpairedBefore' : 'unpairedAfter']++
    if (fields) counts.modifiedCells += fields.length
    if (!summaryOnly) entries.push({ type, from, to, fields, reason })
  }
  for (const row of before.rows) {
    const key = keyOf(row, a, rule),
      found = y.get(key)
    if (!key || Array.isArray(x.get(key)) || Array.isArray(found)) {
      record('uncertain', row, null, null, key ? 'duplicate' : 'missing')
    } else if (!found) record('removed', row, null)
    else {
      let fields
      for (let i = 0; i < rule.values.length; i++) {
        const [c, d] = rule.values[i]
        if (String(row.cells[c] ?? '') !== String(found.cells[d] ?? '')) (fields ??= []).push(i)
      }
      record(fields ? 'changed' : 'same', row, found, fields)
    }
  }
  for (const row of after.rows) {
    const key = keyOf(row, b, rule),
      found = x.get(key)
    if (!key || Array.isArray(found) || Array.isArray(y.get(key))) {
      record('uncertain', null, row, null, key ? 'duplicate' : 'missing')
    } else if (!found) record('added', null, row)
  }
  return { before, after, rule, counts, entries }
}

// Keep sequence positions, including equal passages and repetitions.
// A replacement means adjacent edits, not a semantic equivalence assertion.
export function textChanges(before, after, options = {}) {
  ok(before.kind === 'text' && after.kind === 'text' && before.id !== after.id)
  const changes = diffArrays(
    before.units.map((u) => u.text),
    after.units.map((u) => u.text),
    { maxEditLength: 1800, timeout: 900, ...options },
  )
  requireThat(
    changes,
    t(
      'Too many edits for a reliable comparison. Compare shorter sections.',
      '变化太多，无法可靠完成对照。请分段比较。',
    ),
  )
  const entries = [],
    counts = counter()
  let l = 0,
    r = 0
  function take(type, from, to) {
    counts[type]++
    if (from && to) counts.matched++
    entries.push({ type, from, to })
  }
  for (let i = 0; i < changes.length;) {
    const part = changes[i]
    if (!part.removed && !part.added) {
      for (let n = 0; n < part.count; n++) take('same', before.units[l++], after.units[r++])
      i++
      continue
    }
    let dels = 0,
      adds = 0
    while (i < changes.length && (changes[i].removed || changes[i].added)) {
      const c = changes[i++]
      if (c.removed) dels += c.count
      else adds += c.count
    }
    for (let n = 0; n < Math.max(dels, adds); n++) {
      const a = n < dels ? before.units[l++] : null,
        b = n < adds ? after.units[r++] : null
      take(a && b ? 'changed' : a ? 'removed' : 'added', a, b)
    }
  }
  ok(l === before.units.length && r === after.units.length)
  return { before, after, rule: { before: before.id, after: after.id }, counts, entries }
}
export function rowId(entry) {
  return 'l' + (entry.from?.line || 0) + 'r' + (entry.to?.line || 0)
}
export function compareSources(a, b, rule) {
  return a.kind === 'text' ? textChanges(a, b) : tableChanges(a, b, rule)
}
const cache = new WeakMap()
export function comparison(report) {
  const v = report.comparison
  if (!v) return null
  const token = JSON.stringify([v, report.edits])
  const saved = cache.get(report)
  if (saved?.token === token && saved.sources === report.sources) return saved.value
  const value = compareSources(workingTable(report, v.before), workingTable(report, v.after), v)
  cache.set(report, { token, sources: report.sources, value })
  return value
}

export function costs(result, input) {
  if (!input) return null
  const p = checkedPrice(input)
  ok(result.before.kind === 'table')
  const mode = { round: Amount.ROUND_HALF_UP, ceil: Amount.ROUND_CEIL, floor: Amount.ROUND_FLOOR }[p.round]
  const amount = (n, rate) => {
    const units = new Amount(n)
      .times(p.quantity)
      .times(new Amount(p.reserve).div(100).plus(1))
      .toDecimalPlaces(0, mode)
    const total = units.times(rate).toDecimalPlaces(2)
    requireThat(total.lt('1000000000000'), t('Total exceeds the supported range.', '金额过大，请缩小范围。'))
    return { n, units: units.toNumber(), rate: new Amount(rate).toNumber(), total: total.toFixed(2) }
  }
  const a = result.counts.matched + result.counts.removed,
    b = result.counts.matched + result.counts.added
  const before = amount(a, p.old),
    after = amount(b, p.now),
    step = amount(b, p.old)
  const diff = (x, y) => new Amount(x).minus(y).toFixed(2)
  return {
    before,
    after,
    unitDelta: after.units - before.units,
    priceDelta: new Amount(p.now).minus(p.old).toString(),
    delta: diff(after.total, before.total),
    volume: diff(step.total, before.total),
    rate: diff(after.total, step.total),
    excluded: result.counts.uncertain,
    price: p,
  }
}
export function matchedKey(result, entry, side = entry.to ? 1 : 0, limit = 124) {
  const row = side ? entry.to : entry.from
  if (!row) return ''
  if (result.before.kind === 'text') return cut(row.text, limit)
  return cut(
    result.rule.keys.map((p) => tidy(row.cells[p[side]]) || t('(blank)', '（空白）')).join(' · '),
    limit,
  )
}
export function comparisonTitle(result) {
  const c = result.counts,
    table = result.before.kind === 'table'
  const parts = []
  if (c.added) parts.push(t(fmt(c.added) + ' added', '新增 ' + fmt(c.added) + (table ? ' 条' : ' 处')))
  if (c.removed)
    parts.push(t(fmt(c.removed) + ' removed', '移除 ' + fmt(c.removed) + (table ? ' 条' : ' 处')))
  if (c.changed)
    parts.push(t(fmt(c.changed) + ' changed', fmt(c.changed) + (table ? ' 条记录有变化' : ' 处修改')))
  if (c.uncertain) parts.push(t(fmt(c.uncertain) + ' rows to review', fmt(c.uncertain) + ' 行待核对'))
  return parts.length
    ? parts.join(t(', ', '，'))
    : table
      ? t(
          'All ' + fmt(c.same) + ' records agree on the selected fields',
          fmt(c.same) + ' 条记录在所选字段上一致',
        )
      : t('The extracted text matches', '提取的正文一致')
}
