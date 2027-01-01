import { t, esc, cut, limits, displayName, locationLabel, requireThat, tidy } from './common.mjs'
import {
  btn,
  mini,
  dialog,
  label,
  field,
  select,
  area,
  cancel,
  submit,
  close,
  formValues,
  toast,
} from './ui.mjs'
import { editLog, maxEdits } from './adjustments.mjs'
import { comparison, comparisonTitle, costs } from './compare.mjs'
import { priceTitle } from './review-export.mjs'
import { calculate, serialize } from './report.mjs'
import { renderValue } from './analysis.mjs'
const valueText = (v) => (v === '' ? t('(blank)', '（空白）') : cut(v, 100))
function history(s) {
  const entries = editLog(s.report)
  const lines = entries
    .map(
      (e) => `<article class="edit-entry">
  <div class="expand"><small>${esc(displayName(e.sheet))} · ${locationLabel(e.sheet, e.line)} · ${esc(e.column)}</small>
  <div><del>${esc(valueText(e.original))}</del> → <strong>${esc(valueText(e.value))}</strong></div>
  ${e.note ? '<p>' + esc(e.note) + '</p>' : ''}</div>
  ${mini('fix-row', 'Pencil', t('Review or restore', '核对或恢复'), { src: e.source, line: e.line, col: e.col })}</article>`,
    )
    .join('')
  dialog(
    t('Corrections', '修正记录'),
    '<p class="muted">' +
      t(
        'Calculations use the values on the right. Originals remain in the handoff file.',
        '统计使用右侧的值。原始值与修正说明会保存在交接文件中。',
      ) +
      '</p>' +
      lines,
    btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
    { c: 'medium' },
  )
}
export function editCell(s, { src, line, col }) {
  const table = s.report.sources.find((x) => x.id === src && x.kind === 'table')
  const row = table?.rows.find((x) => x.line === +line)
  requireThat(row && table.headers[+col] != null, t('Row unavailable.', '这一行无法读取。'))
  const pick = (s.cell = { source: src, line: +line, col: +col })
  const old = s.report.edits.find((x) => same(x, pick))
  const title = displayName(table) + ' · ' + locationLabel(table, pick.line)
  const original = row.cells[pick.col]
  const cols = Object.fromEntries(table.headers.map((h, i) => [i, h]))
  const current = old?.value ?? original
  const preview = row.cells.map((value, i) => table.headers[i] + ' ' + valueText(value)).join('  ·  ')
  const html = `<div class="properties"><strong>${esc(title)}</strong>
 <p class="muted edit-context">${esc(cut(preview, 210))}</p>
 ${label(t('Column', '修正列'), select('edit-column', cols, pick.col))}
 <div class="edit-context">${t('Original · ', '原始值 · ')}${esc(valueText(original))}</div>
 ${label(t('Use this value in the report', '报告采用的值'), area('edit-value', current, 'rows="2" autofocus maxlength="' + limits.field + '"'), t('Recalculates every analysis on this sheet. Leaves the source file untouched.', '重新计算此表的全部分析。原文件保持不变。'))}
 ${label(t('Reason (optional)', '修正说明（选填）'), field('edit-note', old?.note || '', 'maxlength="300" placeholder="' + t('For example, a late report', '例如，门店补报') + '"'), t('Visible in the handoff and the optional Excel evidence sheet.', '交接文件和 Excel 可选的依据表会包含此说明。'))}
 <div id="correction-preview" class="callout" role="status"></div></div>`
  dialog(
    t('Correct a value', '修正数据'),
    html,
    (old ? btn('restore-cell', 'RotateCcw', t('Restore original', '恢复原值')) : '') +
      cancel() +
      submit(t('Recalculate', '重新计算'), 'Check'),
    { form: 'correction' },
  )
  const form = document.querySelector('[data-submit="correction"]')
  form.elements['edit-value'].select()
  refreshEstimate(s, form)
}
const same = (x, y) => x.source === y.source && x.col === y.col && x.line === y.line
function proposed(s, form, restore = false) {
  const cell = s.cell
  const src = s.report.sources.find((x) => x.id === cell.source)
  const original = src.rows.find((x) => x.line === cell.line).cells[cell.col]
  const next = s.report.edits.filter((x) => !same(x, cell))
  if (!restore) {
    const data = formValues(form)
    const value = tidy(data['edit-value'])
    if (value !== original) next.push({ ...cell, value, note: tidy(data['edit-note']) })
  }
  requireThat(
    next.length <= maxEdits,
    t('Up to 500 corrected cells per report.', '每份成果最多修正 500 个单元格。'),
  )
  const test = { ...s.report, edits: next }
  return { next, stats: calculate(test) }
}
export function refreshEstimate(s, form) {
  if (!form?.isConnected || !s.cell) return
  const el = form.querySelector('#correction-preview')
  if (!el) return
  try {
    const { stats, next } = proposed(s, form)
    if (s.report.comparison) {
      const delta = comparison({ ...s.report, edits: next })
      const cost = costs(delta, s.report.price)
      el.textContent = [
        comparisonTitle(delta),
        cost ? priceTitle(cost) : '',
        t('Recheck the updated matches after applying.', '应用后请重新核对匹配结果。'),
      ]
        .filter(Boolean)
        .join(' · ')
      return
    }
    const views = s.report.views.filter((v) => v.source === s.cell.source)
    el.innerHTML =
      views
        .map((v) => {
          const a = s.stats.get(v.id),
            b = stats.get(v.id)
          const after = b.records.find((r) => r.row.line === s.cell.line)
          const use = after?.reason === 'used' ? t('Included', '已计入') : t('Excluded', '未计入')
          return `<p>${esc(a.title || a.label)} · ${use}</p>
       <strong>${a.total === b.total && a.perc === b.perc ? t('Current · ', '当前 · ') : esc(renderValue(a.total, a.perc, a.decimals)) + ' → '}${esc(renderValue(b.total, b.perc, b.decimals))}</strong>
       <p>${esc(b.headline)}</p>`
        })
        .join('') || t('This sheet has no analysis yet.', '该工作表暂无分析。')
  } catch (e) {
    el.textContent = e.message
  }
}
export function correctionEvents(s, change) {
  function apply(form, restore) {
    const { next } = proposed(s, form, restore)
    serialize({ ...s.report, edits: next })
    change((d) => {
      d.edits = next
    }, true)
    close()
    s.cell = null
    toast(t('Recalculated. Check any written conclusions.', '已重新计算，请核对正文中的旧结论。'))
  }
  return {
    actions: {
      'edit-log': () => history(s),
      'fix-row': (data) => editCell(s, data),
      'restore-cell': () => apply(null, true),
    },
    forms: { correction: (form) => apply(form, false) },
  }
}
