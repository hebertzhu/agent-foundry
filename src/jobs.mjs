import { join } from 'node:path'
import { mkdtemp, rmdir } from 'node:fs/promises'
import { Shelf } from './library.mjs'
import { mapSettledWithConcurrency } from './concurrency.mjs'
import { clean, ensure, field, integer } from './process.mjs'
import { runCli } from './agents.mjs'
import { estimate, generate, normalizedUsage } from './connections.mjs'
import {
  createPlan,
  publicPlan,
  promptFor,
  checkedResult,
  profileFor,
  destination,
  displayOf,
} from './plan.mjs'

const live = (s) => ['running', 'queued', 'stopping'].includes(s)
const serious = (reason) =>
  /HTTP (?:40[0134]|422)|Missing command|Missing environment|This connection is not ready|The route changed/.test(
    reason,
  )
const shortProblem = (e) => clean(e?.message || 'Request failed', 260)
const interrupted = (job) => {
  if (live(job.state)) {
    job.state = 'interrupted'
    for (const n of job.nodes)
      if (n.state === 'running') {
        n.state = 'interrupted'
        const a = n.attempts.at(-1)
        if (a?.state === 'running') a.state = 'interrupted'
      }
    job.error = 'Interrupted. Check completed work before resuming. / 上次中断，确认后可继续。'
  }
  return job
}

async function ask(p, prompt, signal, job, home, attempt) {
  if (p.kind === 'gateway') return generate(p, prompt, signal, job.output)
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
  queue = []
  current = null
  closing = false
  constructor(w) {
    super(w.home, 'workflows')
    this.work = w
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
    job.updated = Date.now()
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
          const key = JSON.stringify([a.profile, a.label])
          const row = rows.get(key) || {
            id: a.profile,
            label: a.label,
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
            Object.assign(row, { last: a.started, state: a.state, ms: a.ms, job: job.id })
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
  schedule(job) {
    ensure(!this.closing, 'Workspace is closing')
    job.state = 'queued'
    job.error = ''
    this.touch(job)
    this.queue.push(job)
    this.pump()
    return publicPlan(job, true)
  }
  launch(data) {
    const job = createPlan(this.work, data)
    return this.schedule(job)
  }
  pump() {
    if (this.current || !this.queue.length || this.closing) return
    const job = this.queue.shift()
    const ctl = new AbortController()
    this.current = { job, ctl }
    this.current.done = this.execute(job, ctl.signal)
      .catch((e) => {
        job.state = ctl.signal.aborted ? (this.closing ? 'interrupted' : 'stopped') : 'failed'
        job.error = ctl.signal.aborted ? '' : shortProblem(e)
        this.touch(job)
      })
      .finally(() => {
        this.current = null
        this.pump()
      })
  }
  async execute(job, signal) {
    job.state = 'running'
    this.touch(job)
    while (true) {
      signal.throwIfAborted()
      const ready = job.nodes.filter(
        (n) =>
          n.state !== 'done' &&
          n.deps.every((id) => job.nodes.some((x) => x.id === id && x.state === 'done')),
      )
      if (!ready.length) {
        ensure(
          job.nodes.every((n) => n.state === 'done'),
          'Incomplete dependency plan',
        )
        job.state = 'review'
        this.touch(job)
        return
      }
      if (job.gate && !job.approved && ready.some((n) => n.role === 'combine')) {
        job.state = 'waiting'
        this.touch(job)
        return
      }
      const results = await mapSettledWithConcurrency(ready, this.work.config.parallel, (n) =>
        this.runNode(job, n, signal),
      )
      signal.throwIfAborted()
      const failure = results.find((r) => r.status === 'rejected')
      if (failure) throw failure.reason
    }
  }
  async runNode(job, node, signal) {
    let problem = ''
    for (let index = 0; index < job.attempts; index++) {
      signal.throwIfAborted()
      const who = (index && job.fallback) || node.profile
      let attempt
      try {
        const p = profileFor(this.work, who)
        ensure(
          destination(p) === job.profiles[who]?.target &&
            (p.priceIn ?? null) === job.profiles[who].priceIn &&
            (p.priceOut ?? null) === job.profiles[who].priceOut,
          'The route changed. Start a new workflow with the reviewed target.',
        )
        const prompt = promptFor(job, node, problem)
        const tries = job.nodes.flatMap((n) => n.attempts)
        ensure(tries.length < job.cap, 'Request limit reached. / 已达到请求次数上限。')
        const hold = estimate(p, {
          input: Buffer.byteLength(prompt) + 256,
          output: Math.min(p.output || 8192, job.output),
        })
        if (job.budget != null) {
          const used = tries.reduce((sum, a) => sum + (a.cost ?? a.hold ?? Infinity), 0)
          ensure(hold !== null && used + hold <= job.budget, 'Estimated budget reached. / 预计会超出预算。')
        }
        node.state = 'running'
        attempt = {
          profile: who,
          label: displayOf(p),
          state: 'running',
          started: Date.now(),
          hold,
          reason: problem,
        }
        node.attempts.push(attempt)
        this.touch(job)
        const deadline = AbortSignal.any([signal, AbortSignal.timeout(job.timeout * 1000)])
        const result = await ask(p, prompt, deadline, job, this.work.home, attempt)
        Object.assign(attempt, result.usage || {}, { cost: estimate(p, result.usage) })
        deadline.throwIfAborted()
        ensure(!result.clipped, 'The model reached its output limit.')
        node.result = checkedResult(result.text, job)
        node.state = attempt.state = 'done'
        attempt.ms = Date.now() - attempt.started
        this.touch(job)
        return
      } catch (e) {
        problem = signal.aborted ? 'Stopped by user' : shortProblem(e)
        node.state = signal.aborted ? 'stopped' : 'failed'
        if (attempt)
          Object.assign(attempt, { state: node.state, error: problem, ms: Date.now() - attempt.started })
        this.touch(job)
        if (
          signal.aborted ||
          index + 1 >= job.attempts ||
          (!attempt && /limit reached|budget reached|route changed/i.test(problem)) ||
          (serious(problem) && !job.fallback)
        )
          throw e
        // Never include a previous provider's raw error or credentials in a handoff.
        problem =
          /^(Unknown (?:citation|sheet|column)|Each section needs|Return only valid JSON|Expected one to eight sections|Copy assigned names|Expected an items array|Return a views array|Unsupported spreadsheet|Invalid calculation)/.test(
            problem,
          )
            ? problem
            : 'Prior attempt did not complete. Produce a fresh response.'
      }
    }
  }
  resume(data) {
    const job = this.get(data.id)
    ensure(['waiting', 'failed', 'stopped', 'interrupted'].includes(job.state), 'Workflow is not paused')
    const needs = job.nodes.filter((n) => n.state !== 'done')
    if (data.primary) {
      const p = profileFor(this.work, data.primary)
      ensure(
        job.budget == null || (p.priceIn != null && p.priceOut != null),
        'Set token rates before a budgeted retry',
      )
      job.profiles[p.id] = {
        id: p.id,
        label: displayOf(p),
        target: destination(p),
        priceIn: p.priceIn ?? null,
        priceOut: p.priceOut ?? null,
      }
      for (const n of needs) n.profile = p.id
      job.fallback = ''
    }
    for (const n of needs) {
      const p = profileFor(this.work, n.profile)
      ensure(destination(p) === job.profiles[p.id]?.target, 'Profile changed. Select the target again.')
    }
    const extra = integer(data.extra, 0, 12, 0)
    ensure(job.cap + extra <= 48, 'Start a new task after 48 calls.')
    job.cap += extra
    if (data.feedback != null) job.feedback = field(data.feedback, 1500)
    if (job.state === 'waiting') job.approved = true
    for (const n of needs) n.state = 'pending'
    return this.schedule(job)
  }
  stop(id) {
    const job = this.get(id)
    if (this.current?.job === job && live(job.state)) {
      job.state = 'stopping'
      this.current.ctl.abort(new Error('Stopped'))
    } else {
      ensure(['waiting', 'queued'].includes(job.state), 'This workflow is no longer active')
      this.queue = this.queue.filter((j) => j !== job)
      job.state = 'stopped'
    }
    this.touch(job)
  }
  resolve(id, result) {
    const job = this.get(id)
    ensure(job.state === 'review' && ['accepted', 'dismissed'].includes(result), 'Review has ended')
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
    for (const j of this.queue) {
      j.state = 'interrupted'
      this.touch(j)
    }
    this.queue = []
    const running = this.current
    running?.ctl.abort(new Error('Closing workspace'))
    await running?.done
  }
}
