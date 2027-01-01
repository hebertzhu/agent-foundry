import { createHash } from 'node:crypto'
import { responseIssue } from './connections.mjs'
import { PrioritySemaphore, delayUnlessAborted } from './permits.mjs'
import { ensure, integer } from './process.mjs'

export function requestOptions(raw = {}) {
  const limit = integer(raw.limit, 1, 4, 1)
  const interval = integer(raw.interval, 0, 600, 0)
  ensure(!interval || limit === 1, 'Use one API slot for spaced requests. / 设置请求间隔时请选择单路。')
  ensure(raw.paused === undefined || typeof raw.paused === 'boolean', 'Invalid API pause setting')
  return { limit, interval, paused: raw.paused === true }
}
const paused = () =>
  Object.assign(
    Error(
      'Built-in API paused. Check Request limits. No request sent. / 内置 API 已暂停。请检查请求上限，本次未发送。',
    ),
    { notSent: true },
  )
const tag = (value) => createHash('sha256').update(value).digest('hex')
const origin = (p) => tag(new URL(p.url).origin)
const connection = (p) => (p.id ? tag(JSON.stringify([p.url, p.id, p.binding || ''])) : null)
const damaged = 'Check request-pauses.json and restart. / 请检查 request-pauses.json，再重启工作台。'
const valid = (row, test) =>
  Array.isArray(row) &&
  row.length === 2 &&
  typeof row[0] === 'string' &&
  /^[0-9a-f]{64}$/.test(row[0]) &&
  test(row[1])
const instant = (time) => Number.isSafeInteger(time) && time >= 0
const held = (status, ms = 0) =>
  Object.assign(
    Error(
      ms > 0
        ? 'HTTP ' +
            status +
            ' · Waiting for the service to resume. No request sent. / 服务要求等待，本次未发送。'
        : 'HTTP ' +
            status +
            ' · Check this connection before continuing. No request sent. / 请先检查并测试连接，本次未发送。',
    ),
    { status, notSent: true, retryAfter: ms },
  )

// Shared by document workflows, coding streams, probes and authorized catalogs.
// Neither prompts nor credentials are retained. The lease lasts through the response body.
export class RequestQueue {
  lastEnd = 0
  waiting = new Set()
  current = new Set()
  suspended = new Map()
  auth = new Map()
  lifetime = new AbortController()
  admission = new AbortController()
  storageError = false
  constructor(options, notify = () => {}, journal) {
    this.options = requestOptions(options)
    this.notify = notify
    this.pool = new PrioritySemaphore(this.options.limit)
    this.journal = journal
    try {
      const data = journal?.read()
      if (data === undefined) return
      ensure(
        data?.version === 1 &&
          instant(data.end) &&
          Array.isArray(data.rates) &&
          data.rates.every((row) => valid(row, instant)) &&
          (data.causes === undefined ||
            (Array.isArray(data.causes) &&
              data.causes.every((row) => valid(row, (n) => Number.isInteger(n) && n >= 400 && n <= 599)))) &&
          Array.isArray(data.auth) &&
          data.auth.every((row) => valid(row, (n) => n === 401 || n === 403)),
        damaged,
      )
      const now = Date.now()
      this.lastEnd = Math.min(now, data.end)
      // Earlier journals only had 429 holds. Keep every expiry in the same
      // list so readers without cause information still observe the pause.
      const causes = new Map(data.causes)
      for (const [key, until] of data.rates)
        if (until > now) this.suspended.set(key, { until, status: causes.get(key) ?? 429 })
      this.auth = new Map(data.auth.map(([key, status]) => [key, { status }]))
    } catch {
      this.storageError = true
    }
  }
  save() {
    if (!this.journal || this.storageError) return
    const now = Date.now()
    for (const [key, hold] of this.suspended) if (hold.until <= now) this.suspended.delete(key)
    const causes = [...this.suspended].flatMap(([key, hold]) =>
      hold.status === 429 ? [] : [[key, hold.status]],
    )
    try {
      this.journal.write({
        version: 1,
        end: this.lastEnd,
        rates: [...this.suspended].map(([key, hold]) => [key, hold.until]),
        ...(causes.length ? { causes } : {}),
        auth: [...this.auth].map(([key, value]) => [key, value.status]),
      })
    } catch {
      // Keep offline work usable. Never release a permit into an unknown cooldown.
      this.storageError = true
    }
  }
  forget(p) {
    if (p && this.auth.delete(connection(p))) this.save()
  }
  close() {
    if (this.lifetime.signal.aborted) return
    this.lifetime.abort()
    if (this.current.size) {
      this.lastEnd = Date.now()
      this.save()
    }
    // Late transport callbacks cannot write after the workspace lock is released.
    this.journal = null
  }
  change(options) {
    this.options = requestOptions({ paused: this.options.paused, ...options })
    if (this.options.paused) {
      this.admission.abort(paused())
      this.admission = new AbortController()
    }
    this.pool.resize(this.options.limit)
    this.notify()
  }
  check(p, permit) {
    this.lifetime.signal.throwIfAborted()
    if (this.storageError) throw Object.assign(Error(damaged), { notSent: true })
    if (this.options.paused) throw paused()
    const hold = this.suspended.get(origin(p))
    const ms = hold && hold.until - Date.now()
    if (ms > 0) throw held(hold.status, ms)
    const refusal = this.auth.get(connection(p))
    if (refusal && refusal !== permit) throw held(refusal.status)
  }
  until(p) {
    return this.suspended.get(origin(p))?.until || 0
  }
  restriction(p) {
    if (p.kind !== 'gateway') return
    const hold = this.suspended.get(origin(p))
    if (hold?.until > Date.now()) return { ...hold }
    const refusal = this.auth.get(connection(p))
    if (refusal) return { status: refusal.status }
  }
  get state() {
    return {
      ...this.options,
      storageError: this.storageError,
      active: this.current.size,
      pending: this.waiting.size,
      activeIds: [...new Set([...this.current].map((x) => x.scope).filter(Boolean))],
      waitingIds: [...new Set([...this.waiting].map((x) => x.scope).filter(Boolean))],
      next: Math.max(0, this.lastEnd + this.options.interval * 1000),
    }
  }
  async enter(p, signal = new AbortController().signal, { probe = false, scope = '' } = {}) {
    signal = AbortSignal.any([signal, this.lifetime.signal])
    signal.throwIfAborted()
    const key = connection(p)
    // Only an explicit test started after a refusal can release that exact pause.
    const permit = probe && this.auth.get(key)
    this.check(p, permit)
    // A manual pause cancels unsent work but never truncates a stream that
    // the provider has already started. Shutdown still cancels both.
    const admission = AbortSignal.any([signal, this.admission.signal])
    const row = { scope }
    this.waiting.add(row)
    this.notify()
    let free
    try {
      for (;;) {
        free ??= await this.pool.acquire(0, admission)
        admission.throwIfAborted()
        this.check(p, permit)
        // Resize may have happened between granting and observing a permit.
        // Yield the extra slots before accepting any new work.
        if (this.current.size >= this.options.limit) {
          free()
          free = undefined
          continue
        }
        const remain = this.lastEnd + this.options.interval * 1000 - Date.now()
        if (!this.options.interval || remain <= 0) break
        await delayUnlessAborted(Math.min(500, remain), admission)
      }
      this.waiting.delete(row)
      this.current.add(row)
      this.notify()
    } catch (error) {
      this.waiting.delete(row)
      free?.()
      this.notify()
      throw error
    }
    let sent = false
    const observe = (error) => {
      if (error?.notSent) return
      const status = error?.status
      if (status === 429 || (status >= 400 && status <= 599 && error.retryAfter > 0)) {
        const until = Math.min(
          Number.MAX_SAFE_INTEGER,
          Date.now() + Math.max(1000, error.retryAfter || 60000),
        )
        if (until > this.until(p)) this.suspended.set(origin(p), { until, status })
      }
      if (key && [401, 403].includes(status)) this.auth.set(key, { status })
      else if (permit && !error && this.auth.get(key) === permit) this.auth.delete(key)
    }
    return {
      signal,
      sent: () => {
        admission.throwIfAborted()
        this.check(p, permit)
        sent = true
      },
      release: (error) => {
        if (!this.current.delete(row)) return
        if (sent) {
          this.lastEnd = Date.now()
          observe(error)
          this.save()
        }
        free()
        this.notify()
      },
    }
  }
  async call(p, signal, fn, options = {}) {
    const lease = await this.enter(p, signal, options)
    try {
      signal?.throwIfAborted()
      options.confirm?.()
      lease.sent()
      const result = await fn(lease.signal)
      lease.release()
      return result
    } catch (error) {
      lease.release(error)
      throw error
    }
  }
}

// Pi uses the fetch implementation for all three streaming protocols. Observe
// the reader rather than the response headers so a slow stream holds its slot.
export async function streamRequest(queue, p, scope, signal, url, init, started, observe) {
  const input = init?.signal ? AbortSignal.any([signal, init.signal]) : signal
  const lease = await queue.enter(p, input, { scope })
  const combined = lease.signal
  try {
    combined.throwIfAborted()
    lease.sent()
    started()
    const res = await fetch(url, { ...init, signal: combined, redirect: 'error' })
    const problem = responseIssue(res)
    if (problem) {
      observe(problem)
      await res.body?.cancel().catch(() => {})
      lease.release(problem)
      return new Response(JSON.stringify({ error: { message: problem.message } }), {
        status: res.status,
        headers: { 'content-type': 'application/json' },
      })
    }
    if (!res.body) {
      lease.release()
      return res
    }
    const reader = res.body.getReader()
    const release = () => {
      combined.removeEventListener('abort', stop)
      lease.release()
    }
    const stop = () => {
      reader
        .cancel()
        .catch(() => {})
        .finally(release)
    }
    combined.addEventListener('abort', stop, { once: true })
    if (combined.aborted) stop()
    return new Response(
      new ReadableStream({
        async pull(controller) {
          try {
            const chunk = await reader.read()
            if (chunk.done) {
              controller.close()
              release()
            } else controller.enqueue(chunk.value)
          } catch (error) {
            controller.error(error)
            release()
          }
        },
        async cancel(reason) {
          try {
            await reader.cancel(reason)
          } finally {
            release()
          }
        },
      }),
      { status: res.status, statusText: res.statusText, headers: res.headers },
    )
  } catch (error) {
    lease.release(error)
    throw error
  }
}
