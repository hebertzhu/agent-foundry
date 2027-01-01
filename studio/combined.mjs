import { tidy, t } from './common.mjs'
import { showMeasure } from './analysis.mjs'

// Join by group key, never row position. Different calculations may have
// different rankings, ties, or no valid observation in a group.
export function combined(views, values) {
  if (views.length < 2) return null
  const signature = (v) =>
    JSON.stringify([
      v.source,
      v.key,
      v.secondary,
      v.period,
      v.mapping || null,
      v.filters.map((f) => [f.col, f.test, tidy(f.value).toLowerCase()]),
    ])
  const shape = signature(views[0])
  if (!views.every((v) => signature(v) === shape)) return null
  const stats = views.map((v) => values.get(v.id))
  const first = stats[0]
  if (!first.groups.length) return null
  const index = stats.map((a) => new Map(a.groups.map((g, i) => [g.key, i])))
  const groups = (key) => stats.map((a, i) => a.groups[index[i].get(key)])
  return { stats, first, index, groups }
}
export function combinedHeadline(report, set) {
  const { first, groups } = set,
    top = first.highest
  const v = report.views[0]
  const share = report.views.findIndex((view) => view.op === 'share' && view.metric === v.metric)
  const part = top && share >= 0 && groups(top.key)[share]
  if (top && first.ties === 1 && v.op === 'sum' && part?.value != null) {
    const field = report.sources.find((d) => d.id === v.source).headers[v.metric]
    const amount = showMeasure(top, first.perc),
      pct = showMeasure(part, true)
    return t(
      top.label + ' · ' + field + ' ' + amount + ' (' + pct + ' of total)',
      top.label + ' · ' + field + ' ' + amount + '，占 ' + pct,
    )
  }
  return (first.title || first.label) + ' · ' + first.headline
}
