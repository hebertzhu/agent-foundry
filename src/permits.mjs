// Copyright (c) 2026 Lovecast Inc. · MIT · licenses/Orca.txt
// https://github.com/stablyai/orca/tree/v1.4.329/src/shared/concurrency
// abort-aware-delay.ts + priority-semaphore.ts, converted to ESM with esbuild.
// Arcbolt adds live resizing without cancelling work already in flight.
export function delayUnlessAborted(ms, signal) {
  if (signal.aborted) {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}
export class PrioritySemaphore {
  available
  buckets = /* @__PURE__ */ new Map()
  dynamic = /* @__PURE__ */ new Set()
  sequence = 0
  queued = 0
  limit
  constructor(concurrency) {
    this.limit = concurrency
    this.available = concurrency
  }
  get pendingCount() {
    return this.queued
  }
  acquire(priority, signal) {
    if (signal?.aborted) {
      return Promise.reject(signal.reason)
    }
    if (this.available > 0) {
      this.available--
      return Promise.resolve(this.permit())
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        priority,
        sequence: this.sequence++,
        resolve,
        signal,
        onAbort: void 0,
        previous: void 0,
        next: void 0,
      }
      if (typeof priority === 'number') {
        let bucket = this.buckets.get(priority)
        if (!bucket) {
          bucket = { first: void 0, last: void 0 }
          this.buckets.set(priority, bucket)
        }
        waiter.previous = bucket.last
        if (bucket.last) {
          bucket.last.next = waiter
        } else {
          bucket.first = waiter
        }
        bucket.last = waiter
      } else {
        this.dynamic.add(waiter)
      }
      this.queued++
      if (signal) {
        waiter.onAbort = () => {
          this.remove(waiter)
          reject(signal.reason)
        }
        signal.addEventListener('abort', waiter.onAbort, { once: true })
      }
    })
  }
  permit() {
    let released = false
    return () => {
      if (!released) {
        released = true
        this.release()
      }
    }
  }
  remove(waiter) {
    if (typeof waiter.priority === 'number') {
      const bucket = this.buckets.get(waiter.priority)
      if (bucket) {
        if (waiter.previous) {
          waiter.previous.next = waiter.next
        } else {
          bucket.first = waiter.next
        }
        if (waiter.next) {
          waiter.next.previous = waiter.previous
        } else {
          bucket.last = waiter.previous
        }
        if (!bucket.first) {
          this.buckets.delete(waiter.priority)
        }
      }
    } else {
      this.dynamic.delete(waiter)
    }
    waiter.previous = waiter.next = void 0
    if (waiter.signal && waiter.onAbort) {
      waiter.signal.removeEventListener('abort', waiter.onAbort)
    }
    this.queued--
  }
  resize(limit) {
    const change = limit - this.limit
    this.limit = limit
    if (change < 0) this.available += change
    for (let i = 0; i < change; i++) this.release()
  }
  release() {
    // Drain issued permits before granting another after a reduction.
    if (this.available < 0) {
      this.available++
      return
    }
    let best
    let bestRank = Infinity
    const consider = (waiter, rank) => {
      if (!best || rank < bestRank || (rank === bestRank && waiter.sequence < best.sequence)) {
        best = waiter
        bestRank = rank
      }
    }
    for (const [priority, bucket] of this.buckets) {
      if (bucket.first) {
        consider(bucket.first, priority)
      }
    }
    for (const waiter of this.dynamic) {
      if (typeof waiter.priority === 'function') {
        consider(waiter, waiter.priority())
      }
    }
    if (!best) {
      this.available++
      return
    }
    this.remove(best)
    best.resolve(this.permit())
  }
}
