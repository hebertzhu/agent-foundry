import { measures, predicates } from './measurements.mjs'
import { field, ensure } from './process.mjs'

export const outcomes = ['brief', 'write', 'actions', 'analysis', 'extract', 'calculate', 'lookup']
export const contractFor = (purpose) => {
  switch (purpose) {
    case 'analysis':
      return [
        'Plan spreadsheet aggregations. Only header names and inferred types are provided. Do not calculate or guess values. No formulas, code or tools.',
        'Return {"views":[{"sheet":"S1","title":"Revenue by month","key":"Date","secondary":null,"period":"month","op":"sum","metric":"Revenue","filters":[{"column":"Product","test":"ne","value":"Montana"}],"sort":"name","chart":"trend"}]}. Replace examples with actual requested columns and criteria. Use the supplied sheet ID and literal column names with exact case.',
        'Provide 1–6 views. key and secondary are grouping column names or null. period is raw, day, month, quarter, year. Time buckets only on the first grouping. Values for op: sum, avg, count (rows), distinct, min, max, median, q1, q3, stdev (sample), valid (numeric), missing, share (group sum / filtered total), ratio (sum of metric / sum of denominator on complete rows only). Use a column name for metric, null only for count. Only ratio also needs a different denominator column name. Never average rates, invent an ID, drop a condition, or substitute sum for an unsupported operation. sort: asc, desc, name (chronological for dates), order. chart: bar or trend. Use up to six AND filters using eq, ne, contains, notContains, startsWith, notStartsWith, gt, ge, lt, le, empty, present. Use strings for filter values. Only use explicitly requested conditions. No implicit filters. Multiple aggregations should be separate views. If impossible return {"reason":"brief explanation of missing fields"}.',
      ].join('\n')
    case 'actions':
      return [
        'Extract only tasks actually assigned or requested, without inventing new actions. Return {"items":[{"text":"A specific task","owner":"","due":"","ref":"S1"}]}.',
        'Each item must cite one excerpt ID and contain a short task. Owner and due must be copied exactly from that excerpt or left as empty strings. Never infer the owner from the speaker. No guessing deadlines. Mark no tasks complete. Use up to 30 items. If nothing is assigned return {"items":[]}.',
      ].join('\n')
    default:
      return [
        'Return {"sections":[{"text":"A concise paragraph.","refs":' +
          (purpose === 'write' ? '[]' : '["S1"]') +
          '}]}. Return 1 to 8 sections, each under 900 characters.',
        purpose === 'write'
          ? 'Draft original text using the assignment. This is an ungrounded writing request. Do not invent citations, verifiable facts, personal experience, metrics or research results. Mark assumptions. Every refs array must be empty.'
          : 'Each section must cite at least one relevant ID, using the actual excerpt IDs. Cite every observation used for comparisons. Do not use inline citation tokens. State gaps rather than invent figures, owners, dates or causality. Preserve numerical precision. Prefer two to three useful paragraphs unless the user needs a different format.',
      ].join('\n')
  }
}

function pick(raw, allowed) {
  ensure(allowed.includes(raw), 'Unsupported spreadsheet setting. Follow the schema.')
  return raw
}
export function namesFrom(row) {
  let columns
  try {
    columns = JSON.parse(row.text)
  } catch {}
  ensure(
    row.table && Array.isArray(columns) && columns.length > 0 && columns.length <= 256,
    'Expected a worksheet column list.',
  )
  return columns.map((o) => field(o?.name, 300, true))
}
export function readPlan(raw, sources) {
  if (raw?.reason) throw Error('Insufficient fields to build this analysis. / 所选字段不足，请调整需求。')
  ensure(
    Array.isArray(raw?.views) && raw.views.length >= 1 && raw.views.length <= 6,
    'Return a views array with one to six plans.',
  )
  const views = raw.views.map((v) => {
    const source = sources.find((e) => e.key === v.sheet)
    ensure(source, 'Unknown sheet ID. Use the provided IDs.')
    const names = namesFrom(source)
    const column = (name, optional = false) => {
      if (name == null && optional) return null
      ensure(names.includes(name), 'Unknown column. Use exact column names.')
      return name
    }
    const op = pick(v.op, measures)
    if (op === 'ratio') ensure(v.denominator !== v.metric, 'Select a different denominator.')
    const key = column(v.key, true),
      secondary = column(v.secondary, true)
    ensure(!secondary || (key && key !== secondary), 'A second grouping needs a different first grouping.')
    const period = pick(v.period ?? 'raw', ['raw', 'day', 'month', 'quarter', 'year'])
    ensure(period === 'raw' || key, 'Select a date grouping column.')
    const filters = v.filters ?? []
    ensure(Array.isArray(filters) && filters.length <= 6, 'Too many filters.')
    return {
      sheet: source.key,
      table: source.table,
      key,
      secondary,
      period,
      op,
      title: field(v.title, 120),
      metric: op === 'count' ? null : column(v.metric),
      ...(op === 'ratio' ? { denominator: column(v.denominator) } : {}),
      chart: pick(v.chart ?? 'bar', ['bar', 'trend']),
      sort: pick(v.sort ?? 'desc', ['desc', 'asc', 'name', 'order']),
      filters: filters.map((f) => {
        const test = pick(f.test, predicates)
        const value = ['empty', 'present'].includes(test)
          ? ''
          : field(Number.isFinite(f.value) ? String(f.value) : f.value, 300, true)
        return { column: column(f.column), test, value }
      }),
    }
  })
  return { views, sections: [], notes: [] }
}
export function readActions(raw, sources) {
  ensure(Array.isArray(raw?.items) && raw.items.length <= 30, 'Expected an items array of up to 30 tasks.')
  const items = raw.items.map((i) => {
    const source = sources.find((s) => s.key === i?.ref)
    ensure(source, 'Unknown citation. Use only supplied source IDs.')
    const exact = (v) => {
      const val = field(v, 200)
      ensure(
        !val || source.text.includes(val),
        'Copy assigned names and dates exactly from the cited excerpt or leave them empty.',
      )
      return val
    }
    return { text: field(i.text, 1200, true), ref: source.key, owner: exact(i.owner), due: exact(i.due) }
  })
  return { items, sections: [], notes: [] }
}
