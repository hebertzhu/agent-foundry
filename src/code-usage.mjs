import { estimate } from './connections.mjs'
const count = (x) => (Number.isSafeInteger(x) && x >= 0 ? x : null)

export function validMeters(rows) {
  return (
    rows == null ||
    (Array.isArray(rows) &&
      rows.every(
        (m) =>
          m &&
          typeof m.agent === 'string' &&
          typeof m.model === 'string' &&
          typeof m.kind === 'string' &&
          count(m.round) != null &&
          count(m.input) != null &&
          count(m.output) != null &&
          count(m.cached) != null &&
          count(m.missing) != null &&
          count(m.reports) != null &&
          (m.kind !== 'gateway' || count(m.sent) != null) &&
          [m.cost, m.priceIn, m.priceOut].every(
            (amount) => amount == null || (Number.isFinite(amount) && amount >= 0),
          ),
      ))
  )
}
export function newMeter(p, round) {
  return {
    round,
    kind: p.kind,
    model: p.model || '',
    agent: p.name,
    ...(p.kind === 'gateway'
      ? { protocol: p.protocol || 'chat', sent: 0, priceIn: p.priceIn ?? null, priceOut: p.priceOut ?? null }
      : {}),
    reports: 0,
    missing: 0,
    cost: null,
    input: 0,
    output: 0,
    cached: 0,
  }
}

export function recordUsage(run, meter, raw) {
  const data = raw || {}
  const input = count(data.input_tokens ?? data.inputTokens ?? data.input)
  const output = count(data.output_tokens ?? data.outputTokens ?? data.output)
  const cache = count(data.cacheRead ?? data.cache_read_input_tokens) || 0
  const add = count(data.cacheWrite ?? data.cache_creation_input_tokens) || 0
  const cached = count(data.cached_input_tokens ?? data.input_tokens_details?.cached_tokens) ?? cache
  // Pi reports cache reads and writes separately. Codex includes cache hits
  // in its input total. A synthetic all-zero event is not a price receipt.
  if (input == null || output == null || input + output + cache + add === 0) {
    if (meter.kind !== 'gateway' || meter.sent > meter.reports + meter.missing) meter.missing++
    return
  }
  meter.reports++
  const delta = { input: input + cache + add, output, cached }
  for (const k of Object.keys(delta)) {
    meter[k] += delta[k]
    run.usage[k] += delta[k]
  }
  const part = estimate(meter, delta)
  if (part != null) meter.cost = (meter.cost || 0) + part
}
export function meterSummary(run) {
  if (run.sample || run.replay) return null
  const meters = run.meters || []
  const first = meters.at(0)?.round ?? Infinity
  const legacy =
    !!(!meters.length && (run.usage?.input || run.usage?.output)) ||
    run.history.some((h) => h.round < first && h.agent !== 'Check')
  if (!meters.length && !legacy) return null
  const entries = meters.filter((m) => m.kind === 'gateway')
  const total = (rows, key) => rows.reduce((n, m) => n + (m[key] ?? 0), 0)
  const known = entries.filter((m) => m.cost != null)
  return {
    sent: total(entries, 'sent'),
    reports: total(meters, 'reports'),
    cli: meters.length - entries.length,
    legacy,
    missing: entries.reduce((sum, m) => sum + Math.max(m.sent - m.reports, m.missing), 0),
    cost: known.length ? total(known, 'cost') : null,
    partial:
      legacy ||
      meters.some((m) => m.kind !== 'gateway' || m.missing || m.sent !== m.reports || m.cost == null),
  }
}
