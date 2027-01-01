import { t, zh, esc, cut, tidy, displayName, requireThat } from './common.mjs'
import { dialog, area, label, btn, cancel, submit } from './ui.mjs'
import { ops, tests } from './analysis.mjs'
import { wantsMail } from './meeting.mjs'
import { crossSourceGoal } from './intent.mjs'
import { draft } from './report.mjs'
import { analysisPlan } from './table-plan.mjs'
import { workingTable } from './adjustments.mjs'
import { reviewCalculation } from './calculation-review.mjs'

// Keep the saved rules authoritative. A new parser must never silently rewrite a
// saved deliverable. Surface a concrete difference and offer a separate copy.
const plans = new WeakMap()
function requested(d, source) {
  const signature = JSON.stringify([zh, d.goal, d.edits, d.sources.length])
  const last = plans.get(source)
  if (last?.signature === signature) return last.plan
  const plan = analysisPlan(
    workingTable(d, source.id),
    d.goal,
    d.sources.filter((s) => s.kind === 'table').length === 1,
  )
  plans.set(source, { signature, plan })
  return plan
}
const sameRule = (a, b) =>
  a.col === b.col && a.test === b.test && tidy(a.value).toLowerCase() === tidy(b.value).toLowerCase()
export const canRevisit = (d) => !d.comparison && !d.outputTable && d.sources.length > 0
export function difference(d) {
  if (!canRevisit(d) || !d.goal || d.caveats?.length) return ''
  if (d.kind === 'actions' && !d.mail && wantsMail(d.goal))
    return t(
      'The saved checklist has no follow-up draft. A new copy can rebuild the assignments and dates from the source.',
      '原清单没有跟进稿。可以根据原文重新整理分工和日期，另存一份。',
    )
  if (
    d.kind === 'brief' &&
    !d.board &&
    crossSourceGoal(d.goal) &&
    d.sources.filter((s) => s.kind === 'text').length > 1
  )
    return t(
      'These excerpts were saved separately. Try comparing the sources by question.',
      '这份摘录按材料分别整理，可以在副本里按问题对照。',
    )
  if (d.kind !== 'table' || !d.views.length) return ''
  const first = d.views[0]
  const sheet = d.sources.find((src) => src.id === first.source)
  const { views, gaps } = requested(d, sheet)
  const onSheet = d.views.filter((v) => v.source === sheet.id)
  const missing = views[0].filters.find((f) =>
    onSheet.some((v) => !v.filters.some((rule) => sameRule(f, rule))),
  )
  if (missing)
    return (
      t(
        'A saved calculation does not use this condition from the request · ',
        '已有计算未全部使用要求中的条件 · ',
      ) + [sheet.headers[missing.col], tests()[missing.test], missing.value].join(' ')
    )
  const unknown = gaps.find((g) => g.kind === 'filter')
  if (unknown && onSheet.every((v) => !v.filters.length))
    return (
      t('No filter is set. Check this part of the request · ', '已保存的计算未设筛选，请核对要求 · ') +
      unknown.text
    )
  if (gaps.length) return ''
  const absent = views.find(
    (v) =>
      !['sum', 'count'].includes(v.op) &&
      !onSheet.some((a) => a.op === v.op && a.metric === v.metric && a.denominator === v.denominator),
  )
  if (absent)
    return (
      t('Check a possible missing calculation · ', '请核对可能遗漏的计算 · ') +
      sheet.headers[absent.metric] +
      ' · ' +
      ops()[absent.op] +
      (absent.op === 'ratio' ? ' ÷ ' + sheet.headers[absent.denominator] : '')
    )
  return ''
}
export function revisitHint(d) {
  const note = difference(d)
  return note
    ? `<div class="revisit-hint">${esc(note)}${btn('revisit', 'RefreshCcw', t('Rebuild a copy', '按要求另做一份'), { c: 'textual compact' })}</div>`
    : ''
}
export function revisit(d) {
  const sheet = d.sources.find((src) => src.id === d.views[0]?.source)
  dialog(
    t('Rebuild from the same sources', '用已有材料另做一份'),
    label(
      t('Request', '要求'),
      area('revisit-goal', d.goal, 'autofocus rows="4" maxlength="4000" required'),
    ) +
      (sheet && d.kind === 'table'
        ? '<p>' + t('Sheet · ', '使用表格 · ') + esc(displayName(sheet)) + '</p>'
        : '') +
      '<p class="muted">' +
      t(
        'The copy uses the imported material and cell corrections. It rebuilds the result from your request. Existing calculations, manual notes, progress and drafts stay in the original. No AI request.',
        '副本用已导入的材料和单元格修正，根据要求重新整理。已有计算、手写内容、完成进度和草稿留在原稿。不会调用 AI。',
      ) +
      '</p>',
    cancel() + submit(t('Create copy', '生成副本')),
    { form: 'revisit' },
  )
}
export async function rebuild(s, form, openReport) {
  const d = s.report
  const goal = tidy(form.elements['revisit-goal'].value)
  requireThat(goal && canRevisit(d), t('Enter a request.', '请填写要求。'))
  const review = {}
  const sources = d.sources.map((src) => (src.kind === 'table' ? workingTable(d, src.id) : src))
  const title = cut(d.title, 112) + t(' · recalculated', ' · 重新整理')
  const next = draft(sources, goal, d.kind, title, d.views[0]?.source || '', review)
  next.sources = d.sources
  next.edits = structuredClone(d.edits)
  if (review.gaps) {
    reviewCalculation(s, next, review.gaps, false)
    s.checkPlan.revisit = true
    return
  }
  return openReport(next, true)
}
