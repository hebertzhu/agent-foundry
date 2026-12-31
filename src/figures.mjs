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
  const normalized = text.normalize('NFKC').replace(/−/g, '-')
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
  return { text, formulas: calculations.map((c) => c.formula), unmatched, hints }
}
