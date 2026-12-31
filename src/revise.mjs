import { ensure, field, integer } from './process.mjs'
import { approvedProfile, effortFor, profileFor, publicPlan, requireRoute } from './plan.mjs'
import { readAmount } from './connections.mjs'
import { summary } from './routing.mjs'

export function currentVersion(job, ticket) {
  ensure(
    ticket === (job.ticket || String(job.updated)),
    'This task has changed. Reopen it. / 任务状态已变化，请重新打开。',
  )
}
function closure(nodes, id) {
  const selected = new Set([id])
  for (let size = 0; size !== selected.size;) {
    size = selected.size
    for (const n of nodes) if (n.deps.some((x) => selected.has(x))) selected.add(n.id)
  }
  return selected
}
function invalidate(n) {
  if (n.result && !n.result.local) {
    const last = n.attempts.findLast((a) => a.state === 'done')
    if (last) last.previous = n.result
  }
  n.result = null
  n.state = 'pending'
  delete n.issue
  delete n.revisionIssue
  delete n.error
  delete n.next
}

// Build the whole transition off to the side. A stale route, bad number or failed
// write must not erase a result or change consent in the running workspace.
export function revisePlan(w, saved, data) {
  currentVersion(saved, data.ticket)
  const job = structuredClone(saved)
  delete job.chosenFormula
  const id = field(data.step, 60)
  const selected = job.nodes.find((n) => n.id === id)
  const canResume = ['waiting', 'failed', 'interrupted', 'stopped'].includes(job.state)
  ensure(canResume || (id && job.state === 'review'), 'This task is no longer editable. / 当前任务不可修改。')
  let affected
  if (id) {
    ensure(
      selected &&
        selected.state !== 'pending' &&
        selected.deps.every((dep) => job.nodes.some((n) => n.id === dep && n.state === 'done')),
      'Choose a step whose inputs are ready. / 请选择前置结果已就绪的步骤。',
    )
    affected = closure(job.nodes, id)
    selected.feedback = field(data.feedback, 1500)
    if (['cross', 'dual'].includes(job.mode)) {
      const final = job.nodes.at(-1)
      final.forced = selected.role === 'resolve'
      if (!final.forced) delete final.feedback
    }
    if (affected.has('combine')) job.approved = false
  } else {
    affected = new Set(job.nodes.filter((n) => n.state !== 'done').map((n) => n.id))
    if (data.feedback != null) job.feedback = field(data.feedback, 1500)
    if (job.state === 'waiting') job.approved = true
  }
  const needs = job.nodes.filter((n) => affected.has(n.id))
  ensure(needs.length, 'There are no remaining steps.')
  if (data.primary) {
    const p = profileFor(w, data.primary)
    job.profiles[p.id] = approvedProfile(p)
    for (const n of selected ? [selected] : needs) n.profile = p.id
  }
  if (data.fallback != null) {
    job.fallback = field(data.fallback, 60)
    if (job.fallback) {
      ensure(job.attempts > 1, 'This plan allows one attempt per step.')
      const p = profileFor(w, job.fallback)
      job.profiles[p.id] = approvedProfile(p)
    }
  }
  if (data.effort != null) job.effort = effortFor(data.effort)
  if (data.recheck != null)
    job.recheck =
      ['brief', 'extract'].includes(job.purpose || 'brief') && job.attempts >= 2 && data.recheck === true
  const tries = job.nodes.flatMap((n) => n.attempts)
  const extra = integer(data.extra, 0, 12, 0)
  ensure(job.cap + extra <= 48, 'Start another task after 48 attempts. / 单项任务最多允许 48 次尝试。')
  job.cap += extra
  const minimum = needs.length
  ensure(
    job.cap >= tries.length + minimum,
    'Allow at least ' +
      Math.max(0, tries.length + minimum - saved.cap) +
      ' more attempts. / 还需至少追加 ' +
      Math.max(0, tries.length + minimum - saved.cap) +
      ' 次。',
  )
  if (data.budget != null && data.budget !== '') {
    const amount = readAmount(data.budget)
    ensure(
      amount > 0 && amount >= (job.budget || 0),
      'Keep or increase the current budget. / 可保留或提高预算。',
    )
    job.budget = amount
  }
  if (job.budget != null) {
    const { known, reserved } = summary(tries)
    ensure(
      reserved !== null && known + reserved < job.budget,
      'Increase the budget or start a new task. / 预算已用完或旧用量无法估算。请增加预算或新建任务。',
    )
  }
  for (const id of new Set([...needs.map((n) => n.profile), job.fallback].filter(Boolean))) {
    const p = requireRoute(w, job, id)
    ensure(
      job.budget == null || (p.priceIn != null && p.priceOut != null),
      'Set token rates before a budgeted retry. / 请先设置连接的输入与输出单价。',
    )
  }
  for (const n of needs) invalidate(n)
  const plan = publicPlan(job, true)
  return { job, affected, plan: { ...plan, step: id, affected: [...affected], minimum } }
}
