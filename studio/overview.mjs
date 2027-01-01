import { esc, fmt, t } from './common.mjs'
import { btn, icon } from './ui.mjs'
import { showMeasure, showFraction, statusNames } from './analysis.mjs'

import { combined } from './combined.mjs'

export function tableSummary(s) {
  const views = s.report.views
  const set = combined(views, s.stats)
  if (!set) return ''
  const { first, index, groups, stats } = set
  const top = first.highest
  const excluded = first.reasons.filtered
  const numeric = (g, j) => esc(showMeasure(g, stats[j].perc))
  const headers = stats
    .map(
      (a, i) =>
        '<th scope="col">' +
        btn('view', '', a.title || a.label, { c: 'textual', data: { id: views[i].id } }) +
        '</th>',
    )
    .join('')
  const rows = first.groups
    .slice(0, 10)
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
  const totals = stats.map((a, j) => '<td>' + numeric(a.overall, j) + '</td>').join('')
  const share = views.findIndex((v) => v.op === 'share' && v.metric === views[0].metric)
  const part = top && share >= 0 && groups(top.key)[share]
  const headline =
    top && first.ties === 1 && views[0].op === 'sum' && part?.value != null
      ? top.label +
        ' · ' +
        s.report.sources.find((d) => d.id === views[0].source).headers[views[0].metric] +
        ' ' +
        showMeasure(top, first.perc) +
        t(' · ', '，占 ') +
        showMeasure(part, true) +
        t(' of total', '')
      : (first.title || first.label) + ' · ' + first.headline
  const filters = first.filters
    ? btn('evidence', 'Filter', first.filters + ' · ' + statusNames().filtered + ' ' + fmt(excluded), {
        c: 'fact amber',
        data: { id: views[0].id, reason: 'filtered' },
      })
    : ''
  const info = [...new Set(stats.map((a) => a.definition).filter(Boolean))]
  return (
    '<section class="answer-block"><div class="row wrap between"><h2>' +
    esc(headline) +
    '</h2>' +
    filters +
    '</div><div class="grid-scroll"><table class="measure-grid"><thead><tr><th scope="col">' +
    esc(first.axis) +
    '</th>' +
    headers +
    '</tr></thead><tbody>' +
    rows +
    '</tbody><tfoot><tr><th scope="row">' +
    t('Overall', '总体') +
    '</th>' +
    totals +
    '</tr></tfoot></table></div><div class="row between wrap">' +
    '<small>' +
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
