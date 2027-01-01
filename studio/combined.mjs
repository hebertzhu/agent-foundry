import { tidy } from './common.mjs'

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
