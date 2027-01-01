import { createHash } from 'node:crypto'
import { responseIssue } from './connections.mjs'
import { PrioritySemaphore, delayUnlessAborted } from './permits.mjs'
import { ensure, integer } from './process.mjs'

export function requestOptions(raw = {}) {
  const limit = integer(raw.limit, 1, 4, 1)
  const interval = integer(raw.interval, 0, 600, 0)
  ensure(!interval || limit === 1, 'Use one API slot for spaced requests. / 设置请求间隔时请选择单路。')
  return { limit, interval }
}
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
      status === 429
        ? 'HTTP 429 · Waiting for the service limit to reset. No request sent. / 限流等待中，本次未发送。'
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
          Array.isArray(data.auth) &&
          data.auth.every((row) => valid(row, (n) => n === 401 || n === 403)),
        damaged,
      )
      const now = Date.now()
      this.lastEnd = Math.min(now, data.end)
      this.suspended = new Map(data.rates.filter(([, until]) => until > now))
      this.auth = new Map(data.auth.map(([key, status]) => [key, { status }]))
    } catch {
      this.storageError = true
    }
  }
  save() {
    if (!this.journal || this.storageError) return
    const now = Date.now()
    for (const [key, until] of this.suspended) if (until <= now) this.suspended.delete(key)
    try {
      this.journal.write({
        version: 1,
        end: this.lastEnd,
        rates: [...this.suspended],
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
    this.options = requestOptions(options)
    this.pool.resize(this.options.limit)
    this.notify()
  }
  check(p, permit) {
    this.lifetime.signal.throwIfAborted()
    if (this.storageError) throw Object.assign(Error(damaged), { notSent: true })
    const ms = this.until(p) - Date.now()
    if (ms > 0) throw held(429, ms)
    const refusal = this.auth.get(connection(p))
    if (refusal && refusal !== permit) throw held(refusal.status)
  }
  until(p) {
    return this.suspended.get(origin(p)) || 0
  }
  restriction(p) {
    if (p.kind !== 'gateway') return
    const until = this.until(p)
    if (until > Date.now()) return { status: 429, until }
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
    const row = { scope }
    this.waiting.add(row)
    this.notify()
    let free
    try {
      free = await this.pool.acquire(0, signal)
      signal?.throwIfAborted()
      this.check(p, permit)
      while (this.options.interval) {
        const remain = this.lastEnd + this.options.interval * 1000 - Date.now()
        if (remain <= 0) break
        await delayUnlessAborted(Math.min(500, remain), signal)
        signal.throwIfAborted()
      }
      this.check(p, permit)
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
      if (error?.status === 429) {
        const until = Math.min(
          Number.MAX_SAFE_INTEGER,
          Date.now() + Math.max(1000, error.retryAfter || 60000),
        )
        this.suspended.set(origin(p), Math.max(until, this.until(p)))
      } else if (key && [401, 403].includes(error?.status)) this.auth.set(key, { status: error.status })
      else if (permit && !error && this.auth.get(key) === permit) this.auth.delete(key)
    }
    return {
      signal,
      sent: () => {
        signal.throwIfAborted()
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
