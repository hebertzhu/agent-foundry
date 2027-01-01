import { clean } from './process.mjs'
import { connectionURL } from './connections.mjs'

// Keep actual configuration references out of detail responses and attempt history.
export function receipt(p) {
  const path =
    p.protocol === 'responses' ? 'responses' : p.protocol === 'messages' ? 'messages' : 'chat/completions'
  return {
    kind: p.kind,
    protocol: p.protocol || '',
    model: clean(p.model, 180),
    url: p.kind === 'gateway' ? clean(connectionURL(p, path), 700) : '',
    binding: p.binding || '',
    priceIn: p.priceIn ?? null,
    priceOut: p.priceOut ?? null,
  }
}
export function service(p) {
  return p.kind === 'gateway'
    ? JSON.stringify([p.url, p.protocol, p.model])
    : JSON.stringify([p.kind, p.model || ''])
}

export function classify(e, phase = 'request') {
  const http = e?.status || Number(/\bHTTP (\d{3})/.exec(e?.message)?.[1])
  if (e?.name === 'TimeoutError' || /timed out|timeout/i.test(e?.message)) return 'timeout'
  if (e?.name === 'AbortError') return 'stopped'
  if (http === 401 || http === 403) return 'auth'
  if (http === 429) return 'limit'
  if (http === 408 || http === 504) return 'timeout'
  if (http === 503 || http === 529) return 'capacity'
  if (http >= 500) return 'service'
  if (http) return 'request'
  if (phase === 'check' || /bounded JSON response|no text|output limit/i.test(e?.message)) return 'output'
  if (/budget reached/i.test(e?.message)) return 'budget'
  if (/Request limit reached/i.test(e?.message)) return 'cap'
  if (
    /route changed|connection is not ready|supported connection|missing command|environment variable/i.test(
      e?.message,
    )
  )
    return 'route'
  if (phase === 'prepare') return 'setup'
  if (/fetch failed|connect|socket|econn|enotfound|network/i.test(e?.message)) return 'network'
  return 'failed'
}

export function retryDecision(attempt, p, next, index) {
  if (['auth', 'limit'].includes(attempt.issue)) return null
  const other = service(p) !== service(next)
  // A prior explicit fallback may take over. A duplicate alias is still the same destination.
  if (other) return 0
  if (!['timeout', 'service', 'capacity', 'network', 'output'].includes(attempt.issue)) return null
  if (attempt.issue === 'output') return 0
  const ms = Math.max(attempt.retryAfter || 0, 1000 * 2 ** index)
  return ms <= 30000 ? ms : null
}

export function summary(attempts) {
  const measured = attempts.filter((a) => Number.isFinite(a.cost))
  const unpriced = attempts.filter((a) => !Number.isFinite(a.cost))
  const known = measured.reduce((n, a) => n + a.cost, 0)
  const reserved = unpriced.every((a) => Number.isFinite(a.hold))
    ? unpriced.reduce((n, a) => n + a.hold, 0)
    : null
  return { known, reserved, unknown: unpriced.length }
}
