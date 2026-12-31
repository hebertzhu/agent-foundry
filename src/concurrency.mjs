// Copyright (c) 2026 Lovecast Inc. · MIT · licenses/Orca.txt
// https://github.com/stablyai/orca/blob/v1.4.328/src/shared/concurrency/map-with-concurrency.ts
// Selected functions converted from TypeScript to ESM with esbuild.
export function mapWithConcurrency(items, limit, fn) {
  const workerCount = concurrencyWorkerCount(limit, items.length)
  if (items.length <= workerCount) {
    return Promise.all(items.map((item, index) => startWorker(fn, item, index)))
  }
  const results = []
  let nextIndex = 0
  return Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex
        nextIndex += 1
        results[index] = await fn(items[index], index)
      }
    }),
  ).then(() => results)
}
export function mapSettledWithConcurrency(items, limit, fn) {
  return mapWithConcurrency(items, limit, async (item, index) => {
    try {
      return { status: 'fulfilled', value: await fn(item, index) }
    } catch (reason) {
      return { status: 'rejected', reason }
    }
  })
}
function startWorker(fn, item, index) {
  try {
    return fn(item, index)
  } catch (error) {
    return Promise.reject(error)
  }
}
function concurrencyWorkerCount(limit, itemCount) {
  const normalizedLimit =
    limit === Number.POSITIVE_INFINITY ? itemCount : Number.isFinite(limit) ? Math.floor(limit) : 1
  return Math.max(1, Math.min(normalizedLimit, itemCount))
}
