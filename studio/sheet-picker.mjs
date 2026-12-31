import { esc, fmt, t, cut, displayName } from './common.mjs'
import { btn, dialog, select } from './ui.mjs'
import { chooseTable, sheetRole } from './sheets.mjs'
import { exportedSeries } from './analysis.mjs'

function explanation(table, goal) {
  const role = sheetRole(table)
  if (role === 'series') {
    const op = exportedSeries(table, goal)
    return (
      t('These are already grouped results. ', '这张表已经汇总。') +
      (op === 'sum'
        ? t(
            'Open the handoff for the original report and corrections.',
            '要保留之前的统计设置与修正，请打开交接文件。',
          )
        : op === 'min'
          ? t('Comparing group values to find the lowest.', '将比较各组结果，取最低值。')
          : t(
              'Comparing groups by their highest value. For an overall average, use the original records.',
              '将比较各组结果，取最高值。要算总体均值，请用原始明细。',
            ))
    )
  }
  if (role === 'evidence')
    return t(
      'These are original rows. They can include excluded and uncorrected values.',
      '这张表保留原始行，可能包含被筛除和未修正的数据。',
    )
  if (role === 'cover' || role === 'register')
    return t(
      'This looks like a cover or index. Check the sheet before proceeding.',
      '这张表看起来像封面或目录，请核对是否要分析它。',
    )
  return ''
}

export function chooseInput(s) {
  const tables = s.sources.filter((x) => x.kind === 'table')
  if (!tables.some((x) => x.id === s.sheetId)) s.sheetId = ''
  if (!tables.length || s.template || !['auto', 'table'].includes(s.kind)) return ''
  const auto = chooseTable(s.sources, s.prompt)
  const active = tables.find((x) => x.id === s.sheetId) || auto
  const name = (table) => cut(table.tab || table.name, 58)
  const options = { '': t('Auto · ', '自动 · ') + name(auto) }
  for (const [index, table] of tables.entries())
    options[table.id] = index + 1 + ' · ' + cut(displayName(table), 82)
  const extra = explanation(active, s.prompt)
  const fields =
    active.headers
      .slice(0, 4)
      .map((h) => cut(h, 24))
      .join(' · ') + (active.headers.length > 4 ? ' …' : '')
  const heading = t('Start with', '先看工作表')
  const control =
    tables.length === 1
      ? '<b>' + esc(name(active)) + '</b>'
      : '<label><b>' +
        heading +
        '</b>' +
        select('start-table', options, s.sheetId, 'aria-label="' + heading + '"') +
        '</label>'
  return `<div class="sheet-choice">
    <div>${control}${btn('preview-table', 'Table2', t('Preview', '预览'), { c: 'textual' })}</div>
    <p><span>${fmt(active.rows.length)} ${t('rows', '行')}</span> · ${esc(fields)}</p>
    ${extra ? '<p class="sheet-hint">' + extra + '</p>' : ''}
  </div>`
}

export function previewInput(s) {
  const table = chooseTable(s.sources, s.prompt, s.sheetId)
  if (!table) return
  const n = Math.min(6, table.rows.length)
  const cell = (v, tag) => '<' + tag + '>' + esc(cut(String(v ?? ''), 88)) + '</' + tag + '>'
  const caption =
    t('First ', '预览前 ') + n + t(' of ', ' 行，共 ') + fmt(table.rows.length) + t(' rows', ' 行')
  const rowLabel = t('Row', '行号')
  const note = explanation(table, s.prompt)
  dialog(
    displayName(table),
    `${note ? '<p class="muted">' + note + '</p>' : ''}
    <p class="sheet-summary" id="sheet-summary">${caption}</p>
    <div class="sheet-preview" tabindex="0" role="region" aria-labelledby="sheet-summary">
    <table aria-labelledby="sheet-summary"><thead><tr><th>${rowLabel}</th>${table.headers.map((h) => cell(h, 'th')).join('')}</tr></thead>
    <tbody>${table.rows
      .slice(0, n)
      .map((row) => '<tr>' + cell(row.line, 'th') + row.cells.map((x) => cell(x, 'td')).join('') + '</tr>')
      .join('')}</tbody>
    </table></div>`,
    btn('close', '', t('Back', '返回'), { c: 'quiet' }),
  )
  const region = document.querySelector('#dialog .sheet-preview')
  if (region.scrollWidth > region.clientWidth) {
    const hint = document.createElement('p')
    hint.className = 'sheet-scroll-tip'
    hint.textContent = t(
      'Scroll sideways to see all ' + table.headers.length + ' columns.',
      '左右滚动可查看全部 ' + table.headers.length + ' 列。',
    )
    region.after(hint)
  }
}
