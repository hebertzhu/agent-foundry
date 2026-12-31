// Model requests are symbolic. Only cited numeric aggregates from the same analysis
// are operands. Expressions are never evaluated as code.
import { Decimal } from './runtime.mjs'
import { ensure } from './process.mjs'

const Exact = Decimal.clone({ precision: 32, rounding: Decimal.ROUND_HALF_UP })
export const mathRequest =
  'For spreadsheet aggregates use the display string to quote a value in prose. rowsRead includes omitted rows. counts.used is the valid denominator. If a numerical difference, share or percentage change is needed, use {{diff(S2,S3)}}, {{share(S2,S1)}} or {{growth(S2,S3)}} in the paragraph. The app will insert the value. These mean left minus right, left divided by right as a percentage, and percentage change from right to left. Use two different cited IDs from the same analysis with numeric value fields. Do not add a percent sign after a placeholder.'
const numeric = (n) => Number.isFinite(n) && Math.abs(n) < 1e110
function readMetric(e) {
  if (!e.view) return
  try {
    const obj = JSON.parse(e.text)
    if (numeric(obj.value)) return { view: e.view, n: new Exact(obj.value), key: e.key }
  } catch {}
}
function operation(name, a, b) {
  if (!a || !b || a.view !== b.view || a.key === b.key || (name !== 'diff' && b.n.isZero())) return null
  const x = a.n,
    y = b.n
  const value = name === 'diff' ? x.sub(y) : name === 'share' ? x.mul(100).div(y) : x.sub(y).mul(100).div(y)
  const pct = name !== 'diff'
  const result =
    (pct ? value.toDecimalPlaces(2) : value.toSignificantDigits(15)).toString() + (pct ? '%' : '')
  const lhs = a.key + ' (' + x.toString() + ')',
    rhs = b.key + ' (' + y.toString() + ')'
  const formula =
    name === 'diff'
      ? lhs + ' − ' + rhs
      : name === 'share'
        ? lhs + ' ÷ ' + rhs + ' × 100%'
        : '(' + lhs + ' − ' + rhs + ') ÷ ' + rhs + ' × 100%'
  return { result, formula: formula + ' = ' + result }
}
function numbers(text) {
  const normalized = text
    .normalize('NFKC')
    .replace(/−/g, '-')
    .replace(
      /(^|[^A-Za-z0-9-])(-?)\s*((?:(?:USD|EUR|HKD|AUD|CNY|INR|GBP|JPY|CAD|RMB|US|HK|CN)\s*)?[$¥€£₹]|(?:USD|EUR|HKD|AUD|CNY|INR|GBP|JPY|CAD|RMB))\s*(?=-?\d)/gi,
      '$1 $2',
    )
  const re = /(?:^|[^\dA-Za-z])(-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][+-]?\d{1,3})?)(?:\s*(%))?/g
  const out = []
  for (const match of normalized.matchAll(re)) {
    const raw = match[1].replaceAll(',', '')
    if (raw.length > 120 || !Number.isFinite(Number(raw))) continue
    const value = new Exact(raw)
    out.push({ text: raw + (match[2] || ''), v: match[2] ? value.div(100) : value })
  }
  return out
}
// A value can occur in the source and still have the wrong role, for example
// confusing the new budget with the increase. Flag direct, absolute changes only.
// This is a review cue, not a general natural-language fact checker.
function checkImpact(text, evidence) {
  const change = evidence.find((e) => e.impact)?.impact
  if (!change) return null
  const raw = text.normalize('NFKC')
  const phrase =
    /(?:预算(?:总额|金额)?\s*(?:将|共|共计|预计|合计|净|较原来|较以前)?\s*(增加|上涨|提高|上升|减少|下降|下调|降低)(?!至|到)|\bbudget\s+(?:(?:has|will|is)\s+)?(increase[ds]?|decrease[ds]?|up|down|rose|fell|drop(?:ped)?|rises?)\b\s*(?:by\b|of\b|was\b|is\b)?)\s*[:为]?\s*(?:(?:USD|CNY|EUR|RMB|GBP|HKD|AUD|CAD|INR|JPY|US|CN|HK)?\s*[$¥€£₹]?\s*)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/gi
  for (const m of raw.matchAll(phrase)) {
    const rest = raw.slice(m.index + m[0].length)
    if (
      /^\s*(?:%|[\d.,]\d|万|千|亿|倍|个百分点|per\s?cent|million|billion|thousand|points?\b|[kmb]\b)/i.test(
        rest,
      )
    )
      continue
    const direction = /减少|下降|下调|降低|decrease|down|fell|drop/i.test(m[1] || m[2]) ? -1 : 1
    const value = m[3].replaceAll(',', '') + (m[4] || '')
    if (value.length > 36 || !new Exact(value).times(direction).eq(new Exact(change.value)))
      return { claim: m[0].slice(0, 130), expected: change.label }
  }
  return null
}
export function checkFigures(body, evidence) {
  const metrics = evidence.map(readMetric).filter(Boolean)
  const calculations = []
  const text = body.replace(
    /\{\{\s*(diff|share|growth)\s*\(\s*(S\d+)\s*,\s*(S\d+)\s*\)\s*\}\}/gi,
    (_, op, x, y) => {
      const pair = operation(
        op.toLowerCase(),
        metrics.find((m) => m.key === x.toUpperCase()),
        metrics.find((m) => m.key === y.toUpperCase()),
      )
      ensure(
        pair && calculations.length < 12,
        'Invalid calculation. Use cited values from one table, avoid a zero divisor or omit the calculation.',
      )
      calculations.push(pair)
      return pair.result
    },
  )
  if (metrics.length)
    ensure(
      !text.includes('{{') && !text.includes('}}'),
      'Invalid calculation format. Use the specified placeholders.',
    )
  ensure(text.length <= 1800, 'Shorten the paragraph after calculation.')
  const known = new Set(
    numbers(evidence.map((e) => e.text).join(' ') + ' ' + calculations.map((c) => c.result).join(' ')).map(
      (item) => item.v.toString(),
    ),
  )
  for (const e of evidence) if (e.impact) known.add(new Exact(e.impact.value).toString())
  const unmatched = [
    ...new Set(
      numbers(text)
        .filter((x) => !known.has(x.v.toString()))
        .map((x) => x.text),
    ),
  ].slice(0, 20)
  // A matching expression is only a review hint. It is not proof of the claim.
  const hints = []
  if (unmatched.length && metrics.length > 1 && metrics.length <= 25) {
    const wanted = new Set(unmatched)
    for (const a of metrics)
      for (const b of metrics) {
        if (a.key === b.key || a.view !== b.view || hints.length >= 4) continue
        for (const op of ['diff', 'share', 'growth']) {
          const pair = operation(op, a, b)
          if (pair && wanted.delete(pair.result)) hints.push(pair.formula)
        }
      }
  }
  return {
    text,
    formulas: calculations.map((c) => c.formula),
    unmatched,
    hints,
    impact: checkImpact(text, evidence),
  }
}
