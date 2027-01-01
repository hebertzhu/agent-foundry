// Process-scoped secrets never enter settings, job snapshots, subprocesses or the UI state.
import { ensure, field } from './process.mjs'
const temporary = new Map()
export const sameEndpoint = (a, b) =>
  a?.kind === b?.kind && a?.url === b?.url && (a?.protocol || 'chat') === (b?.protocol || 'chat')
export const hasTemporary = (p) => !p.key && temporary.has(p.id) && sameEndpoint(temporary.get(p.id), p)
export function prepareSecret(p, secret = '') {
  const value = field(secret, 8192)
  ensure(p.kind === 'gateway' && !/\s/.test(value), 'Check the session key for whitespace')
  return () => {
    if (!value) temporary.delete(p.id)
    else temporary.set(p.id, { kind: p.kind, url: p.url, protocol: p.protocol, value })
  }
}
export const forgetSecret = (id) => temporary.delete(id)
export function endpoint(raw) {
  const url = new URL(field(raw, 600, true))
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ensure(
    !url.username &&
      !url.password &&
      !url.hash &&
      !url.search &&
      (url.protocol === 'https:' || (url.protocol === 'http:' && local)),
    'Use local HTTP or HTTPS without credentials or a query',
  )
  return { url: url.href.replace(/\/+$/, ''), local }
}
export function configured(p) {
  if (hasTemporary(p)) return true
  if (p.key) return !!process.env[p.key]
  if (p.sessionOnly) return false
  return true
}
export function accessKey(p, override = '') {
  if (override) return field(override, 8192, true)
  if (hasTemporary(p)) return temporary.get(p.id).value
  ensure(configured(p), 'Provide a key for ' + p.name)
  return p.key ? process.env[p.key] : p.magpie ? 'magpie-arcbolt' : ''
}
export function authHeaders(p, key) {
  if (p.protocol === 'messages')
    return { 'anthropic-version': '2023-06-01', ...(key ? { 'x-api-key': key } : {}) }
  return key ? { Authorization: 'Bearer ' + key } : {}
}
export function connectionURL(p, part) {
  const base = p.url.replace(/\/+$/, '')
  if (p.protocol === 'messages' && !base.endsWith('/v1')) return base + '/v1/' + part
  return base + '/' + part
}
export function responseIssue(response) {
  if (response.ok) return null
  const raw = response.headers.get('retry-after')?.trim()
  const ms = raw && /^\d+$/.test(raw) ? Number(raw) * 1000 : raw ? Date.parse(raw) - Date.now() : 0
  const delay = ms > 0 ? Math.min(ms, Number.MAX_SAFE_INTEGER - Date.now()) : 0
  return Object.assign(Error('HTTP ' + response.status), { status: response.status, retryAfter: delay })
}
export async function responseData(response, max = 2000000) {
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    throw responseIssue(response)
  }
  ensure(response.body, 'Could not read a bounded JSON response')
  const reader = response.body.getReader()
  const chunks = []
  let n = 0
  try {
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      n += part.value.length
      ensure(n <= max, 'Response larger than expected')
      chunks.push(part.value)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    await reader.cancel().catch(() => {})
    throw Error('Could not read a bounded JSON response')
  }
}
export function normalizedUsage(data) {
  const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : null)
  const input = count(data?.prompt_tokens ?? data?.input_tokens ?? data?.input)
  const output = count(data?.completion_tokens ?? data?.output_tokens ?? data?.output)
  return {
    input,
    output,
    cached: count(
      data?.prompt_cache_hit_tokens ??
        data?.cached_input_tokens ??
        data?.input_tokens_details?.cached_tokens ??
        data?.prompt_tokens_details?.cached_tokens ??
        data?.cacheRead,
    ),
  }
}
export function estimate(p, usage) {
  if (!usage || [p.priceIn, p.priceOut, usage.input, usage.output].some((v) => !Number.isFinite(v)))
    return null
  return (usage.input * p.priceIn + usage.output * p.priceOut) / 1000000
}
export function readAmount(raw) {
  if (raw == null || raw === '') return null
  const value = Number(raw)
  ensure(Number.isFinite(value) && value >= 0 && value <= 100000, 'Invalid rate or spending limit')
  return value
}
export async function catalogData(p, over = '', signal) {
  const key = accessKey(p, over)
  const timeout = AbortSignal.timeout(12000)
  const response = await fetch(connectionURL(p, 'models'), {
    signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    redirect: 'error',
    headers: { ...authHeaders(p, key), 'User-Agent': 'Arcbolt/5' },
  })
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    throw responseIssue(response)
  }
  const { data } = await responseData(response, 8000000)
  ensure(Array.isArray(data), 'Expected a list of models')
  return Array.from(
    new Set(
      data
        .map((v) => v?.id)
        .filter((s) => typeof s === 'string' && /^[\p{L}\p{N}_][\p{L}\p{N}_.:\/@~+-]{0,179}$/u.test(s)),
    ),
  ).slice(0, 2500)
}
export async function generate(p, prompt, signal, output = 1800, override = '', effort = 'off') {
  const key = accessKey(p, override)
  const max = Math.min(p.output || 8192, output)
  const model = p.model
  const messages = [{ role: 'user', content: prompt }]
  const responses = p.protocol === 'responses'
  const claude = p.protocol === 'messages'
  const part = responses ? 'responses' : claude ? 'messages' : 'chat/completions'
  const data = responses
    ? { model, input: prompt, store: false, max_output_tokens: max }
    : claude
      ? { model, messages, max_tokens: max }
      : {
          model,
          messages,
          stream: false,
          ...(/^gpt-(?:[5-9]|1\d)/i.test(model) ? { max_completion_tokens: max } : { max_tokens: max }),
          ...(new URL(p.url).hostname === 'api.deepseek.com'
            ? ['low', 'high', 'max'].includes(effort)
              ? { thinking: { type: 'enabled' }, reasoning_effort: effort }
              : { thinking: { type: 'disabled' } }
            : {}),
        }
  const response = await fetch(connectionURL(p, part), {
    method: 'POST',
    headers: { ...authHeaders(p, key), 'Content-Type': 'application/json', 'User-Agent': 'Arcbolt/5' },
    signal,
    redirect: 'error',
    body: JSON.stringify(data),
  })
  const v = await responseData(response)
  ensure(v && typeof v === 'object', 'Could not read a bounded JSON response')
  const text = responses
    ? (v.output_text ??
      v.output
        ?.flatMap((x) => (x.type === 'message' ? x.content : []))
        .filter((x) => x?.type === 'output_text')
        .map((x) => x.text)
        .join('\n'))
    : claude
      ? v.content
          ?.filter((b) => b.type === 'text')
          .map((b) => b.text)
          .join('\n')
      : v.choices?.[0]?.message?.content
  const usage = normalizedUsage(v.usage)
  const clipped =
    v.choices?.[0]?.finish_reason === 'length' || v.status === 'incomplete' || v.stop_reason === 'max_tokens'
  const scrub = (s) =>
    typeof s !== 'string' ? '' : key && key.length >= 6 ? s.replaceAll(key, '[hidden]') : s
  const reported = /^[\p{L}\p{N}_][\p{L}\p{N}_.:\/@~+-]{0,179}$/u.test(scrub(v.model)) ? v.model : ''
  return { text: scrub(text), reported, clipped, usage }
}
