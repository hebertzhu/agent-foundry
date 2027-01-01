import { sourceContext } from './source-groups.mjs'
import { createTrial, armContext } from './trial.mjs'
import { compareCalculation, selectCalculation } from './calculate.mjs'
import { localComparison } from './extract.mjs'
import { correctionFor } from './criteria.mjs'
import { randomUUID } from 'node:crypto'
import { PrioritySemaphore, delayUnlessAborted } from './permits.mjs'
import { classify, receipt, retryDecision, summary } from './routing.mjs'
import { revisePlan, currentVersion } from './revise.mjs'
import { join } from 'node:path'
import { mkdtemp, rmdir } from 'node:fs/promises'
import { Shelf } from './library.mjs'
import { mapSettledWithConcurrency } from './concurrency.mjs'
import { clean, ensure } from './process.mjs'
import { runCli } from './agents.mjs'
import { estimate, generate, normalizedUsage } from './connections.mjs'
import { createPlan, publicPlan, promptFor, checkedResult, requireRoute, displayOf } from './plan.mjs'

const live = (s) => ['running', 'queued', 'stopping'].includes(s)
const shortProblem = (e) => clean(e?.message || 'Request failed', 260)
const interrupted = (job) => {
  if (live(job.state)) {
    job.state = 'interrupted'
    for (const n of job.nodes)
      if (n.state === 'running' || n.state === 'queued') {
        delete n.next
        n.state = 'interrupted'
        const a = n.attempts.at(-1)
        if (a?.state === 'running') a.state = 'interrupted'
      }
    job.error = 'Interrupted. Check completed work before resuming. / 上次中断，确认后可继续。'
  }
  return job
}

async function ask(p, prompt, signal, job, home, attempt) {
  if (p.kind === 'gateway') return generate(p, prompt, signal, job.output, '', job.effort)
  const cwd = await mkdtemp(join(home, 'reading-'))
  let text = '',
    usage = null
  try {
    await runCli({
      profile: p,
      cwd,
      signal,
      documents: true,
      readOnly: true,
      timeout: job.timeout * 1000,
      prompt,
      log: (type, body) => {
        if (type === 'message') text = body
      },
      usage: (u) => {
        usage = normalizedUsage(u)
        Object.assign(attempt, usage)
      },
    })
    return { text, usage }
  } finally {
    // An external command may have written something. Never recursively delete it.
    await rmdir(cwd).catch(() => {})
  }
}

export class Jobs extends Shelf {
  running = new Map()
  closing = false
  constructor(w) {
    super(w.home, 'workflows')
    this.work = w
    this.pool = new PrioritySemaphore(w.config.parallel)
    this.load((value) => {
      ensure(
        value?.version === 1 &&
          typeof value.goal === 'string' &&
          Array.isArray(value.nodes) &&
          value.nodes.length > 0 &&
          Array.isArray(value.sources) &&
          value.profiles &&
          value.nodes.every(
            (n) =>
              n &&
              typeof n.id === 'string' &&
              value.profiles[n.profile] &&
              Array.isArray(n.deps) &&
              Array.isArray(n.attempts) &&
              n.attempts.every(
                (a) =>
                  a &&
                  typeof a.label === 'string' &&
                  typeof a.profile === 'string' &&
                  Number.isFinite(a.started),
              ),
          ),
        'Unknown workflow',
      )
      const was = live(value.state)
      interrupted(value)
      if (was) this.write(value)
      return value
    })
  }
  touch(job) {
    job.updated = Math.max(Date.now(), (job.updated || 0) + 1)
    this.write(job)
    this.work.notify()
  }
  list() {
    return [...this.items.values()].map((job) => publicPlan(job)).sort((a, b) => b.updated - a.updated)
  }
  usage() {
    const rows = new Map()
    for (const job of this.items.values()) {
      for (const node of job.nodes) {
        for (const a of node.attempts) {
          // A retry can use another connection. Group by what was actually tried.
          const key = JSON.stringify([a.profile, a.route || a.label])
          const row = rows.get(key) || {
            id: a.profile,
            label: a.label,
            route: a.route,
            tries: 0,
            done: 0,
            failed: 0,
            input: 0,
            output: 0,
            measured: 0,
            cost: 0,
            priced: 0,
            last: 0,
          }
          row.tries++
          if (a.state === 'done') row.done++
          if (a.state === 'failed') row.failed++
          if (Number.isFinite(a.input) && Number.isFinite(a.output)) {
            row.input += a.input
            row.output += a.output
            row.measured++
          }
          if (Number.isFinite(a.cost)) {
            row.cost += a.cost
            row.priced++
          }
          if (a.started >= row.last)
            Object.assign(row, {
              last: a.started,
              label: a.label,
              state: a.state,
              ms: a.ms,
              job: job.id,
              issue: a.issue,
              reported: a.reported,
              retryAt: a.retryAfter ? a.started + (a.ms || 0) + a.retryAfter : null,
            })
          rows.set(key, row)
        }
      }
    }
    return [...rows.values()].sort((a, b) => b.last - a.last)
  }
  get(id) {
    const job = this.items.get(id)
    ensure(job, 'Workflow not found')
    return job
  }
  uses(id) {
    return [...this.items.values()].some((j) => live(j.state) && Object.hasOwn(j.profiles, id))
  }
  resize() {
    this.pool.resize(this.work.config.parallel)
  }
  schedule(job, affected = null) {
    ensure(!this.closing && !this.running.has(job.id), 'Workspace is closing or task is active.')
    job.state = 'queued'
    job.error = ''
    job.ticket = randomUUID()
    this.touch(job)
    const ctl = new AbortController()
    this.running.set(job.id, ctl)
    ctl.done = this.execute(job, ctl.signal, affected)
      .catch((e) => {
        for (const n of job.nodes) {
          if (n.state === 'queued' || n.state === 'running') {
            delete n.next
            n.state = ctl.signal.aborted ? (this.closing ? 'interrupted' : 'stopped') : 'failed'
            const a = n.attempts.at(-1)
            if (a?.state === 'running') a.state = n.state
          }
        }
        job.state = ctl.signal.aborted ? (this.closing ? 'interrupted' : 'stopped') : 'failed'
        job.error = ctl.signal.aborted ? '' : shortProblem(e)
        try {
          this.touch(job)
        } catch {
          job.error = 'Could not save progress. Check local storage. / 进度未能保存，请检查本机存储。'
          this.work.notify()
        }
      })
      .finally(() => this.running.delete(job.id))
    return publicPlan(job, true)
  }
  launch(data) {
    return this.schedule(createPlan(this.work, data))
  }
  trial(data) {
    return this.schedule(createTrial(this.work, data, createPlan))
  }
  async execute(job, signal, affected) {
    while (true) {
      signal.throwIfAborted()
      const ready = job.nodes.filter(
        (n) =>
          (!affected || affected.has(n.id)) &&
          n.state !== 'done' &&
          n.deps.every((id) => job.nodes.some((x) => x.id === id && x.state === 'done')),
      )
      if (!ready.length) {
        if (job.nodes.every((n) => n.state === 'done')) {
          if (job.trial) {
            job.state = 'closed'
            job.resolution = 'measured'
          } else job.state = 'review'
        } else {
          job.state = job.nodes.some((n) => n.state === 'failed') ? 'failed' : 'stopped'
          job.error = 'Other steps still need attention. / 已保留其他分支的状态，请处理未完成的步骤。'
        }
        this.touch(job)
        return
      }
      if (job.gate && !job.approved && ready.some((n) => n.role === 'combine')) {
        job.state = 'waiting'
        this.touch(job)
        return
      }
      const results = await mapSettledWithConcurrency(ready, 4, (n) => this.runNode(job, n, signal))
      signal.throwIfAborted()
      const failure = results.find((r) => r.status === 'rejected')
      if (failure) throw failure.reason
    }
  }
  async runNode(job, node, signal) {
    signal.throwIfAborted()
    const context = sourceContext(armContext(job, node), node)
    const finalStep = node === context.nodes.at(-1)
    const local = job.purpose === 'calculate' ? compareCalculation(job, node) : localComparison(job, node)
    if (local) {
      node.result = local
      node.state = 'done'
      this.touch(job)
      return
    }
    let correction = '',
      checkedDraft = null
    for (let index = 0; index < context.attempts; index++) {
      const who = (index && !checkedDraft && job.fallback) || node.profile
      const release = await this.pool.acquire(
        () => (job.nodes.some((n) => n.state === 'running') ? 1 : 0),
        signal,
      )
      let duration, attempt, deadline, p, lease
      let phase = 'prepare'
      try {
        signal.throwIfAborted()
        p = requireRoute(this.work, job, who)
        if (p.kind === 'gateway') {
          lease = await this.work.requests.enter(p, signal, { scope: job.id })
          signal.throwIfAborted()
          p = requireRoute(this.work, job, who)
        }
        const prompt = promptFor(context, node, correction, checkedDraft)
        const tries = job.nodes.flatMap((n) => n.attempts)
        ensure(tries.length < job.cap, 'Request limit reached. / 已达到请求次数上限。')
        const hold = estimate(p, {
          input: Buffer.byteLength(prompt) + 256,
          output: Math.min(p.output || 8192, job.output),
        })
        if (job.budget != null) {
          const { known, reserved } = summary(tries)
          ensure(
            hold !== null && reserved !== null && known + reserved + hold <= job.budget,
            'Estimated budget reached. / 预计会超出预算。',
          )
        }
        job.state = node.state = 'running'
        delete node.next
        delete node.issue
        delete node.error
        attempt = {
          profile: who,
          label: displayOf(p),
          route: receipt(p),
          state: 'running',
          started: Date.now(),
          hold,
          reason: correction,
          ...(checkedDraft ? { recheck: true } : {}),
          ...(p.kind === 'gateway' && p.protocol === 'chat' && new URL(p.url).hostname === 'api.deepseek.com'
            ? { effort: job.effort || 'off' }
            : {}),
          feedback: node.feedback || '',
        }
        node.attempts.push(attempt)
        phase = 'save'
        this.touch(job)
        phase = 'request'
        deadline = AbortSignal.any([lease?.signal ?? signal, AbortSignal.timeout(job.timeout * 1000)])
        lease?.sent()
        const result = await ask(p, prompt, deadline, job, this.work.home, attempt)
        lease?.release()
        Object.assign(attempt, result.usage || {}, {
          cost: estimate(p, result.usage),
          reported: result.reported || '',
        })
        deadline.throwIfAborted()
        phase = 'check'
        ensure(!result.clipped, 'The model reached its output limit.')
        const checked = checkedResult(result.text, context, finalStep, checkedDraft, node)
        const issues = checked.notes?.filter(
          (n) => !checked.extraction || !['blank', 'disagreement'].includes(n.issue),
        )
        // A content review is never a routing failure. Reuse this same profile
        // once, only when explicitly requested and within the existing limits.
        if (
          context.recheck &&
          index === 0 &&
          finalStep &&
          issues?.length &&
          index + 1 < context.attempts &&
          tries.length + 1 < job.cap
        ) {
          correction = checked.extraction
            ? 'Earlier values could not be located uniquely. Re-check literal matches for ' +
              issues.map((n) => n.field).join(', ') +
              '.'
            : correctionFor(checked.notes)
          attempt.state = 'done'
          attempt.ms = Date.now() - attempt.started
          attempt.previous = checked
          attempt.flagged = true
          checkedDraft = checked
          node.next = { profile: node.profile, at: Date.now() }
          node.state = 'queued'
          phase = 'save'
          this.touch(job)
          continue
        }
        node.result = checked
        node.state = attempt.state = 'done'
        attempt.ms = Date.now() - attempt.started
        phase = 'save'
        this.touch(job)
        return
      } catch (e) {
        lease?.release(e)
        if (phase === 'save')
          throw Error('Could not save progress. Check local storage. / 未能保存进度，请检查本机存储。')
        const cause = deadline?.aborted ? deadline.reason : e
        const problem = signal.aborted ? 'Stopped by user' : shortProblem(cause)
        const issue = signal.aborted ? 'stopped' : classify(cause, phase)
        const state = signal.aborted ? (this.closing ? 'interrupted' : 'stopped') : 'failed'
        Object.assign(node, { state, issue, error: problem })
        if (attempt) {
          Object.assign(attempt, { state, error: problem, issue, ms: Date.now() - attempt.started })
          if (e?.retryAfter) attempt.retryAfter = e.retryAfter
        }
        if (checkedDraft && !signal.aborted) {
          // Keep the usable first result when the optional correction didn't run
          // or failed. Never send the revision to a different destination.
          delete node.next
          node.state = 'done'
          node.result = checkedDraft
          node.revisionIssue = issue
          delete node.error
          delete node.issue
          this.touch(job)
          return
        }
        this.touch(job)
        if (signal.aborted || !attempt || e?.notSent || index + 1 >= context.attempts) throw cause
        const next = requireRoute(this.work, job, job.fallback || node.profile)
        duration = retryDecision(attempt, p, next, index)
        if (duration == null) throw cause
        // No raw gateway messages or original credentials go into a retry prompt.
        correction =
          /^(Unknown (?:citation|sheet|column)|Each section needs|Return only valid JSON|Expected one to eight sections|Copy assigned names|Expected an items array|Return a views array|Unsupported spreadsheet|Invalid calculation|Invalid lookup)/.test(
            problem,
          )
            ? problem
            : 'Prior attempt did not complete. Produce a fresh response.'
        node.next = { profile: next.id, at: Date.now() + duration }
        node.state = 'queued'
        this.touch(job)
      } finally {
        lease?.release()
        release()
      }
      if (duration) await delayUnlessAborted(duration, signal)
      signal.throwIfAborted()
    }
  }
  revise(data, preview = false) {
    const current = this.get(data.id)
    ensure(!current.trial, 'Start a fresh trial to compare results. / 请另开一次试跑。')
    const { job, affected, plan } = revisePlan(this.work, current, data)
    if (preview) return plan
    return this.schedule(job, affected)
  }
  stop(id) {
    const job = this.get(id)
    if (this.running.has(id) && live(job.state)) {
      job.state = 'stopping'
      this.running.get(id).abort(new Error('Stopped'))
    } else {
      ensure(job.state === 'waiting', 'This workflow is no longer active')
      job.state = 'stopped'
    }
    this.touch(job)
  }
  chooseFormula({ id, ticket, step }) {
    const job = structuredClone(this.get(id))
    currentVersion(job, ticket)
    selectCalculation(job, step)
    job.ticket = randomUUID()
    this.touch(job)
    return publicPlan(job, true)
  }
  reviewable(id, result, ticket, figuresReviewed) {
    const job = this.get(id)
    currentVersion(job, ticket)
    ensure(job.state === 'review' && ['accepted', 'dismissed'].includes(result), 'Review has ended')
    const flagged =
      ['brief', 'extract', 'calculate', 'lookup'].includes(job.purpose || 'brief') &&
      result === 'accepted' &&
      (job.mode === 'files'
        ? job.nodes.some((n) => n.result?.notes?.length)
        : Boolean(job.nodes.at(-1).result?.notes?.length))
    ensure(
      !flagged || figuresReviewed === true,
      'Review the flagged entries before accepting. / 采用前请核对已标出的内容。',
    )
    return flagged
  }
  resolve(id, result, ticket, figuresReviewed = false) {
    const flagged = this.reviewable(id, result, ticket, figuresReviewed)
    const job = structuredClone(this.get(id))
    if (flagged) job.figuresReviewed = true
    job.state = 'closed'
    job.resolution = result
    this.touch(job)
  }
  forget(id) {
    ensure(!live(this.get(id).state), 'Stop the workflow before deleting it.')
    this.delete(id)
    this.work.notify()
  }
  async close() {
    this.closing = true
    const list = [...this.running.values()]
    for (const ctl of list) ctl.abort(new Error('Closing workspace'))
    await Promise.all(list.map((c) => c.done))
  }
}
