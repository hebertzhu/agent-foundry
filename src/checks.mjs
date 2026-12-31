// Best-effort comparison of named checks, independent of the exit code.
// Unreported, skipped and ambiguous names must never count as passing.
function observed(output) {
  const names = new Map()
  // Node reports a separate outcome for the parent group. It has no test of
  // its own. TAP uses the same marker for leaves, so look for nested children.
  const groups = new Set()
  const parents = []
  for (const raw of output.split('\n')) {
    const line = raw.trim()
    if (!line || line.length > 480 || /#\s*(?:skip|todo)\b/i.test(line)) continue
    if (line.startsWith('▶ ')) {
      groups.add(line.slice(2).trim())
      continue
    }
    if (line.startsWith('# Subtest: ')) {
      const indent = raw.length - raw.trimStart().length
      while (parents.length && parents.at(-1).indent >= indent) parents.pop()
      if (parents.length) groups.add(parents.at(-1).name)
      parents.push({ indent, name: line.slice(11).trim() })
      continue
    }
    const spec = /^([✔✖✓✗])\s+(.+?)\s+\([\d.]+\s*(?:ms|s|µs)\)$/.exec(line)
    const tap = /^(not ok|ok)\s+\d+\s+-\s+(.+)$/.exec(line)
    const pytest = /^(\S+\.py::.+?)\s+(PASSED|FAILED)(?:\s+\[\s*\d+%\])?$/.exec(line)
    if (!spec && !tap && !pytest) continue
    const name = (spec?.[2] || tap?.[2] || pytest?.[1]).trim()
    if (!name || name.length > 220) continue
    const passed = spec ? '✔✓'.includes(spec[1]) : tap ? tap[1] === 'ok' : pytest[2] === 'PASSED'
    const value = passed ? 'pass' : 'fail'
    names.set(name, names.has(name) && names.get(name) !== value ? 'ambiguous' : value)
  }
  for (const group of groups) names.delete(group)
  return names
}

export function compareChecks(before, after, fewer = false) {
  const previous = observed(before)
  const current = observed(after)
  const result = { regressed: [], recovered: [], unresolved: [] }
  for (const [name, value] of current) {
    const old = previous.get(name)
    if (old === 'pass' && value === 'fail') result.regressed.push(name)
    if (old === 'fail' && value === 'pass') result.recovered.push(name)
    if (old === 'fail' && value === 'fail') result.unresolved.push(name)
  }
  if (fewer) {
    const missing = [...previous].filter(([name, status]) => status !== 'ambiguous' && !current.has(name))
    if (missing.length) result.unreported = missing.map(([name]) => name)
  }
  return Object.values(result).some((v) => v.length) ? result : null
}

export function failureExcerpt(record) {
  const text = record.output.replaceAll(record.command, '[check]')
  const cases = observed(text)
  const pairs = record.comparison
  const groups = [
    ['Missing from this log, check for skipped tests', pairs?.unreported],
    ['Previously passing, now failing', pairs?.regressed],
    ['Still failing', pairs?.unresolved],
    ['Now passing, preserve', pairs?.recovered],
    [
      'Failed',
      [...cases]
        .filter(([k, v]) => v === 'fail' && !pairs?.regressed.includes(k) && !pairs?.unresolved.includes(k))
        .map(([k]) => k),
    ],
  ]
  const names = groups
    .filter(([, list]) => list?.length)
    .map(([label, list]) => label + ' ' + JSON.stringify(list.slice(0, 4)).slice(0, 310))
    .join('\n')
    .slice(0, 740)
  const salient = text
    .split('\n')
    .filter((s) =>
      /^\s*(?:actual|expected|error|expected value|received|operator):|^\s*(?:assertionerror|FAILED |test at |not ok |E\s{2,}|[+-] {1,4}\S)/i.test(
        s,
      ),
    )
  const assertions = [...new Set(salient)]
    .map((s) => s.trim().slice(0, 220))
    .join('\n')
    .slice(0, 850)
  if (!names && !assertions)
    return text.length > 1800 ? text.slice(0, 1000) + '\n…\n' + text.slice(-780) : text
  const important = [names, assertions].filter(Boolean).join('\n')
  const other = text
    .split('\n')
    .filter((s) => !/^\s*(?:[✔✓ℹ]|ok \d+ |at |node:internal|[})])/.test(s) && !important.includes(s.trim()))
    .join('\n')
    .trim()
  return [important, other.slice(0, 1798 - important.length)].filter(Boolean).join('\n')
}
