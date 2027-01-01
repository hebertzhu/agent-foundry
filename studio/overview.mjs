import { esc, fmt, t } from './common.mjs'
import { btn, icon } from './ui.mjs'
import { ops, showMeasure, showFraction, statusNames } from './analysis.mjs'

import { combined, combinedHeadline } from './combined.mjs'

export function tableSummary(s) {
  const views = s.report.views
  const set = combined(views, s.stats)
  if (!set) return ''
  const { first, index, groups, stats } = set
  const excluded = first.reasons.filtered
  const numeric = (g, j) => esc(showMeasure(g, stats[j].perc))
  // If the headline already names the shared field, give each operation
  // enough room in the header. Retain custom labels and mixed units.
  const source = s.report.sources.find((d) => d.id === views[0].source)
  const field = source.headers[views[0].metric]
  const operations = ops()
  const compact =
    !first.title &&
    views.every((v, i) => v.metric === views[0].metric && stats[i].label === field + ' · ' + operations[v.op])
  const visible = first.groups.slice(0, 10)
  const wide = [first.axis, ...visible.map((g) => g.label)].some((label) => /[a-z0-9]{5}/i.test(label))
  const headers = stats
    .map(
      (a, i) =>
        '<th scope="col">' +
        btn('view', '', a.title || (compact ? operations[views[i].op] : a.label), {
          c: 'textual',
          data: { id: views[i].id },
          tip: a.label,
        }) +
        '</th>',
    )
    .join('')
  const rows = visible
    .map((entry) => {
      const cells = groups(entry.key).map((g, j) => {
        if (!g) return '<td>—</td>'
        return (
          '<td><button type="button" class="drill-number" data-do="evidence" data-id="' +
          views[j].id +
          '" data-index="' +
          index[j].get(entry.key) +
          '" aria-label="' +
          esc([entry.label, stats[j].label, showMeasure(g, stats[j].perc)].join(' · ')) +
          '">' +
          numeric(g, j) +
          (showFraction(g) ? '<small>' + esc(showFraction(g)) + '</small>' : '') +
          '</button></td>'
        )
      })
      return '<tr><th scope="row">' + esc(entry.label) + '</th>' + cells.join('') + '</tr>'
    })
    .join('')
  const overall = t('Overall', '总体')
  const totals = stats
    .map((a, j) => {
      const value = numeric(a.overall, j)
      if (!a.reasons.used || a.overall.value == null) return '<td>' + value + '</td>'
      return (
        '<td><button type="button" class="drill-number" data-do="evidence" data-reason="used" data-id="' +
        views[j].id +
        '" aria-label="' +
        esc([overall, a.label, showMeasure(a.overall, a.perc)].join(' · ')) +
        '">' +
        value +
        '</button></td>'
      )
    })
    .join('')
  const headline = combinedHeadline(s.report, set)
  const filters = first.filters
    ? btn(
        'evidence',
        'Filter',
        first.filters +
          ' · ' +
          statusNames().filtered +
          ' ' +
          fmt(excluded) +
          t(excluded === 1 ? ' row' : ' rows', ' 行'),
        {
          c: 'fact amber',
          data: { id: views[0].id, reason: 'filtered' },
        },
      )
    : ''
  const info = [...new Set(stats.map((a) => a.definition).filter(Boolean))]
  const gaps = ['missing', 'invalid', 'undated']
    .filter((reason) => first.reasons[reason])
    .map((reason) =>
      btn(
        'evidence',
        '',
        (compact ? '' : first.label + ' · ') +
          (reason === 'missing'
            ? t(
                fmt(first.reasons.missing) +
                  (first.reasons.missing === 1 ? ' missing value' : ' missing values'),
                fmt(first.reasons.missing) + ' 条缺少数值',
              )
            : statusNames()[reason] + ' · ' + fmt(first.reasons[reason])),
        {
          c: 'fact amber',
          data: { id: views[0].id, reason },
        },
      ),
    )
    .join('')
  return (
    '<section class="answer-block"><div class="row wrap between"><h2>' +
    esc(headline) +
    '</h2>' +
    filters +
    gaps +
    '</div><div class="grid-scroll" role="region" aria-label="' +
    esc(first.axis) +
    '"><table class="measure-grid' +
    (wide ? ' wide-axis' : '') +
    '"><thead><tr><th scope="col">' +
    esc(first.axis) +
    '</th>' +
    headers +
    '</tr></thead><tbody>' +
    rows +
    '</tbody><tfoot><tr><th scope="row">' +
    overall +
    '</th>' +
    totals +
    '</tr></tfoot></table></div><div class="row between wrap">' +
    '<small><span class="scroll-hint" hidden>' +
    t('Scroll sideways for all columns. ', '左右滑动看全表。') +
    '</span>' +
    t(
      'Open a number to inspect its rows. Choose a heading to change a calculation.',
      '点数字查原始行，点列名改计算。',
    ) +
    '</small>' +
    (first.groups.length > 10
      ? btn('groups', 'ListChecks', t('First 10 shown · ', '显示前 10 组 · 共 ') + fmt(first.groups.length), {
          c: 'textual',
          data: { id: views[0].id },
        })
      : '') +
    '</div>' +
    (info.length
      ? '<details class="metric-info"><summary>' +
        icon('Info', 14) +
        t('How this was calculated', '计算方法') +
        '</summary><p>' +
        info.map(esc).join('<br>') +
        '</p></details>'
      : '') +
    '</section>'
  )
}
