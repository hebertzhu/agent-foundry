// Recount released observations with Node.js only. No models or network access.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = (name) => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8'))
const paths = ['direct', 'arcbolt']
const byId = (rows) => {
  const index = new Map(rows.map((r) => [r.id, r]))
  assert.equal(index.size, rows.length, 'Duplicate observation')
  return index
}
const hits = (a) => Number(a.score === 'hit')
const calls = (rows) => rows.reduce((sum, r) => sum + r.attempts.length, 0)
const count = (rows, f) => rows.filter(f).length
const tables = load('table-answers')
const planned = load('table-selection').ids
assert.equal(planned.length, tables.planned)
assert.equal(new Set(planned).size, planned.length)
const tablePairs = {}
for (const model of ['deep', 'proxy']) {
  const rows = tables[model]
  const [direct, assisted] = paths.map((arm) => byId(rows.filter((r) => r.arm === arm)))
  assert.equal(direct.size + assisted.size, rows.length)
  assert.equal(direct.size, assisted.size)
  for (const row of rows) {
    assert.equal(row.id, planned[row.index])
    assert(row.attempts.length > 0)
  }
  tablePairs[model] = planned
    .filter((id) => direct.has(id))
    .map((id) => {
      const a = direct.get(id)
      const b = assisted.get(id)
      assert.equal(a.index, b.index)
      return { id, a, b, reported: [a, b].every((r) => r.attempts.at(-1).reported === 'match') }
    })
}
function compare(rows) {
  return {
    n: rows.length,
    direct: count(rows, (r) => hits(r.a)),
    assisted: count(rows, (r) => hits(r.b)),
    gained: count(rows, (r) => hits(r.b) && !hits(r.a)),
    lost: count(rows, (r) => hits(r.a) && !hits(r.b)),
    directCalls: calls(rows.map((r) => r.a)),
    assistedCalls: calls(rows.map((r) => r.b)),
  }
}
const shared = new Set(
  planned.filter((id) =>
    Object.values(tablePairs).every((rows) => rows.some((r) => r.id === id && r.reported)),
  ),
)
const questions = {}
for (const [model, rows] of Object.entries(tablePairs)) {
  questions[model] = {
    attempted: compare(rows),
    unattempted: planned.length - rows.length,
    shared: compare(rows.filter((r) => shared.has(r.id))),
  }
  const summary = tables.summary[model]
  for (const arm of paths) {
    const saved = summary[arm]
    const actual = tables[model].filter((r) => r.arm === arm)
    assert.equal(saved.size, actual.length)
    assert.equal(saved.scores.hit, count(actual, hits))
    assert.equal(saved.calls, calls(actual))
  }
  const common = tables.common[model]
  const result = questions[model].shared
  assert.deepEqual(
    [result.n, result.direct, result.assisted, result.gained, result.lost],
    [common.size, common.direct, common.arcbolt, common.apponly, common.directonly],
  )
}

const cord = load('cord')
const fields = Object.entries(cord.runs).flatMap(([model, runs]) =>
  paths.map((arm) => ({
    model,
    arm,
    rows: byId(runs[arm].rows),
    scores: runs[arm].tab,
  })),
)
function fieldScore(rows) {
  const items = rows.flatMap((r) => r.final).filter((item) => item[4] !== 'multi')
  return { documents: rows.length, fields: items.length, correct: count(items, (item) => item[3] === 1) }
}
const all = [...fields[0].rows.keys()]
const valid = all.filter((id) =>
  fields.every(({ rows }) => {
    const attempt = rows.get(id).attempts.at(-1)
    return attempt.status === 'done' && attempt.modelReported === 'match'
  }),
)
const receipts = {}
for (const { model, arm, rows, scores } of fields) {
  assert.equal(rows.size, all.length)
  const batch = all.map((id) => rows.get(id))
  assert(batch.every((r) => r.final.length === cord.fieldOrder.length))
  const attempted = fieldScore(batch)
  assert.equal(attempted.correct, scores.score)
  receipts[model + ' / ' + arm] = {
    attempted,
    shared: fieldScore(valid.map((id) => rows.get(id))),
    calls: calls(batch),
  }
}

const { rows, summary } = load('qasper').splits.rest
const eligible = rows.filter((row) => row[2].length > 0)
const passages = {
  questions: rows.length,
  eligible: eligible.length,
  excluded: rows.length - eligible.length,
}
for (const [i, label] of ['v4', 'lexical', 'blend'].entries()) {
  const top = (n) => count(eligible, (row) => row[3 + i].slice(0, n).some((p) => row[2].includes(p)))
  passages[label] = { top1: top(1), top3: top(3), top6: top(6) }
}
assert.equal(eligible.length, summary[0].matched)

const { tasks, additionalCheck: extra } = load('coding')
const successful = (job) =>
  job.state === 'passed' &&
  job.testsUnchanged &&
  job.independent.exit === 0 &&
  job.verifiedOnOriginal &&
  job.rolledBack
const code = {
  initialRuns: tasks.length,
  originalFailures: count(tasks, (r) => r.baseline === 'failed'),
  checkedAppliedAndUndone: count(tasks, successful),
  peakBytes: Object.fromEntries(
    Object.entries(extra.initial).map(([name, r]) => {
      const samples = [...r.peaks].sort((a, b) => a - b)
      const mid = Math.floor(samples.length / 2)
      const median = (samples[mid] + samples[Math.floor((samples.length - 1) / 2)]) / 2
      assert.equal(median, r.medianPeakBytes)
      return [name, median]
    }),
  ),
  followUp: {
    before: extra.followUp.before,
    after: extra.followUp.after,
    verified: successful(extra.followUp),
  },
}
console.log(JSON.stringify({ questions, receipts, passages, code }, null, 2))
