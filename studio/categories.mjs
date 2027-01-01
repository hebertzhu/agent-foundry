import { t, tidy, requireThat, cut, esc, fmt } from './common.mjs'
import { countMeasure, validDecimals } from '../src/measurements.mjs'

// Keep the mapping explicit. No fuzzy matches or jumps to unrelated categories.
export function categorySettings(view) {
  const chart = view.chart ?? 'bar'
  requireThat(['bar', 'pie', 'trend'].includes(chart), t('Unsupported chart.', '不支持该图表类型。'))
  const title = tidy(view.title)
  requireThat(title.length <= 120, t('Shorten the analysis title.', '请缩短分析标题。'))
  let mapping = null
  if (view.mapping) {
    const { name, pairs } = view.mapping
    requireThat(
      typeof name === 'string' &&
        name.trim() &&
        name.length <= 100 &&
        Array.isArray(pairs) &&
        pairs.length &&
        pairs.length <= 300,
      t('Give the group a name and add at least one assignment.', '请填写新分组名称，至少设置一条分类。'),
    )
    const saved = new Set()
    mapping = {
      name: tidy(name),
      strict: view.mapping.strict !== false,
      pairs: pairs.map((pair) => {
        requireThat(
          Array.isArray(pair) &&
            pair.length === 2 &&
            pair.every((v) => typeof v === 'string' && v.trim() && v.length <= 300) &&
            !saved.has(tidy(pair[0])),
          t('Each value needs a unique mapping.', '每个原值只能设置一次分类，内容不能留空。'),
        )
        saved.add(tidy(pair[0]))
        return pair.map(tidy)
      }),
    }
  }
  const { decimals } = view
  if (decimals != null)
    requireThat(validDecimals(decimals), t('Choose zero to six decimal places.', '小数位数请选 0 至 6。'))
  return { chart, mapping, title, ...(decimals != null && !countMeasure(view.op) ? { decimals } : {}) }
}
export function settingsForCalculation(v) {
  const settings = categorySettings(v)
  const data = settings.mapping
  const values = new Map(data?.pairs || [])
  if (data)
    requireThat(
      v.key >= 0 && v.period === 'raw',
      t('Category mapping needs a column with original values.', '分类需要先选择一列并以原值分组。'),
    )
  function map(part) {
    if (!data || !part) return part
    if (values.has(part)) return values.get(part)
    requireThat(!data.strict, t('Choose a category for ', '请补充分组规则 · ') + cut(part, 80))
    return part
  }
  return { ...settings, map }
}
export function chartIssue(style, op, groups, total) {
  if (style === 'pie') {
    if (!['sum', 'count'].includes(op))
      return t('Shares require a sum or row count.', '占比图需要求和或记录数。')
    if (!groups.length || total <= 0 || groups.some((g) => g.value < 0))
      return t('Shares need non-negative values and a positive total.', '占比图要求各组非负且合计大于零。')
    if (groups.length > 12)
      return t(
        'Combine categories for a pie chart with up to 12 slices.',
        '饼图最多展示 12 组，请先合并分类。',
      )
  }
  if (style === 'trend' && groups.length > 50)
    return t(
      'Limit the trend to 50 groups with a filter or a wider time unit.',
      '折线图最多展示 50 组，请先筛选或扩大日期单位。',
    )
  return ''
}
export const palette = [
  '215CDE',
  '008077',
  '8056C5',
  'D88420',
  'CC4E57',
  '377FAD',
  '659B3C',
  'DE6585',
  '6B6ED1',
  'AF6529',
  '189BAE',
  '78869C',
]
export function composition(groups, total) {
  let at = -25
  const arcs = groups
    .map((g, i) => {
      const n = (100 * g.value) / total
      const segment =
        '<circle cx="60" cy="60" r="47" pathLength="100" fill="none" stroke="#' +
        palette[i] +
        '" stroke-width="18" stroke-dasharray="' +
        n +
        ' ' +
        (100 - n) +
        '" stroke-dashoffset="' +
        -at +
        '"><title>' +
        esc(g.label) +
        ' · ' +
        fmt(n, 2) +
        '%</title></circle>'
      at += n
      return segment
    })
    .join('')
  return (
    '<svg aria-hidden="true" viewBox="0 0 120 120" class="parts-chart">' +
    arcs +
    '<text x="60" y="64" text-anchor="middle" font-size="14" fill="currentColor">100%</text></svg>'
  )
}
export function trend(groups, id, show, axis) {
  const values = groups.map((g) => g.value)
  const low = Math.min(...values),
    high = Math.max(...values)
  const min = low === high ? Math.min(low, 0) : low,
    max = low === high ? Math.max(1, high) : high
  const range = max - min
  const pts = groups.map((g, i) => ({
    x: groups.length === 1 ? 50 : 3 + (94 * i) / (groups.length - 1),
    y: 10 + (150 * (max - g.value)) / range,
    desc: g.label + ' · ' + show(g.value) + ' · ' + fmt(g.n) + t(' rows', ' 行'),
  }))
  const top = pts[values.indexOf(high)]
  const grid = [0, 0.5, 1]
  if (min < 0 && max > 0 && Math.abs(max / range - 0.5) > 0.12 && Math.min(-min, max) / range > 0.1)
    grid.push(max / range)
  const path = pts.map((p) => p.x + ',' + p.y).join(' ')
  const dot = (p, i) => {
    const width = Math.min(9, 94 / Math.max(1, pts.length - 1))
    return `<g role="button" tabindex="${top === p ? 0 : -1}" data-do="evidence" data-id="${id}" data-index="${i}" aria-label="${esc(p.desc)}" class="trend-point${top === p ? ' picked' : ''}">
    <line x1="${p.x}%" x2="${p.x}%" y1="${p.y}" y2="160" stroke="currentColor" stroke-dasharray="3 3"></line>
    <circle cx="${p.x}%" cy="${p.y}" r="4.5"></circle>
    <rect fill="transparent" x="${p.x - width / 2}%" width="${width}%" height="170"></rect>
  </g>`
  }
  return `<figure class="trend">
 <figcaption><strong>${esc(top.desc)}</strong><small>${t('Choose a point for its rows', '点击数据点查看原始行')}</small></figcaption>
 <div class="trend-grid">
   <div class="ticks">${[max, (min + max) / 2, min].map((v) => '<span>' + esc(show(v)) + '</span>').join('')}</div>
   <div class="trend-plot">
   <svg width="100%" height="170" role="group" aria-label="${esc(axis)}">
    ${grid.map((p) => `<line x1="0" x2="100%" y1="${10 + p * 150}" y2="${10 + p * 150}" class="guide${Math.abs(max - p * range) < Number.EPSILON ? ' zero' : ''}"/>`).join('')}
    <svg width="100%" height="170" viewBox="0 0 100 170" aria-hidden="true" preserveAspectRatio="none">
      <polygon points="${pts[0].x},160 ${path} ${pts.at(-1).x},160" fill="currentColor" fill-opacity=".065"/>
      <polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" points="${path}" vector-effect="non-scaling-stroke"/>
    </svg>
    ${pts.map(dot).join('')}
   </svg>
   <div class="periods">${[...new Set([0, ...(groups.length > 3 ? [Math.floor((groups.length - 1) / 2)] : []), groups.length - 1])].map((i) => '<span title="' + esc(groups[i].label) + '">' + esc(groups[i].label) + '</span>').join('')}</div>
   </div>
 </div></figure>`
}
