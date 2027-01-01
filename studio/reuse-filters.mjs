import { t, fmt, tidy, esc, cut, displayName, requireThat } from './common.mjs'
import { cancel, dialog, label, select, submit, field } from './ui.mjs'
import { matchFilter, tests, excludes } from './analysis.mjs'

const negative = (f) => excludes(f.test)
const hits = (table, f) => table.rows.some((r) => matchFilter(f, r.cells[f.col]) !== negative(f))

// A renamed category can turn every old exclusion into a silent pass.
// Check each unique condition once and keep linked calculations together.
export function missingFilters(doc) {
  const keys = new Map()
  for (const [vi, view] of doc.views.entries()) {
    for (const [fi, f] of view.filters.entries()) {
      if (!['eq', 'ne', 'contains', 'notContains', 'startsWith', 'notStartsWith'].includes(f.test)) continue
      const key = JSON.stringify([view.source, f.col, f.test, tidy(f.value).toLowerCase()])
      if (!keys.has(key))
        keys.set(key, { table: doc.sources.find((src) => src.id === view.source), f, slots: [] })
      keys.get(key).slots.push({ vi, fi })
    }
  }
  return [...keys.values()].filter(({ table, f }) => !hits(table, f))
}

function suggestions(table, f) {
  const old = tidy(f.value).toLowerCase()
  const values = new Map()
  for (const { cells } of table.rows) {
    const val = tidy(cells[f.col])
    if (!val || val.length > 300) continue
    values.set(val, (values.get(val) || 0) + 1)
  }
  const overlap = (s) => Number(s.toLowerCase().includes(old) || old.includes(s.toLowerCase()))
  return [...values].sort(([a, n], [b, m]) => overlap(b) - overlap(a) || m - n).slice(0, 50)
}

export function reviewReuse(s, d, previous, ai) {
  const items = missingFilters(d)
  if (!items.length) return false
  const contents = items.map(({ table, f, slots }, i) => {
    const values = suggestions(table, f)
    const options = Object.fromEntries(
      values.map(([value, count], j) => [
        j,
        cut(value, 72) + ' · ' + fmt(count) + t(count === 1 ? ' row' : ' rows', ' 行'),
      ]),
    )
    return `<section class="plan-gap">
      <strong>${esc([table.headers[f.col], tests()[f.test], f.value].join(' '))}</strong>
      <p>${esc(displayName(table))} · ${t('Affected calculations · ', '涉及指标 · ')}${fmt(slots.length)}</p>
      <p class="muted">${negative(f) ? t('This rule would exclude no rows.', '单看这项条件，没有一行会被排除。') : t('This rule would keep no rows.', '单看这项条件，没有一行会被计入。')}</p>
      ${label(t('Value to use for this file', '本次使用的值'), select('reuse-' + i, { '': t('Choose…', '请选择…'), ...options, other: t('Enter another value…', '填写其他值…'), keep: t('Keep the old rule with no matches', '确认本次无匹配，保留原条件') }, '', 'required'))}
      <div hidden>${label(t('Other value', '其他值'), field('replacement-' + i, '', 'maxlength="300"'))}</div>
      </section>`
  })
  dialog(
    t('Some values changed', '新表里没有这些值'),
    '<p>' +
      t(
        'Check the choices across all linked calculations. The previous file and template stay unchanged.',
        '一次调整相关指标，原文件和模板保持不变。',
      ) +
      '</p>' +
      contents.join(''),
    cancel() + submit(t('Apply and recalculate', '应用并重算')),
    { form: 'confirm-reuse', c: 'medium' },
  )
  s.filterReview = { items, d, previous, ai }
  return true
}

export function extraValue(n) {
  const input = n.form.elements['replacement-' + n.name.split('-')[1]]
  const show = n.value === 'other'
  input.closest('div').hidden = !show
  input.required = show
  if (show) input.focus()
}

export function resolveFilters({ items, d, previous, ai }, form) {
  const next = { ...d, views: structuredClone(d.views) }
  for (const [i, { table, f, slots }] of items.entries()) {
    const choice = form.elements['reuse-' + i].value
    if (choice === 'keep') continue
    const value =
      choice === 'other'
        ? tidy(form.elements['replacement-' + i].value)
        : /^\d+$/.test(choice)
          ? suggestions(table, f)[Number(choice)]?.[0]
          : null
    requireThat(
      value && value.length <= 300 && hits(table, { ...f, value }),
      t('Choose a value present in the new file.', '请填写新表中确实存在的值。'),
    )
    for (const { vi, fi } of slots) next.views[vi].filters[fi].value = value
  }
  return { doc: next, previous, ai }
}
