import { scopeNote } from './table-plan.mjs'
import { countMeasure } from '../src/measurements.mjs'
import { mailButton, mailView, decisionStrip } from './follow-up.mjs'
import { decisionNotes } from './meeting.mjs'
import { revisitHint, canRevisit } from './revisit.mjs'
import { tableSummary } from './overview.mjs'
import { workingTable } from './adjustments.mjs'
import { palette as dataColors, composition, trend } from './categories.mjs'
import { groupControls, readGroups } from './group-editor.mjs'
import {
  t,
  zh,
  fmt,
  esc,
  cut,
  displayName,
  refLabel,
  rangeInfo,
  original,
  locationLabel,
  requireThat,
  titleFor,
} from './common.mjs'
import {
  icon,
  btn,
  mini,
  dialog,
  field,
  label,
  area,
  select,
  submit,
  cancel,
  check,
  formValues,
  problem,
  $,
} from './ui.mjs'
import {
  renderValue,
  showMeasure,
  showFraction,
  definition,
  ops,
  periods,
  tests,
  statusNames,
  checkView,
  suggest,
  analyze,
  describe,
} from './analysis.mjs'
import { local } from './storage.mjs'
import { searchSources } from './organize.mjs'

const toPairs = (items, prefix = {}) => ({ ...prefix, ...Object.fromEntries(items.map((h, i) => [i, h])) })
const tableOf = (s, v) => workingTable(s.report, v.source)
const viewOf = (s, id) => s.report.views.find((x) => x.id === id)
const shortBtn = (act, ico, title, data) => btn(act, ico, title, { data, c: 'textual compact', size: 15 })
function objective(goal) {
  if (!goal) return ''
  const text = '<p class="objective">' + esc(goal) + '</p>'
  if (goal.length <= 86 && !goal.includes('\n')) return text
  const first = cut(goal.split('\n')[0].trim(), zh ? 46 : 96)
  return `<details class="request-detail"><summary><span>${esc(first)}</span><b>${t('Full request', '完整要求')}</b></summary>${text}</details>`
}
const titleInput = (d) =>
  `<input class="report-name" type="text" value="${esc(d.title)}" name="report-title" maxlength="180" aria-label="${t('Report title', '成果标题')}" placeholder="${t('Untitled', '未命名成果')}">`
function reference(d, ref) {
  return ref
    ? btn('source', 'Quote', refLabel(d.sources, ref), {
        c: 'source-ref',
        size: 14,
        data: { src: ref.source, line: ref.line },
      })
    : '<small>' + t('Manual note', '手动补充') + '</small>'
}

function chart(s, view) {
  const a = s.stats.get(view.id)
  const highlight = view.op === 'min' ? a.lowest : a.highest
  const line = a.chart === 'trend' && a.groups.length > 0
  const pie = a.chart === 'pie'
  const groups = a.groups.slice(0, pie ? 12 : 10)
  const min = Math.min(0, ...groups.map((g) => g.value))
  const max = Math.max(0, ...groups.map((g) => g.value))
  const span = max - min || 1
  const zero = (-min / span) * 100
  const percent = showMeasure(a.overall, a.perc)
  const terms = Object.entries(a.reasons).filter(([, n]) => n > 0)
  const rows = groups
    .map((g, index) => {
      if (pie)
        return `<button type="button" data-do="evidence" data-id="${view.id}" data-index="${index}" class="pie-row"><svg width="11" height="11" aria-hidden="true"><circle cx="5.5" cy="5.5" r="5.5" fill="#${dataColors[index]}"/></svg><span>${esc(g.label)}</span><b>${esc(showMeasure(g, a.perc))}</b><span>${fmt((g.value / a.total) * 100, 2)}%</span></button>`
      if (g.value === null)
        return (
          '<button type="button" data-do="evidence" data-id="' +
          view.id +
          '" data-index="' +
          index +
          '" class="chart-row"><span class="cat">' +
          esc(g.label) +
          '</span><span class="no-result">' +
          esc(g.problem) +
          '</span><span class="value">—</span>' +
          icon('ChevronRight', 15) +
          '</button>'
        )
      const pos = Math.max(0, ((g.value - min) / span) * 100)
      return `<button type="button" data-do="evidence" data-id="${view.id}" data-index="${index}" class="chart-row" title="${esc(t('Inspect contributing rows', '查看计入的原始行'))}">
      <span class="cat">${esc(g.label)}</span>
      <svg viewBox="0 0 100 14" preserveAspectRatio="none" role="presentation"><rect class="base-bar" x="0" y="1" width="100" height="12"/>
        <rect class="${g.value < 0 ? 'bar neg' : g.value === highlight?.value ? 'bar peak' : 'bar'}" x="${Math.min(zero, pos)}" y="1" width="${Math.abs(pos - zero)}" height="12"/>
        ${min < 0 ? '<path class="baseline" d="M' + zero + ' 0v14" vector-effect="non-scaling-stroke"/>' : ''}</svg>
      <span class="value">${esc(showMeasure(g, a.perc))}${showFraction(g) ? '<small>' + esc(showFraction(g)) + '</small>' : ''}</span>${icon('ChevronRight', 15)}</button>`
    })
    .join('')
  return `<section class="analysis" id="v-${view.id}">
    <div class="row between wrap"><div class="caption">${esc(a.title || a.axis)}<span> / </span>${esc(a.label)}</div>
      <div class="toolbar">${shortBtn('view', 'SlidersHorizontal', t('Settings', '调整分析'), { id: view.id })}${mini('view-copy', 'Copy', t('Duplicate analysis', '复制分析'), { id: view.id })}${s.report.views.length > 1 ? mini('remove-view', 'Trash2', t('Remove analysis', '移除分析'), { id: view.id }) : ''}</div></div>
    <h2>${esc(a.headline)}</h2>
    <div class="chart-meta">
      <span>${esc(a.label)} <b>${esc(percent)}</b> ${showFraction(a.overall) ? ' · ' + esc(showFraction(a.overall)) : ''}</span>
      ${terms.map(([reason, n]) => btn('evidence', '', statusNames()[reason] + ' ' + fmt(n), { c: 'fact ' + (reason === 'used' ? '' : 'amber'), data: { id: view.id, reason } })).join('')}
    </div>
    ${a.filters ? '<div class="filters">' + icon('Filter', 14) + esc(a.filters) + '</div>' : ''}
    ${
      a.unavailable
        ? '<p class="warning">' +
          fmt(a.unavailable) +
          t(' groups excluded from ranking.', ' 组无法计算，不参与排名。') +
          (a.requestedChart === 'trend'
            ? t(' Trend hidden because of gaps.', '有缺口，改用明细展示。')
            : '') +
          '</p>'
        : ''
    }
    ${a.definition ? '<p class="metric-explainer">' + esc(a.definition) + '</p>' : a.perc ? '<p class="muted">' + t('Percentages are treated as fractions. Verify the column is consistent.', '百分比按比例处理，请确认整列单位一致。') + '</p>' : ''}
    ${line ? trend(a.groups, view.id, (v) => renderValue(v, a.perc, a.decimals), a.axis) : ''}
    ${a.issues.missingKey ? '<p class="warning">' + fmt(a.issues.missingKey) + ' ' + t('included rows have a blank group.', '行缺少分组信息，已计入空白组。') + '</p>' : ''}
    ${line ? '' : pie ? '<div class="pie-grid">' + composition(a.groups, a.total) + '<div>' + rows + '</div></div>' : groups.length ? '<div class="bars">' + rows + '</div>' : '<p class="warning">' + t('Check the measure, filter and date format.', '请检查数值列、筛选条件和日期格式。') + '</p>'}
    <div class="row between wrap chart-foot">${shortBtn('evidence', 'Table2', s.report.edits?.some((e) => e.source === view.source) ? t('Inspect adjusted rows', '查看计算明细') : t('Inspect rows', '查看原始行'), { id: view.id })}
    ${line || groups.length !== a.groups.length ? shortBtn('groups', 'ListChecks', t('All ', '全部 ') + fmt(a.groups.length) + t(' groups', ' 组'), { id: view.id }) : ''}
    ${mini('comment', 'MessageCircle', t('Comment on analysis', '批注此分析'), { id: view.id })}</div>
    <p class="method">${esc(a.method)}</p>
  </section>`
}
function tasks(s) {
  const d = s.report
  const items = d.actions.filter((a) =>
    s.taskFilter === 'open' ? !a.done : s.taskFilter === 'gaps' ? (!a.owner || !a.due) && !a.done : true,
  )
  const done = d.actions.filter((a) => a.done).length
  const visible = items.slice(0, s.showCount || 30)
  return `<section class="actions-block">
  <div class="row between wrap"><h2>${t('Action list', '行动清单')} <small>${done ? done + ' / ' + d.actions.length + t(' done', ' 已完成') : d.actions.length ? fmt(d.actions.length) + t(' open', ' 项待落实') : t('No items yet', '尚无事项')}</small></h2>
  <div class="toolbar wrap">${d.kind === 'actions' ? mailButton(d) : ''}${select('task-filter', { all: t('All', '全部'), open: t('To do', '未完成'), gaps: t('Missing details', '待补信息') }, s.taskFilter, 'aria-label="' + t('Filter tasks', '筛选事项') + '"')}${shortBtn('add-task', 'Plus', t('New item', '添加事项'))}</div></div>
  <div class="task-list">${
    visible
      .map(
        (
          a,
        ) => `<div class="action-item ${a.done ? 'done' : ''}"><input name="task-done" type="checkbox" data-id="${a.id}" ${a.done ? 'checked' : ''} aria-label="${esc(t('Complete ', '完成 ') + a.text)}">
    <div><button class="task-text" data-do="edit-item" data-id="${a.id}">${esc(a.text)}</button><div class="row wrap">
      ${btn('edit-item', 'Users', a.owner || t('Add owner', '补负责人'), { c: 'meta' + (!a.owner ? ' missing' : ''), size: 14, data: { id: a.id } })}
      ${btn('edit-item', 'Clock', a.due || t('Add date', '补截止时间'), { c: 'meta' + (!a.due ? ' missing' : ''), size: 14, data: { id: a.id } })}
      ${a.origin === 'ai' ? '<small>' + t('AI suggestion', 'AI 建议') + '</small>' : ''}${reference(d, a.ref)}</div></div>
    <div class="toolbar">${local ? mini('to-code', 'SquareTerminal', t('Create a coding task', '转为代码任务'), { id: a.id }) : ''}${mini('comment', 'MessageCircle', t('Comment', '批注'), { id: a.id })}${mini('edit-item', 'Pencil', t('Edit', '编辑'), { id: a.id })}</div></div>`,
      )
      .join('') ||
    '<p class="empty">' +
      t(
        'No matching tasks. Add an item or select evidence.',
        '暂无符合条件的事项。可手动补充，或从原文添加。',
      ) +
      '</p>'
  }</div>
    ${items.length > visible.length ? btn('show-more', 'ChevronDown', t('Load more', '显示更多')) : ''}</section>`
}
function drafts(s) {
  return s.report.drafts
    .map(
      (
        d,
      ) => `<section class="draft-section"><div class="row between wrap"><h2>${t('AI draft', 'AI 草案')}</h2>
    <div class="toolbar wrap">${shortBtn('promote', 'Check', t('Add to summary', '加入正文'), { id: d.id })}${local ? shortBtn('revise', 'Sparkles', t('Revise', '继续改写'), { id: d.id }) : ''}${local ? mini('to-code', 'SquareTerminal', t('Create a coding task', '转为代码任务'), { id: d.id }) : ''}${shortBtn('edit-draft', 'Pencil', t('Edit', '编辑'), { id: d.id })}${mini('remove-draft', 'Trash2', t('Remove', '删除'), { id: d.id })}</div></div>
    <p class="muted">${esc(d.by)} · ${d.ungrounded ? t('Written without sources. ', '未使用材料。 ') : ''}${d.stale ? t('Evidence changed. Check these earlier references.', '依据已变动，请重新核对这些旧引用。') : t('Verify claims before sharing.', '请复核后再分享。')}</p>
    ${d.sections.map((sec, index) => `<div class="claim"><p>${esc(sec.text)}</p>${(sec.formulas || []).map((f) => '<p class="arithmetic">' + esc(f) + '</p>').join('')}<div class="row wrap">${sec.evidence.map((e, k) => btn('inspect-claim', 'Quote', e.key, { data: { id: d.id, index, k }, tip: e.where, c: 'meta', size: 13 })).join('')}</div></div>`).join('')}</section>`,
    )
    .join('')
}
function notes(s) {
  const d = s.report
  const decisions = new Set(d.kind === 'actions' ? decisionNotes(d) : [])
  const entries = d.notes.filter((n) => !decisions.has(n))
  if (d.kind === 'actions' && !entries.length)
    return (
      '<div class="toolbar meeting-notes">' +
      shortBtn('search-sources', 'Search', t('Find a passage', '查找原文')) +
      shortBtn('add-note', 'Plus', t('Decision or note', '添加决定或笔记')) +
      '</div>'
    )
  return `<section class="quote-block"><div class="row between wrap"><h2>${d.kind === 'actions' ? t('Background & notes', '背景与笔记') : t('Notes & excerpts', '摘录与笔记')}</h2>
  <div class="toolbar">${shortBtn('search-sources', 'Search', t('Find evidence', '查找原文'))}${shortBtn('add-note', 'Plus', t('New note', '写笔记'))}</div></div>
  ${entries.map((n) => `<div class="note"><div class="note-inner"><p>${esc(n.text)}</p><div class="row wrap">${reference(d, n.ref)}${n.tag === 'edited' ? '<small>' + t('Edited', '已改写') + '</small>' : ''}</div></div><div class="toolbar">${local ? mini('to-code', 'SquareTerminal', t('Create a coding task', '转为代码任务'), { id: n.id }) : ''}${mini('comment', 'MessageCircle', t('Comment', '批注'), { id: n.id })}${mini('edit-item', 'Pencil', t('Edit', '编辑'), { id: n.id })}</div></div>`).join('') || '<p class="empty">' + t('Pin a passage from a source, or add a note.', '可从原文选择摘录，或自己写一条笔记。') + '</p>'}</section>`
}
import { boardView } from './board.mjs'
import { changesView, versionBanner, dataView } from './review-pane.mjs'
export function result(s) {
  const d = s.report
  const open = d.comments.filter((c) => !c.done).length
  const summaryTable = tableSummary(s)
  const note = revisitHint(d)
  const warnings = [
    ...new Set([
      ...(d.caveats || []),
      ...[scopeNote(d)].filter(Boolean),
      ...d.sources.map(rangeInfo).filter(Boolean),
      ...d.sources.flatMap((x) => x.warnings),
    ]),
  ]
  return `<article class="paper">
    <div class="document-heading">${titleInput(d)}
      <div class="row wrap document-tools">
        ${shortBtn('sources', 'Paperclip', d.sources.length ? fmt(d.sources.length) + t(d.sources.length === 1 ? ' source' : ' sources', ' 份材料') : t('Add sources', '添加材料'))}
        ${local && d.sources.some((src) => src.kind === 'table') ? shortBtn('ask-table', 'Table2', t('Ask about rows', '查表提问')) : ''}
        ${d.edits?.length ? shortBtn('edit-log', 'Pencil', t('Corrections ', '修正记录 ') + fmt(d.edits.length)) : ''}
        ${shortBtn('comments', 'MessageCircle', t('Comments', '批注') + (open ? ' ' + open : ''))}
        ${!d.comparison && !d.outputTable ? shortBtn('save-method', 'Bookmark', t('Save template', '保存模板')) : ''}
        ${d.sources.length && !d.outputTable ? shortBtn('fresh-version', 'RefreshCcw', t('Update sources', '更新材料')) : ''}
        ${local ? btn('ask', 'Sparkles', t('Ask AI', '请 AI 协助'), { c: 'soft only-small' }) : ''}
        <span id="pending-flows" class="row wrap">${pendingTasks(s)}</span>
      </div>
      <div class="goal-line">${objective(d.goal)}${canRevisit(d) && !note ? shortBtn('revisit', 'SquarePen', t('Change request', '换个要求')) : ''}</div>
      ${note}
      ${warnings.length ? '<div class="hint">' + icon('Info', 15) + '<div>' + warnings.map(esc).join('<br>') + '</div></div>' : ''}
      ${s.templateHint ? '<div class="hint">' + esc(s.templateHint) + '</div>' : ''}
    </div>
    ${versionBanner(s)}${changesView(s)}${dataView(s)}
    ${summaryTable}
    ${d.views.map((v) => (summaryTable ? '<details class="metric-detail"><summary>' + esc(s.stats.get(v.id).label) + '<small>' + esc(s.stats.get(v.id).headline) + '</small></summary>' + chart(s, v) + '</details>' : chart(s, v))).join('')}
    ${d.sources.some((x) => x.kind === 'table') ? btn('add-view', 'Plus', t('Add analysis', '增加分析'), { c: 'outline add-view' }) : ''}
    ${d.kind === 'actions' ? decisionStrip(d, reference) : ''}
    ${d.kind === 'actions' || d.actions.length ? tasks(s) : ''}
    ${mailView(d)}
    ${boardView(s)}
    ${(!d.board && !d.comparison && d.kind !== 'table' && d.sources.length) || d.notes.length ? notes(s) : ''}
    ${drafts(s)}
    <section class="summary"><div class="row between"><h2>${t('Your summary', '结论与说明')}</h2>${mini('comment', 'MessageCircle', t('Comment', '添加批注'), { id: 'summary' })}</div>
    ${area('body', d.body, 'maxlength="50000" rows="' + Math.min(24, Math.max(4, d.body.split('\n').length + Math.floor(d.body.length / 73))) + '" aria-label="' + t('Your summary', '结论与说明') + '" placeholder="' + t('Write what matters, identify an open question or note the next step…', '写下你的判断、想核对的问题，或下一步行动…') + '"')}</section>
    <div class="row between wrap footer-actions"><div class="row wrap">${shortBtn('add-note', 'NotebookPen', t('Add note', '添加笔记'))}${shortBtn('add-task', 'ListChecks', t('Add task', '添加待办'))}</div>${btn('export', 'Download', t('Export', '导出成果'), { c: 'primary' })}</div>
  </article>`
}

export function viewEditor(s, v) {
  const tbl = tableOf(s, v)
  const tables = s.report.sources.filter((x) => x.kind === 'table')
  const cols = toPairs(tbl.headers)
  const filter = (f, i) =>
    `<div class="condition">${select('filter-col-' + i, cols, f.col, 'aria-label="' + t('Column', '筛选列') + '"')}${select('filter-test-' + i, tests(), f.test, 'aria-label="' + t('Condition', '条件') + '"')}${field('filter-val-' + i, f.value, 'aria-label="' + t('Value', '比较值') + '" maxlength="300" list="values-' + i + '" ' + (['present', 'empty'].includes(f.test) ? 'disabled' : 'required'))}<datalist id="values-${i}">${[
      ...new Set(tbl.rows.slice(0, 1000).map((r) => r.cells[f.col])),
    ]
      .slice(0, 60)
      .map((v) => '<option value="' + esc(v) + '">')
      .join('')}</datalist>${mini('del-filter', 'X', t('Remove condition', '移除条件'), { i })}</div>`
  s.v = v
  const html = `<div class="properties">
    ${label(t('Worksheet', '工作表'), select('view-table', Object.fromEntries(tables.map((s) => [s.id, displayName(s)])), v.source))}
    <div class="pair">${label(t('Group by', '分组依据'), select('key', { '-1': t('All rows', '不分组'), ...cols }, v.key))}
    ${label(t('Date grouping', '日期口径'), select('period', periods(), v.period, v.key < 0 ? 'disabled' : ''))}</div>
    <div class="pair">${label(t('Second grouping', '第二级分组'), select('secondary', { '-1': t('None', '无'), ...cols }, v.secondary))}
    ${label(t('Order', '排序'), select('sort', { desc: t('Largest first', '从大到小'), asc: t('Smallest first', '从小到大'), name: t('Group name', '分组名称'), order: t('Source order', '原始顺序') }, v.sort))}</div>
    <div class="pair">${label(t('Measure', '数值列'), select('metric', cols, v.metric, v.op === 'count' ? 'disabled' : ''))}
    ${label(t('Calculation', '计算方式'), select('op', ops(), v.op))}</div>
    <div id="ratio-input" ${v.op === 'ratio' ? '' : 'hidden'}>${label(t('Divide by the sum of', '分母列（分别求和后相除）'), select('denominator', { '': t('Select…', '请选择…'), ...cols }, v.denominator ?? '', v.op === 'ratio' ? 'required' : 'disabled'))}</div>
    <small id="metric-definition">${esc(definition(v.op))}</small>
    <div class="pair">${label(t('Chart', '图表'), select('chart', { bar: t('Bars', '条形图'), pie: t('Share · pie & table', '占比 · 饼图和表格'), trend: t('Trend · line', '趋势 · 折线图') }, v.chart || 'bar'))}
      ${label(t('Decimal places', '显示小数位数'), select('decimals', Object.fromEntries([['', t('Auto', '自动')], ...Array.from({ length: 7 }, (_, i) => ['d' + i, i])]), v.decimals == null ? '' : 'd' + v.decimals, countMeasure(v.op) ? 'disabled' : ''))}</div>
    ${label(t('Heading (optional)', '标题（可选）'), field('view-title', v.title || '', 'maxlength="120"'))}
    <div id="group-controls">${groupControls(tbl, v)}</div>
    <div class="row between"><strong>${t('Match all conditions', '满足以下全部条件')}</strong>${v.filters.length < 6 ? shortBtn('add-filter', 'Plus', t('Filter', '筛选条件')) : ''}</div>
    ${v.filters.map(filter).join('')}
    <div id="preview" role="status" class="analysis-preview"></div></div>`
  dialog(t('Analysis settings', '调整分析'), html, cancel() + submit(t('Apply', '应用设置')), {
    form: 'view',
    c: 'medium',
  })
  preview(s)
}
export function readEditor(s, form) {
  const vals = formValues(form),
    v = s.v
  return {
    ...v,
    chart: vals.chart,
    decimals: !countMeasure(vals.op) && vals.decimals ? Number(vals.decimals.slice(1)) : undefined,
    title: vals['view-title'],
    mapping: readGroups(form),
    key: Number(vals.key),
    secondary: Number(vals.secondary),
    op: vals.op,
    metric: Number(vals.metric ?? v.metric),
    denominator: vals.op === 'ratio' ? (vals.denominator ? Number(vals.denominator) : -1) : undefined,
    period: vals.period || 'raw',
    sort: vals.sort,
    filters: v.filters.map((_, i) => ({
      col: Number(vals['filter-col-' + i]),
      test: vals['filter-test-' + i],
      value: vals['filter-val-' + i] || '',
    })),
  }
}
export function preview(s) {
  const target = $('preview')
  if (!target) return
  const form = target.closest('form')
  try {
    const v = readEditor(s, form)
    const a = analyze(tableOf(s, v), v)
    target.innerHTML =
      '<strong>' +
      esc(a.headline) +
      '</strong><span>' +
      esc(fmt(a.reasons.used)) +
      ' ' +
      t('included', '行计入') +
      ' · ' +
      fmt(a.groups.length) +
      ' ' +
      t('groups', '组') +
      '</span>'
  } catch (e) {
    target.textContent = e.message
  }
}
export function fixEditor(s, node) {
  const tbl = tableOf(s, s.v)
  const v = readEditor(s, node.form)
  if (node.name === 'view-table')
    return viewEditor(s, { ...suggest(s.report.sources.find((x) => x.id === node.value)), id: v.id })
  if (node.name === 'key') {
    v.period = describe(tbl)[v.key]?.date ? 'month' : 'raw'
    node.form.elements.period.value = v.period
    node.form.elements.period.disabled = v.key < 0
  }
  if (['period', 'key'].includes(node.name)) {
    $('group-controls').innerHTML = groupControls(tbl, { ...v, mapping: null })
  }
  if (node.name === 'chart' && node.value === 'trend') node.form.elements.sort.value = 'name'
  if (node.name === 'op') {
    node.form.elements.metric.disabled = v.op === 'count'
    node.form.elements.decimals.disabled = countMeasure(v.op)
    $('ratio-input').hidden = v.op !== 'ratio'
    node.form.elements.denominator.disabled = v.op !== 'ratio'
    node.form.elements.denominator.required = v.op === 'ratio'
    $('metric-definition').textContent = definition(v.op)
  }
  if (node.name.startsWith('filter-test-')) {
    const val = node.parentNode.querySelector('input')
    val.disabled = ['present', 'empty'].includes(node.value)
    val.required = !val.disabled
  }
  if (node.name.startsWith('filter-col-')) return viewEditor(s, v)
  preview(s)
}

const pageSize = 40
function pager(total, page) {
  return (
    '<div class="toolbar">' +
    mini('page-left', 'ChevronLeft', t('Previous', '上一页')) +
    '<span>' +
    Math.min(total, page * pageSize + 1) +
    '–' +
    Math.min(total, (page + 1) * pageSize) +
    ' / ' +
    total +
    '</span>' +
    mini('page-right', 'ChevronRight', t('Next', '下一页')) +
    '</div>'
  )
}
export function evidence(s, info) {
  const { id, index, reason, groups, src, page = 0 } = info
  const view = id && viewOf(s, id)
  const source = src ? workingTable(s.report, src) : tableOf(s, view)
  const a = view && s.stats.get(id)
  const g = a && index != null ? a.groups[+index] : null
  const records = a
    ? g
      ? a.records.filter((r) => r.group === g.key)
      : reason
        ? a.records.filter((r) => r.reason === reason)
        : a.records
    : source.rows.map((row) => ({ row }))
  const total = groups ? a.groups.length : records.length
  s.evidence = { ...info, page, total }
  const rowNumber = t('Row', '行')
  const showUse = a && !reason
  const header = groups
    ? [a.axis, a.label, t('Rows', '记录数')]
    : [rowNumber, ...(showUse ? [t('In calculation', '计算处理')] : []), ...source.headers]
  const stacked = !groups && (header.length <= 10 || records.length === 1)
  const field = (label) =>
    stacked ? '<span class="row-key" aria-hidden="true">' + esc(label) + '</span>' : ''
  const lo = page * pageSize
  const html = (groups ? a.groups : records)
    .slice(lo, lo + pageSize)
    .map((r, i) => {
      if (groups)
        return `<tr><td>${btn('evidence', '', r.label, { data: { id, index: lo + i }, c: 'textual' })}</td><td>${esc(showMeasure(r, a.perc))}${showFraction(r) ? '<small>' + esc(showFraction(r)) + '</small>' : ''}</td><td>${r.n}</td></tr>`
      return (
        '<tr><td>' +
        field(rowNumber) +
        btn('source', '', String(r.row.line), { data: { src: source.id, line: r.row.line }, c: 'textual' }) +
        mini('fix-row', 'Pencil', t('Correct row ', '修正行 ') + r.row.line, {
          src: source.id,
          line: r.row.line,
          col: view?.metric ?? 0,
        }) +
        '</td>' +
        (showUse ? '<td>' + field(header[1]) + statusNames()[r.reason] + '</td>' : '') +
        r.row.cells
          .map((v, k) => {
            const measure = (k === view?.metric || k === view?.denominator) && view?.op !== 'count'
            const edit = r.row.updates?.some((e) => e.col === k)
            const missing = measure && ['missing', 'invalid'].includes(r.reason)
            const body =
              missing || edit
                ? btn(
                    'fix-row',
                    '',
                    v === 0 ? '0' : edit ? v || t('Cleared', '已清空') : v || t('Fill in', '补录'),
                    {
                      c: 'cell-update',
                      tip: t('Correct this value', '修正此值'),
                      data: { src: source.id, line: r.row.line, col: k },
                    },
                  )
                : esc(v)
            return (
              '<td class="' +
              (measure ? 'measure ' : '') +
              (edit ? 'edited-value' : '') +
              '">' +
              field(source.headers[k]) +
              body +
              '</td>'
            )
          })
          .join('') +
        '</tr>'
      )
    })
    .join('')
  const label = groups
    ? t('All groups', '全部分组')
    : g
      ? [g.label, showMeasure(g, a.perc), showFraction(g)].filter(Boolean).join(' · ')
      : reason
        ? statusNames()[reason]
        : t('Source rows', '原始行')
  dialog(
    label,
    `<div class="row between wrap"><span class="muted">${esc(a?.method || displayName(source))}</span>${total > pageSize ? pager(total, page) : ''}</div>
    ${groups ? '' : '<small>' + t('Select a row number to see the original. Use the pencil to correct this copy.', '点行号看原值，点铅笔修正当前副本。') + '</small>'}
    <div class="grid-scroll${stacked ? ' row-list' : ''}"><table><thead><tr>${header.map((h) => '<th scope="col">' + esc(h) + '</th>').join('')}</tr></thead><tbody>${html}</tbody></table></div>`,
    (g ? btn('groups', 'ArrowLeft', t('All groups', '全部分组'), { data: { id } }) : '') +
      btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
    { c: 'wide' },
  )
  if (total <= pageSize) return
  for (const [key, disabled] of [
    ['page-left', page <= 0],
    ['page-right', lo + pageSize >= total],
  ])
    $('dialog').querySelector('[data-do="' + key + '"]').disabled = disabled
}
export function sourceDialog(s, ref) {
  const src = s.report.sources.find((a) => a.id === ref.source)
  requireThat(src, t('Source unavailable', '来源不可用'))
  s.ref = ref
  const lines = src.units || src.rows
  const index = lines.findIndex((x) => x.line === ref.line)
  const html = lines
    .slice(Math.max(0, index - 1), index + 2)
    .map((n) => {
      const active = n.line === ref.line
      return `<article class="passage ${active ? 'target' : ''}"><strong>${esc(locationLabel(src, n.line))}</strong><p>${esc(active ? original(s.report.sources, ref) : cut(n.text || n.cells.join(' · '), 210))}</p></article>`
    })
    .join('')
  dialog(
    displayName(src),
    html,
    btn('cite-task', 'ListChecks', t('Add task', '加入待办')) +
      btn('cite-note', 'Quote', t('Keep excerpt', '保存摘录'), { c: 'primary' }),
    { c: 'medium' },
  )
}
export function searchHits(s, q = '', src = '') {
  const found = searchSources(
    s.report.sources.filter((x) => !src || x.id === src),
    q,
  )
  return (
    found
      .map(
        (x) =>
          `<button class="hit" data-do="source" data-src="${x.ref.source}" data-line="${x.ref.line}"><span>${esc(refLabel(s.report.sources, x.ref))}</span><p>${esc(x.text)}</p></button>`,
      )
      .join('') || '<p class="empty">' + t('No matching passage.', '没有匹配的原文。') + '</p>'
  )
}
export function searchMaterials(s, src = '') {
  s.searchIn = src
  dialog(
    t('Search sources', '查找原文'),
    field(
      'evidence-search',
      '',
      'type="search" autofocus placeholder="' +
        t('Try a name or phrase', '输入人名、关键词或短句') +
        '" aria-label="' +
        t('Search', '查找') +
        '"',
    ) +
      '<div class="hits" id="hits">' +
      searchHits(s, '', src) +
      '</div>',
    '',
    { c: 'medium' },
  )
}
export function pendingTasks(s) {
  if (!s.report) return ''
  const pending = s.info.workflows.filter(
    (j) => j.scope === s.report.id && !['closed', 'stopped'].includes(j.state),
  )
  if (!pending.length) return ''
  const next = pending[0]
  const states = {
    waiting: t('Confirm plan', '待确认'),
    review: t('Review draft', '查看草案'),
    failed: t('Check failure', '查看失败原因'),
    interrupted: t('Resume', '继续执行'),
  }
  return (
    btn('open-flow', 'Activity', states[next.state] || t('AI progress', 'AI 进度'), {
      data: { id: next.id },
      c: 'soft',
    }) +
    (pending.length > 1
      ? btn('flows', 'Workflow', t('All tasks', '所有任务') + ' · ' + pending.length, { c: 'textual' })
      : '')
  )
}
