import { measures, predicates, extendedView, countMeasure, validDecimals } from './measurements.mjs'

// Project-independent, portable settings. Project files, source excerpts, results,
// account configuration and credentials are deliberately absent from this schema.
export function cleanMethod(raw) {
  function check(value) {
    if (!value) throw Error('Invalid or unsupported template. / 模板无效或不受支持。')
  }
  function string(v, max, required = true) {
    check(typeof v === 'string' && v.length <= max && !v.includes('\0') && (!required || v.trim()))
    return v
  }
  const list = (v, max) => {
    check(Array.isArray(v) && v.length <= max)
    return v
  }
  const choice = (v, items) => {
    check(items.includes(v))
    return v
  }
  const name = string(raw?.name, 120)
  const schema = raw?.schema
  if (schema === 'arcbolt.prompt/1') return { schema, name, text: string(raw.text, 4000) }
  if (schema === 'arcbolt.team/1') {
    const target = (v) => {
      check(v === '' || /^(?:codex|pi|claude|[a-f0-9-]{36})$/.test(v))
      return v
    }
    const mode = choice(raw.mode, ['solo', 'review', 'team', 'custom', 'cross', 'dual', 'files'])
    const parts = list(raw.parts || [], 4).map((o) => ({
      task: string(o.task, 550),
      profile: target(o.profile),
    }))
    check(mode !== 'custom' || parts.length >= 2)
    return {
      name,
      schema,
      mode,
      primary: target(raw.primary),
      reviewer: target(raw.reviewer),
      fallback: target(raw.fallback),
      parts,
      attempts: choice(raw.attempts, [1, 2, 3]),
      gate: !!raw.gate,
    }
  }
  check(['arcbolt.recipe/1', 'arcbolt.recipe/2'].includes(schema))
  const kind = choice(raw.kind, ['table', 'actions', 'brief'])
  const column = (v) => (v === null ? null : string(v, 30000))
  const views = list(raw.views, 12).map((v) => {
    check(Number.isInteger(v.sheet) && v.sheet >= 0 && v.sheet < 20)
    const op = choice(v.op, measures)
    if (op === 'ratio') check(v.denominator != null && v.denominator !== v.metric)
    if (op !== 'count') check(v.metric != null)
    if (v.decimals != null) check(validDecimals(v.decimals) && !countMeasure(op))
    const seen = new Set()
    const mapping = v.mapping
      ? {
          name: string(v.mapping.name, 100),
          strict: v.mapping.strict !== false,
          pairs: list(v.mapping.pairs, 300).map((row) => {
            check(Array.isArray(row) && row.length === 2 && !seen.has(row[0]))
            seen.add(row[0])
            return [string(row[0], 300), string(row[1], 300)]
          }),
        }
      : null
    return {
      sheet: v.sheet,
      key: column(v.key),
      metric: column(v.metric),
      ...(op === 'ratio' ? { denominator: column(v.denominator) } : {}),
      secondary: column(v.secondary),
      op,
      period: choice(v.period, ['raw', 'day', 'month', 'quarter', 'year']),
      sort: choice(v.sort, ['asc', 'desc', 'name', 'order']),
      title: string(v.title ?? '', 120, false),
      chart: choice(v.chart ?? 'bar', ['bar', 'trend', 'pie']),
      ...(v.decimals != null ? { decimals: v.decimals } : {}),
      mapping,
      filters: list(v.filters, 6).map((f) => ({
        col: string(f.col, 30000),
        test: choice(f.test, predicates),
        value: string(f.value, 300, false),
      })),
    }
  })
  if (views.some(extendedView)) check(schema === 'arcbolt.recipe/2')
  check(kind !== 'table' || views.length)
  if (raw.followUp) check(schema === 'arcbolt.recipe/2' && kind === 'actions' && raw.followUp === true)
  if (raw.questions != null) check(schema === 'arcbolt.recipe/2' && kind === 'brief')
  const questions =
    raw.questions != null
      ? list(raw.questions, 12).map((q) => ({ title: string(q.title, 240), query: string(q.query, 900) }))
      : null
  const result = {
    schema,
    name,
    kind,
    views,
    ...(questions ? { questions } : {}),
    ...(raw.followUp ? { followUp: true } : {}),
  }
  check(JSON.stringify(result).length <= 250000)
  return result
}
