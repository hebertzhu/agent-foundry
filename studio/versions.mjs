import { cut, displayName, integer, requireThat, t } from './common.mjs'

const ok = (v) => requireThat(v, t('Invalid previous-version summary.', '上版摘要无效。'))
function name(x, n = 250) {
  ok(typeof x === 'string' && x.length <= n)
  return x
}
function value(v) {
  ok(v === null || Number.isFinite(v))
  return v
}
function count(v, max = 10000000) {
  ok(integer(v, 0, max))
  return v
}
function identity(v) {
  ok(typeof v === 'string' && /^[a-zA-Z0-9_-]{1,70}$/.test(v))
  return v
}
export function checkPrevious(p, copy) {
  if (p == null) return null
  ok(Array.isArray(p.stats) && p.stats.length <= 12 && Array.isArray(p.sources) && p.sources.length <= 20)
  let total = 0
  const stats = p.stats.map((x) => {
    ok(Array.isArray(x?.groups) && x.groups.length <= 1000)
    total += x.groups.length
    ok(total <= 3000)
    const groups = x.groups.map((g) => ({
      key: name(g.key, 512),
      label: name(g.label, 180),
      value: value(g.value),
      n: count(g.n),
    }))
    ok(new Set(groups.map((g) => g.key)).size === groups.length)
    return {
      view: identity(x.view),
      headline: name(x.headline, 400),
      label: name(x.label, 300),
      total: value(x.total),
      used: count(x.used),
      n: count(x.n),
      groups,
      perc: x.perc === true,
      ...(x.decimals != null ? { decimals: count(x.decimals, 6) } : {}),
    }
  })
  return {
    id: copy || !p.id ? '' : identity(p.id),
    title: name(p.title),
    updated: count(p.updated, 1e14),
    sources: p.sources.map((s) => name(s, 300)),
    stats,
    notes: count(p.notes),
    edits: count(p.edits),
    tasks: count(p.tasks),
    reviewed: p.reviewed === true,
  }
}
export function previousVersion(old, stats, next) {
  let left = 3000
  return {
    id: old.id,
    title: old.title,
    updated: old.updated,
    sources: old.sources.map((s) => cut(displayName(s), 290)),
    notes:
      (old.board?.items.reduce((n, q) => n + q.kept.length + Number(!!q.answer), 0) || 0) +
      old.notes.length +
      (old.body.trim() ? 1 : 0) +
      old.drafts.length,
    edits: old.edits.length,
    tasks: old.actions.length,
    reviewed: false,
    stats: old.views.slice(0, next.views.length).map((v, i) => {
      const s = stats.get(v.id)
      const groups = []
      for (const g of s.groups) {
        if (left === 0 || groups.length === 1000) break
        if (g.key.length > 512) continue
        groups.push({ key: g.key, label: cut(g.label, 174), n: g.n, value: g.value })
        left--
      }
      return {
        view: next.views[i].id,
        headline: cut(s.headline, 390),
        label: cut(s.label, 290),
        total: s.total,
        used: s.reasons.used,
        n: s.groups.length,
        groups,
        perc: s.perc,
        ...(s.decimals != null ? { decimals: s.decimals } : {}),
      }
    }),
  }
}
export function viewDelta(prev, current) {
  if (!current) return { removed: true }
  const old = new Map(prev.groups.map((g) => [g.key, g]))
  const incomplete = prev.groups.length !== prev.n
  const changes = []
  for (const g of current.groups) {
    const was = old.get(g.key)
    if (was ? was.value !== g.value || was.n !== g.n : !incomplete)
      changes.push({ label: g.label, before: was, after: g })
    old.delete(g.key)
  }
  for (const was of old.values()) changes.push({ label: was.label, before: was })
  return {
    changes,
    incomplete,
    total: prev.total !== current.total,
    used: prev.used !== current.reasons.used,
  }
}
