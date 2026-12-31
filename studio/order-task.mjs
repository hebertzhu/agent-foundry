// Server only. Generate the same public order inputs as the browser exercise.
// The output of the local calculator never enters the direct request.
import protocol from '../records/order-brief-protocol.json' with { type: 'json' }
import sample from '../records/order-brief-holdout.json' with { type: 'json' }
import { costs, comparisonTitle } from './compare.mjs'
import { priceTitle, coverage, impactLines, matchMethod, ledger, ledgerSource } from './order-summary.mjs'
import { requireThat } from './common.mjs'

export const orderCount = sample.cases.length
export function orderCase(number) {
  requireThat(
    Number.isInteger(number) && number >= 1 && number <= orderCount,
    'Choose a public order. / 请选择公开订单。',
  )
  const row = sample.cases[number - 1]
  const [a, b, quantity, reserve, round, old, now] = row
  const matched = Math.min(a, b)
  const table = { kind: 'table', headers: ['Store'] }
  const diff = {
    before: table,
    after: table,
    counts: { matched, same: matched, removed: a - matched, added: b - matched, changed: 0, uncertain: 0 },
    rule: { keys: [[0, 0]], values: [] },
  }
  const c = costs(diff, { old, now, quantity, reserve, round, currency: 'USD' })
  const text = protocol.input.replace(/\{(\w+)\}/g, (_, id) =>
    id === 'mode' ? protocol.modes[round] : row[protocol.fields.indexOf(id)],
  )
  const summary = [
    comparisonTitle(diff),
    coverage(diff),
    ...impactLines(c),
    ledgerSource(c),
    matchMethod(diff),
  ].join('\n')
  return {
    number,
    row,
    goal: protocol.goal,
    criteria: sample.criteria,
    sources: [
      { key: 'S1', where: 'Ordering rules', text },
      {
        key: 'S2',
        where: 'Computed here · selected fields and rules',
        text: summary,
        impact: { value: c.delta, label: priceTitle(c) },
      },
    ],
    expected: ledger(c)
      .slice(0, 7)
      .map(([, , v]) => v),
  }
}
