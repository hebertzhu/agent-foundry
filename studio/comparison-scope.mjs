import { ledgerSource } from './ledger.mjs'
import { comparison, costs, operations, rowId } from './compare.mjs'
import { describeComparison, priceTitle } from './review-export.mjs'
import { t, cut, refLabel } from './common.mjs'

export function scopeForChanges(s, q, other) {
  const doc = s.report,
    r = comparison(doc)
  const entries = [],
    needle = q.trim().toLowerCase()
  const add = (item) => entries.push({ ...item, key: 'S' + (entries.length + 1) })
  const facts = describeComparison(doc)
  const price = costs(r, doc.price)
  const summary = [
    ...facts.slice(0, 2),
    ...facts.slice(3),
    ...(price ? [ledgerSource(price)] : []),
    facts[2],
  ].join('\n')
  add({
    where: t('Computed here · selected fields and rules', '本机复算 · 选定字段与规则'),
    text: cut(summary, 1950),
    // Used only for local checks. Never attach an amount from an omitted line.
    ...(price && cut(summary, 1950).includes(priceTitle(price))
      ? {
          impact: { value: price.delta, label: priceTitle(price) },
        }
      : {}),
    select: true,
  })
  const type = operations()
  const include = (item, force = false) => {
    if (
      !force &&
      needle &&
      !item.text.toLowerCase().includes(needle) &&
      !item.where.toLowerCase().includes(needle)
    )
      return
    add(item)
  }
  const chosen = r.entries.find((e) => rowId(e) === s.focusChange)
  const addPair = (e, force = false) => {
    const part = (source, row, side) => {
      if (!row) return
      const ref = { source: source.id, line: row.line }
      const where =
        type[e.type] +
        ' · ' +
        (side ? t('After', '新版') : t('Before', '原版')) +
        ' · ' +
        refLabel(doc.sources, ref)
      const data = row.cells
        ? [...new Set([...r.rule.keys, ...r.rule.values].map((k) => k[side]))]
            .map((i) => source.headers[i] + ' = ' + String(row.cells[i]))
            .join('\n')
        : row.text
      const text = data.length <= 1850 ? data : cut(data, 1830) + t(' [partial]', ' [节选]')
      return { where, ref, text: text.trim() ? text : t('(blank)', '（空）') }
    }
    const pair = [part(r.before, e.from, 0), part(r.after, e.to, 1)].filter(Boolean)
    if (force || !needle || pair.some((v) => (v.where + ' ' + v.text).toLowerCase().includes(needle)))
      for (const v of pair) add({ ...v, select: false })
  }
  if (chosen) addPair(chosen, true)
  const original = other.entries.filter((x) => x.ref && ![r.after.id, r.before.id].includes(x.ref.source))
  for (const item of original.slice(0, 8)) include({ ...item, select: false })
  let omitted = other.total > other.entries.length
  for (const e of r.entries) {
    if (e === chosen || e.type === 'same') continue
    if (entries.length >= 59) {
      omitted = true
      break
    }
    addPair(e)
  }
  if (original.length > 8) omitted = true
  return { entries, total: entries.length + Number(omitted) }
}
