import { orderCount, orderCase } from './runtime.mjs'
import { ensure, integer } from './process.mjs'

export const publicOrders = () => Array.from({ length: orderCount }, (_, index) => orderCase(index + 1))

// Construct the brief here. No client prompt, file, reference answer or
// fallback is allowed to change a public exercise.
export function createTrial(w, data, plan) {
  ensure(data.confirm === true, 'Confirm this trial. / 请确认试跑。')
  const { number, row, expected, goal, sources, criteria } = orderCase(integer(data.order, 1, orderCount))
  const job = plan(w, {
    purpose: 'brief',
    mode: 'solo',
    primary: data.primary,
    effort: data.effort,
    goal,
    sources,
    criteria,
    attempts: 2,
    cap: 3,
    recheck: true,
    output: 4096,
    timeout: 180,
  })
  const route = job.profiles[data.primary].route
  const reasoning = route.protocol === 'chat' && new URL(route.url).hostname === 'api.deepseek.com'
  ensure(
    reasoning || job.effort === 'off',
    'This connection uses its own reasoning settings. / 此连接使用自身推理设置。',
  )
  job.mode = 'trial'
  job.trial = { number, row, expected, effort: reasoning ? job.effort : null }
  job.nodes = ['direct', 'guided'].map((id) => ({ ...structuredClone(job.nodes[0]), id }))
  return job
}

// Feed the same ordinary single-step prompt builder to each arm. The direct
// arm sees S1 alone. Neither can inspect the other arm or the score sheet.
export function armContext(job, node) {
  if (job.mode !== 'trial') return job
  const { trial, ...brief } = job
  ensure(['direct', 'guided'].includes(node.id), 'Unknown trial step')
  const direct = node.id === 'direct'
  return {
    ...brief,
    mode: 'solo',
    nodes: [node],
    ...(direct
      ? { sources: job.sources.slice(0, 1), criteria: null, attempts: 1, recheck: false, cap: 1 }
      : { cap: 2 }),
  }
}

// Same tolerance as records/4/recount.py, without rounding or binary floats.
function numeric(cell) {
  const s = cell.trim().replaceAll('−', '-')
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s)) return null
  const [units, fraction = ''] = s.replace(/^[+-]/, '').replaceAll(',', '').split('.')
  const digits = units.replace(/^0+(?=\d)/, '') + '.' + fraction.replace(/0+$/, '')
  return (s.startsWith('-') && digits !== '0.' ? '-' : '') + digits
}

export function gradeOrder(expected, wanted, answer) {
  if (!answer) return null
  const section = answer.sections.length === 1 ? answer.sections[0] : null
  const refs = section?.refs || []
  const cited = refs.length === wanted.length && wanted.every((k) => refs.includes(k))
  const cells = section?.text.split('|') || []
  const aligned = cells.length === expected.length
  const exact = aligned && cells.every((x, i) => x === expected[i])
  const format =
    aligned &&
    cells.every((x, i) => (i < 2 ? /^(0|[1-9]\d*)$/ : /^-?(0|[1-9]\d*)\.\d{2}$/).test(x) && x !== '-0.00')
  const values = aligned ? cells.map(numeric) : []
  const fields = expected.map((x, i) => values[i] != null && values[i] === numeric(x))
  return {
    pass: exact && cited,
    aligned,
    readable: aligned && values.every((v) => v !== null),
    format,
    cited,
    fields,
    numeric: fields.every(Boolean),
    // The shared receipt must never include arbitrary model text.
    values: expected.map((_, i) => (values[i] == null ? null : cells[i].trim())),
    refs: refs.filter((id) => wanted.includes(id)),
  }
}

function measure(job, node) {
  const wanted = node.id === 'direct' ? ['S1'] : ['S1', 'S2']
  const grade = (answer) => gradeOrder(job.trial.expected, wanted, answer)
  const calls = node.attempts.map((a, i) => ({
    state: a.state,
    ms: a.ms ?? null,
    input: a.input ?? null,
    output: a.output ?? null,
    issue: a.issue || null,
    recheck: !!a.recheck,
    score: grade(a.previous || (a.state === 'done' && i === node.attempts.length - 1 ? node.result : null)),
  }))
  return {
    state: node.state,
    wanted,
    calls,
    ms: calls.length && calls.every((c) => c.ms != null) ? calls.reduce((n, c) => n + c.ms, 0) : null,
    score: grade(node.result),
  }
}

// An allowlist makes receipts safe to compare without exporting route IDs,
// addresses, command paths, provider errors, profile labels or raw responses.
export function trialReceipt(job) {
  const { number, row, expected, effort } = job.trial
  const profile = job.profiles[job.nodes[0].profile]
  return {
    schema: 'arcbolt.order-trial/1',
    order: number,
    row,
    expected,
    state: job.state,
    runner: profile.route.kind,
    effort,
    ...Object.fromEntries(job.nodes.map((node) => [node.id, measure(job, node)])),
  }
}
