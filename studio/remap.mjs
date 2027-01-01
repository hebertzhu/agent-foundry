import { displayName, esc, t, requireThat } from './common.mjs'
import { label, select, dialog, cancel, submit } from './ui.mjs'

function columns(template) {
  const sets = new Map()
  for (const v of template.views) {
    const needed = sets.get(v.sheet) || new Set()
    for (const field of [
      v.key,
      v.metric,
      v.denominator ?? null,
      v.secondary,
      ...v.filters.map((f) => f.col),
    ]) {
      if (field !== null) needed.add(field)
    }
    sets.set(v.sheet, needed)
  }
  return [...sets].map(([index, names]) => ({ index, names: [...names] }))
}
function match(table, name) {
  return table?.headers.findIndex((h) => h.toLowerCase() === name.toLowerCase()) ?? -1
}

export function needMapping(s, materials, goal) {
  const template = s.template,
    tables = materials.filter((x) => x.kind === 'table')
  const groups = columns(template)
  if (!groups.length) return false
  requireThat(
    tables.length,
    t('Choose a spreadsheet to apply this template.', '需要添加表格才能使用此模板。'),
  )
  const fits = groups.every(
    (g) => tables[g.index] && g.names.every((name) => match(tables[g.index], name) >= 0),
  )
  if (fits && tables.length === 1 && !s.reviewMapping) return false
  s.mapping = { template, tables, materials, goal, groups }
  const sheets = Object.fromEntries(tables.map((x, i) => [i, displayName(x)]))
  const html = groups
    .map(
      ({ index }, i) =>
        '<div class="source-line">' +
        label(
          t('Worksheet ', '原表 ') + (index + 1),
          select('map-sheet-' + i, sheets, tables[index] ? index : 0),
        ) +
        '<div id="mapped-' +
        i +
        '"></div></div>',
    )
    .join('')
  dialog(
    t('Match columns', '匹配新表的列'),
    '<p>' +
      t(
        'Match the original headings to this file. This applies to this run only.',
        '把旧列名对应到新表的列。仅本次生效，不改动模板。',
      ) +
      '</p>' +
      html,
    cancel() + submit(t('Recalculate', '重新计算')),
    { form: 'map-columns', c: 'medium' },
  )
  for (const [i] of groups.entries()) updateMapping(s, document.querySelector('[name="map-sheet-' + i + '"]'))
  return true
}
export function updateMapping(s, control) {
  const i = Number(control.name.split('-').at(-1))
  const table = s.mapping.tables[+control.value]
  const options = {
    '': t('Choose a column…', '请选择新列…'),
    ...Object.fromEntries(table.headers.map((v, i) => [i, v])),
  }
  document.getElementById('mapped-' + i).innerHTML = s.mapping.groups[i].names
    .map((name, pos) => {
      const column = match(table, name)
      return (
        '<div class="pair mapping-line"><span>' +
        esc(name) +
        '</span>' +
        select(
          'map-' + i + '-' + pos,
          options,
          column === -1 ? '' : column,
          'required aria-label="' + esc(name) + '"',
        ) +
        '</div>'
      )
    })
    .join('')
}
export function mappedTemplate(s, form) {
  const { template, tables, groups } = s.mapping
  const choices = new Map()
  for (const [i, g] of groups.entries()) {
    const index = +form.elements['map-sheet-' + i].value
    const fields = g.names.map((name, pos) => [
      name,
      tables[index].headers[+form.elements['map-' + i + '-' + pos].value],
    ])
    requireThat(
      new Set(fields.map((x) => x[1])).size === fields.length,
      t('Choose a different column for each original field.', '原表的不同列需要分别匹配不同的新列。'),
    )
    choices.set(g.index, { index, map: new Map(fields) })
  }
  return {
    ...template,
    views: template.views.map((v) => {
      const { index, map } = choices.get(v.sheet)
      const resolve = (k) => (k == null ? null : map.get(k))
      return {
        ...v,
        sheet: index,
        key: resolve(v.key),
        secondary: resolve(v.secondary),
        metric: resolve(v.metric),
        ...(v.op === 'ratio' ? { denominator: resolve(v.denominator) } : {}),
        filters: v.filters.map((f) => ({ ...f, col: resolve(f.col) })),
      }
    }),
  }
}
