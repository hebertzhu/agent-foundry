import { stripVTControlCharacters } from 'node:util'
import { normalize } from 'node:path'

// Only interpret the standard runner's full summary. Arbitrary commands can
// use the dedicated marker, or rely on the command status alone.
function nodeSummary(text, args) {
  const matches = [
    ...text.matchAll(
      /^(ℹ|#) tests (\d+)\n\1 suites \d+\n\1 pass (\d+)\n\1 fail (\d+)\n\1 cancelled (\d+)\n\1 skipped (\d+)\n\1 todo (\d+)\n\1 duration_ms [\d.]+$/gm,
    ),
  ]
  if (matches.length !== 1) return
  const [total, passed, fail, cancelled, skip, todo] = matches[0].slice(2).map(Number)
  const failed = fail + cancelled
  const skipped = skip + todo
  if (total !== passed + failed + skipped) return
  // With a name filter, Node may report loading the whole file as a pass
  // even when no test in it matched. TAP marks this with an empty plan.
  let empty = 0
  if (args.some((s) => /^--test-(?:name|skip)-pattern(?:=|$)/.test(s))) {
    const pattern =
      matches[0][1] === '#'
        ? /^1\.\.0\n# Subtest: (.+)\nok \d+ - \1$/gm
        : /^✔ (.+\.[cm]?[jt]s) \([\d.]+\s*(?:ms|s|µs)\)$/gm
    const rows = [...text.slice(0, matches[0].index).matchAll(pattern)]
    if (matches[0][1] === '#') empty = rows.length
    else {
      // A real test can itself be named "file.js". With explicit inputs,
      // only the file path Node printed can stand in for a filtered file.
      const targets = new Set(
        args
          .filter(
            (s, i) =>
              !s.startsWith('-') &&
              /\.[cm]?[jt]s$/.test(s) &&
              !/^--test-(?:name|skip)-pattern$/.test(args[i - 1]) &&
              !/[*?{\[]/.test(s),
          )
          .map((s) => normalize(s)),
      )
      empty = rows.filter(([, name]) =>
        targets.size ? targets.has(normalize(name)) : /(?:^|[-\\/._])test(?:[-\\/._]|s[\\/])/.test(name),
      ).length
    }
  }
  if (empty <= passed) return { passed: passed - empty, failed, skipped: skipped + empty }
}

function pytestSummary(text) {
  const last = text.trimEnd().split('\n').at(-1).trim()
  if (last.length > 400) return
  const match = /^(?:=+\s+)?(.+?) in \d+(?:\.\d+)?s(?: \([\d:]+\))?(?:\s+=+)?$/.exec(last)
  if (!match) return
  const parts = new Map()
  if (match[1] !== 'no tests ran') {
    for (const item of match[1].split(/,\s*/)) {
      const m = /^(\d+) (passed|failed|skipped|xfailed|xpassed|deselected|warnings?)$/.exec(item)
      // Collection or teardown errors may overlap a reported test.
      if (!m || parts.has(m[2])) return
      parts.set(m[2], Number(m[1]))
    }
    if (![...parts.keys()].some((key) => !key.startsWith('warning'))) return
  }
  const n = (name) => parts.get(name) || 0
  return { passed: n('passed'), failed: n('failed'), skipped: n('skipped') + n('xfailed') + n('xpassed') }
}

function runner(name, args) {
  const exe = name
    .split(/[\\/]/)
    .at(-1)
    .toLowerCase()
    .replace(/\.exe$/, '')
  if (['node', 'nodejs'].includes(exe) && args[0] === '--test') return nodeSummary
  if (exe === 'pytest' || exe === 'py.test') return pytestSummary
  const i = args.indexOf('-m')
  if (
    /^(?:python|py)(?:[23](?:\.\d+)?)?$/.test(exe) &&
    i >= 0 &&
    args[i + 1] === 'pytest' &&
    args.slice(0, i).every((flag) => flag.startsWith('-'))
  )
    return pytestSummary
}

// Counts can withhold acceptance. They can never turn a nonzero exit into a pass.
export function testSummary(name, args, { stdout, code }) {
  const parse = runner(name, args)
  const marker = stdout.match(/(?:^|\n)ARCBOLT_CHECKS (\{[^\n]{1,220}\})\s*$/)
  let raw, remove
  if (parse) raw = parse(stripVTControlCharacters(stdout).replace(/\r\n/g, '\n'), args)
  else if (marker) {
    try {
      raw = JSON.parse(marker[1])
      remove = marker[0].trim()
    } catch {
      return {}
    }
  }
  if (!raw) return {}
  const { passed, failed, skipped } = raw
  if (![passed, failed, skipped].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e9)) return {}
  const counts = { passed, failed, skipped }
  const rejection = !passed && !failed ? 'no-tests' : !code && failed ? 'failed-tests' : undefined
  return { counts, rejection, remove }
}

export function lostChecks(before, after) {
  if (!before?.counts || after.code || after.rejection) return
  if (!after.counts) return 'missing-summary'
  if (after.counts.passed < before.counts.passed + before.counts.failed) return 'fewer-tests'
}

export function rejectionText(reason) {
  switch (reason) {
    case 'no-tests':
      return 'No tests ran. Check discovery, filters and skipped tests. / 未实际执行测试，请检查用例路径、筛选和跳过条件。'
    case 'failed-tests':
      return 'The report includes failed tests despite a successful exit. / 命令正常退出，但报告中仍有失败项。'
    case 'missing-summary':
      return 'The original command reported test counts. Its new result has no comparable summary. / 原版有测试统计，本轮缺少可比结果。'
    case 'fewer-tests':
      return 'Fewer tests ran than on the original. Restore the missing checks. / 本轮实际执行的测试比原版少，请核查漏测项。'
    default:
      return ''
  }
}
