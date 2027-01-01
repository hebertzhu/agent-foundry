// Display only. A measurement never changes exit status or bypasses runner checks.
const field = (x, limit) =>
  typeof x === 'string' &&
  x.trim().length > 0 &&
  x.length <= limit &&
  !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(x)

export function measurements(stdout) {
  const entries = []
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.startsWith('ARCBOLT_METRIC ') || line.length > 320) continue
    try {
      const { name, value, unit = '' } = JSON.parse(line.slice('ARCBOLT_METRIC '.length))
      if (
        !field(name, 60) ||
        !Number.isFinite(value) ||
        Math.abs(value) > Number.MAX_SAFE_INTEGER ||
        (unit && !field(unit, 16)) ||
        typeof unit !== 'string'
      )
        continue
      entries.push({ name: name.trim(), value, unit: unit.trim() })
      if (entries.length === 8) break
    } catch {}
  }
  return entries
}

export function checkOverview(run) {
  const early =
    run.earlyResult?.status === 'passed' &&
    run.earlyResult.hash === run.verified &&
    run.verified === run.change?.hash
  const rows = run.checks.filter(
    (c) => c.round === run.round && c.kind === 'check' && Boolean(c.early) === early,
  )
  if (!rows.length) return null
  const failed = rows.find((c) => c.code !== 0 || c.rejection)
  const metrics = rows.flatMap((c, i) => (c.metrics || []).map((m) => ({ ...m, step: i + 1 }))).slice(0, 8)
  const prior = run.checks.filter((c) => c.round === run.round - 1 && c.kind === 'check' && !c.early)
  for (const m of metrics) {
    const index = m.step - 1
    if (prior.length !== rows.length || !prior.every((c, i) => c.command === rows[i].command)) continue
    const same = (x) => x.name === m.name && x.unit === m.unit
    const matches = prior[index].metrics?.filter(same)
    if (matches?.length === 1 && rows[index].metrics.filter(same).length === 1) m.previous = matches[0].value
  }
  return {
    duration: rows.reduce((n, c) => n + c.duration, 0),
    early,
    code: failed ? failed.code : 0,
    rejected: !!failed?.rejection,
    steps: rows.length,
    passed: rows.filter((c) => c.code === 0 && !c.rejection).length,
    metrics,
  }
}
