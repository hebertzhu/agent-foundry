import { fieldSummary } from './extraction.mjs'
import { criteriaSummary } from './criteria.mjs'
import { t, esc, fmt, requireThat } from './common.mjs'
import { btn, select, area, label, field, dialog, submit, check, formValues } from './ui.mjs'
import { modelNotice, routeName, issueName } from './observations.mjs'
import { amount } from './connections.mjs'
import { api } from './storage.mjs'
import { excerpt } from './planning.mjs'

const reasoning = (p) => p?.protocol === 'chat' && /^https:\/\/api\.deepseek\.com(?:\/|$)/i.test(p.url || '')
const levels = () => ({
  off: t('Off', '关'),
  low: t('Low', '低'),
  high: t('High', '高'),
  max: t('Max', '最高'),
})
const roles = () => ({
  formula: t('Build a formula', '取数并列式'),
  estimate: t('Independent estimate', '独立试算'),
  read: t('Read the fields', '独立提取'),
  audit: t('Check the premise', '独立检查提问前提'),
  second: t('Rebuild by column', '按列独立列式'),
  resolve: t('Compare and resolve', '比对原文，复核分歧'),
  draft: t('Draft', '起草'),
  analysis: t('Analysis', '分析'),
  counter: t('Check assumptions', '核对假设'),
  combine: t('Combine', '整合'),
  review: t('Final review', '复核修订'),
})
const title = (n) => n.task || roles()[n.role] || n.id
function labelFor(job, id) {
  return (
    '<strong>' +
    esc(job.profiles[id] || '') +
    '</strong><small class="receipt-line">' +
    esc(routeName(job.routes[id])) +
    '</small>'
  )
}
export function attemptLog(node, job) {
  const current = node.attempts.at(-1)
  const item = (a, i) => {
    const previous = a.previous?.sections?.map((s) => '<p class="pre">' + esc(s.text) + '</p>').join('')
    const details = [
      a.input == null || a.output == null
        ? t('Usage unknown', '用量未知')
        : fmt(a.input) + ' / ' + fmt(a.output) + ' tokens',
      a.cost != null ? amount(a.cost) : a.hold != null ? t('Reserved ', '预留 ') + amount(a.hold) : '',
      a.reported ? t('Reported model · ', '服务自报模型 · ') + a.reported : '',
      a.feedback ? t('Step note · ', '本步要求 · ') + a.feedback : '',
      a.effort ? t('DeepSeek reasoning · ', 'DeepSeek 推理 · ') + levels()[a.effort] : '',
      a.flagged ? t('A local check requested a revision.', '本机验收发现疑点，已要求修订。') : '',
      a.recheck ? t('Checked again with the same connection.', '使用同一个连接复核。') : '',
      a.error,
      a.retryAfter
        ? t('Service requested a wait of ', '服务要求等待 ') + Math.ceil(a.retryAfter / 1000) + ' s'
        : '',
    ].filter(Boolean)
    return `<details class="try-log"><summary>${esc('#' + (i + 1) + '  ' + a.label + ' · ' + (issueName(a.issue) || (a.state === 'done' ? t('Complete', '完成') : a.state === 'running' ? t('Working', '执行中') : t('Interrupted', '已中断'))) + (a.ms != null ? ' · ' + fmt(a.ms) + ' ms' : '') + (previous ? t(' · Earlier result', ' · 原结果') : ''))}</summary>
    <small class="receipt-line">${esc(routeName(a.route))}</small>
    ${details.map((v) => '<p>' + esc(v) + '</p>').join('')}${previous ? '<strong>' + t('Earlier output', '上次输出') + '</strong>' + previous : ''}</details>`
  }
  const redo =
    ['review', 'waiting', 'stopped', 'interrupted', 'failed'].includes(job.state) &&
    node.state !== 'pending' &&
    node.deps.every((id) => job.nodes.some((n) => n.id === id && n.state === 'done'))
  return (
    '<div class="attempts">' +
    (node.attempts.length
      ? node.attempts.map(item).join('')
      : !node.result?.local
        ? labelFor(job, node.profile)
        : '') +
    (node.result?.local
      ? '<small>' +
        (node.result.calculation
          ? job.mode === 'dual'
            ? t(
                'Same formula, sources and unit, or both blank. No third request.',
                '算式、取数、单位均一致，或双方均留空，未再请求。',
              )
            : t(
                'Same rounded answer and unit, or both blank. No extra request.',
                '舍入后的结果与单位一致，或双方均留空，未额外请求。',
              )
          : t('Same answers and locations. No third request.', '两次结果和出处一致，已省去第三次请求。')) +
        '</small>'
      : '') +
    (current?.route ? '<small class="receipt-line">' + esc(routeName(current.route)) + '</small>' : '') +
    (node.issue && node.issue !== current?.issue
      ? '<p class="warning">' + esc(issueName(node.issue)) + '</p>'
      : '') +
    (node.next
      ? '<div class="next-route">' +
        t('Next attempt after ', '下次尝试于 ') +
        esc(new Date(node.next.at).toLocaleTimeString()) +
        ' · ' +
        labelFor(job, node.next.profile) +
        '</div>'
      : '') +
    (redo
      ? btn('revise-step', 'RefreshCcw', t('Redo this step', '重做这一步'), {
          size: 14,
          c: 'textual',
          data: { step: node.id },
        })
      : '') +
    '</div>'
  )
}
function involved(job, id) {
  if (!id) return job.nodes.filter((n) => n.state !== 'done')
  const set = new Set([id])
  for (const n of job.nodes) if (n.deps.some((k) => set.has(k))) set.add(n.id)
  return job.nodes.filter((n) => set.has(n.id))
}
export function reviseForm(s, choices, step = '', values = {}) {
  const job = s.flow,
    node = job.nodes.find((n) => n.id === step)
  const group = involved(job, step)
  const locked = job.nodes.filter((n) => !group.includes(n) && n.state === 'done')
  const extra = Math.max(0, group.length + job.calls - job.cap)
  const targets = { '': t('Keep assigned connections', '沿用已确认的连接'), ...choices }
  const name = node
    ? t('Redo · ', '重做 · ') + title(node)
    : job.state === 'waiting'
      ? t('Approve the next steps', '放行后续步骤')
      : t('Resume unfinished work', '继续未完成的步骤')
  const lines = group.map((n) => esc(title(n))).join(' → ')
  const backups = {
    keep: t('Keep current choice', '沿用原设置') + (job.fallback ? ' · ' + job.profiles[job.fallback] : ''),
    '': t('No fallback', '不切换'),
    ...choices,
  }
  const fields = `<div class="properties">
    ${field('step', step, 'type="hidden"')}${field('ticket', job.ticket, 'type="hidden"')}${field('routeRevision', s.info.routeRevision, 'type="hidden"')}
    <div class="callout"><strong>${t('Steps to run', '将执行')} · ${group.length}</strong><p>${lines}</p>
    ${locked.length ? '<p>' + t('Keep without calling again · ', '保留且不再请求 · ') + locked.map((n) => esc(title(n))).join('、') + '</p>' : ''}
    ${step && job.gate && group.some((n) => n.id === 'combine') ? '<p>' + t('Pauses for fresh approval before combining.', '整合前会重新等你批准。') + '</p>' : ''}</div>
    ${label(node ? t('Note for this step only', '仅给这一步的补充要求') : t('Instructions for remaining steps', '给后续步骤的补充要求'), area('feedback', values.feedback ?? (node ? node.feedback : job.feedback) ?? '', 'maxlength="1500" rows="3" autofocus'))}
    ${label(node ? t('Use for this step', '这一步使用') : t('Use for the unfinished steps', '剩余步骤改用'), select('primary', targets, values.primary || ''), node ? t('Currently · ', '原连接 · ') + job.profiles[node.profile] : '')}
    ${job.attempts > 1 ? label(t('Fallback for the task', '任务备用连接'), select('fallback', backups, values.fallback ?? 'keep')) : ''}
    ${s.info.profiles.some((p) => p.available && reasoning(p)) ? label(t('DeepSeek reasoning', 'DeepSeek 推理'), select('effort', levels(), values.effort ?? job.effort ?? 'off'), t('Applies to this task’s official DeepSeek Chat connections only.', '仅作用于这个任务的官方 DeepSeek Chat 连接。')) : ''}
    ${['brief', 'extract'].includes(job.purpose) && job.attempts >= 2 ? check('recheck', t('If a check fails, retry the last step once on the same connection', '验收未通过或数字有疑点时，允许原连接自动修订最后一步一次'), values.recheck ?? job.recheck) : ''}
    <div class="pair">${label(t('Extra attempts allowed', '允许追加尝试'), field('extra', values.extra ?? extra, 'type="number" min="0" max="' + Math.min(12, 48 - job.cap) + '" required'), t('Used ', '已用 ') + job.calls + ' / ' + job.cap + t(' · at least ', ' · 至少追加 ') + extra)}
    ${job.budget != null ? label(t('Estimated ceiling · USD', '预估上限 · 美元'), field('budget', values.budget ?? job.budget, 'type="number" step="any" min="' + job.budget + '" max="100000" required'), t('Past charges are retained', '已发生用量继续计入')) : ''}</div>
    <small>${t('Unfinished calls may still be billed. Check the destinations on the next screen.', '未完成的请求也可能计费。下一步可核对接收方，暂不请求模型。')}</small>
    </div>`
  dialog(
    name,
    fields,
    btn('back-flow', '', t('Back', '返回')) +
      submit(t('Review before sending', '核对发送范围'), 'ChevronRight'),
    { form: 'revise', c: 'medium' },
  )
}
export async function checkRevision(s, form) {
  const values = formValues(form)
  if (form.elements.recheck) values.recheck = form.elements.recheck.checked
  const request = { id: s.flow.id, ...values }
  if (request.fallback === 'keep') delete request.fallback
  const job = await api('flow-preview', request)
  if (!form.isConnected || s.flow?.id !== job.id) return
  s.reviseRequest = request
  s.reviseValues = values
  const affected = job.nodes.filter((n) => job.affected.includes(n.id))
  const relevant =
    job.mode === 'files'
      ? job.sources.filter((s) => affected.some((n) => n.file === s.ref?.source))
      : job.sources
  const keep = job.nodes.filter((n) => !job.affected.includes(n.id) && n.state === 'done')
  const other = job.nodes.filter((n) => !job.affected.includes(n.id) && n.state !== 'done')
  const waiting = job.gate && !job.approved && affected.some((n) => n.id === 'combine')
  const steps = affected
    .map(
      (n) =>
        '<div class="route-stop"><div>' +
        esc(title(n)) +
        (waiting && ['combine', 'review'].includes(n.role)
          ? '<small>' + t('After approval', '批准后') + '</small>'
          : '') +
        '</div><div>' +
        labelFor(job, n.profile) +
        (n.feedback ? '<p>' + esc(n.feedback) + '</p>' : '') +
        '</div></div>',
    )
    .join('')
  const shortList = (items, name) =>
    items.length ? '<p>' + name + items.map((n) => esc(title(n))).join(' · ') + '</p>' : ''
  const budget =
    job.budget != null
      ? '<p>' +
        t('Budget · ', '预算 · ') +
        esc(amount(job.budget)) +
        ' · ' +
        t('Estimated ', '已知估算 ') +
        esc(amount(job.known)) +
        ' · ' +
        t('Reserved for unknowns ', '用量未知预留 ') +
        esc(amount(job.reserved)) +
        '</p>'
      : ''
  const body = `<p class="pre">${esc(job.goal)}</p>
   <div class="callout">
   <strong>${relevant.length ? t(relevant.length + ' excerpts and relevant drafts', relevant.length + ' 份片段与有关草稿') : t('Request and relevant drafts', '要求与有关草稿')}</strong>
   <p>${t('Used ', '已用 ')}${job.calls} / ${job.cap} · ${t('Up to ', '每步最多 ')}${job.attempts}${t(' attempts per step', ' 次尝试')}</p>
   ${[job.fallback, ...affected.map((n) => n.profile)].some((id) => reasoning(job.routes[id])) ? '<p>' + t('DeepSeek reasoning · ', 'DeepSeek 推理 · ') + esc(levels()[job.effort]) + '</p>' : ''}
   ${job.recheck && (job.mode === 'files' || affected.includes(job.nodes.at(-1))) ? '<p>' + (job.cap - job.calls > affected.length ? t('One optional correction per final step within these limits, using the same connection.', '上述上限内，每个最终步骤可由相同连接自动修订一次。') : t('No spare attempt for an automatic correction.', '没有剩余次数用于自动修订，可返回追加。')) + '</p>' : ''}
   ${fieldSummary(job.fields)}${criteriaSummary(job.criteria)}${budget}${shortList(keep, t('Kept · ', '保留 · '))}${shortList(other, t('Still paused · ', '仍暂停 · '))}
   </div>
   ${['dual', 'cross'].includes(job.mode) && job.step === 'resolve' ? '<p>' + (job.purpose === 'calculate' ? t('Redoing the comparison sends both suggestions and the excerpts, even when they agree.', '主动重做比对会重新发送材料和双方建议，包括一致的结果。') : t('Redoing the comparison asks for every field, including agreements.', '主动重做比对会重新询问全部字段，包括双方一致的项。')) + '</p>' : ''}
   ${steps}
   ${job.fallback ? '<div class="route-stop"><div>' + t('Fallback', '允许备用') + '</div><div>' + labelFor(job, job.fallback) + '</div></div>' : '<p>' + t('No fallback', '不切换备用连接') + '</p>'}
   ${job.feedback ? '<p class="pre">' + t('Notes · ', '补充说明 · ') + esc(job.feedback) + '</p>' : ''}
   <details><summary>${t('Original request material and earlier drafts', '原请求材料和已有草稿')}</summary>
   ${job.previous ? '<p class="pre">' + esc(job.previous) + '</p>' : ''}${relevant.map((x) => excerpt(x)).join('')}
   ${
     keep
       .filter((n) => affected.some((a) => a.deps.includes(n.id)))
       .map(
         (n) =>
           '<h3>' +
           esc(title(n)) +
           '</h3><pre>' +
           esc(JSON.stringify(n.result.items || n.result.views || n.result.sections, null, 2)) +
           '</pre>',
       )
       .join('') || (!relevant.length && !job.previous ? '<p>' + t('No attachments', '无附件') + '</p>' : '')
   }</details>
   <p class="muted">${modelNotice()}</p>
   ${check('consent', t('Allow these connections to receive the selected material, instructions and dependent results.', '允许上述连接处理指定材料、要求和依赖步骤的结果。'), false, 'required')}`
  dialog(
    t('Confirm destinations', '确认发送目标'),
    body,
    btn('edit-revision', '', t('Back', '返回修改')) +
      submit(
        request.step
          ? t('Redo', '确认重做')
          : s.flow.state === 'waiting'
            ? t('Approve & combine', '确认并整合')
            : t('Resume', '继续执行'),
        'Play',
      ),
    { form: 'resume', c: 'medium' },
  )
}
export async function applyRevision(s, form) {
  requireThat(
    form.elements.consent.checked && s.flow?.id === s.reviseRequest?.id,
    t('Confirm the destinations first.', '请先确认目标。'),
  )
  const job = await api('flow-resume', s.reviseRequest)
  delete s.reviseValues
  delete s.reviseRequest
  return job
}
