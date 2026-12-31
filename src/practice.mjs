import { createHash, randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { readFile, writeFile, mkdir, rm, mkdtemp, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { checkout, git, inside, snapshot, projectInfo } from './git.mjs'
import { execute, ensure } from './process.mjs'

const file = fileURLToPath(import.meta.url)
const goals = {
  'indent-string':
    '开启 includeEmptyLines 时，保持 Windows 换行符 CRLF 完整。单独的回车符、末尾换行和普通换行仍应正确处理。',
  decamelize:
    '开启 preserveConsecutiveUppercase 时，保留单个 Unicode 字母的原始大小写，包括增补字符和分解的重音。默认模式仍转为小写。',
  camelcase:
    '转换为驼峰命名时，「用户Id」会变成「用户id」。保留中文后的大写字母，同时保持数字和标点的原有行为。',
  'pretty-ms':
    '当时间使用冒号分隔且隐藏秒数时，保留小时位，避免把五分钟误读成五秒。不到一分钟时仍需显示秒数。',
  commander:
    '用户自定义了一个帮助选项后，另一个默认帮助选项会跑到错误的分组。让两种情况下的帮助分组都保持正确。',
  humanize: '处理分数四舍五入进位的情形。例如应该显示 3 的地方不应出现 2 1/1。保持负数和普通分数显示正确。',
  sympy: '让 lambdify([], (1,))() 的返回值仍是单元素元组，避免它变成整数。同时保持多元素元组正常。',
  sphinx: '改善 HTML 中快捷键的显示。减号单独出现时是按键，Alt+^ 要分别显示 Alt 和 ^ 两个按键。',
}
const dataset = 'princeton-nlp/SWE-bench_Verified'

// Hand-picked, pinned tasks. Download public inputs only after explicit selection.
// Keep both the reference implementation and new tests out of the agent's checkout.
export const tasks = [
  {
    id: 'camelcase',
    repo: 'sindresorhus/camelcase',
    base: '6b271bd43045a6c6f71e815bb7bf24f964767c46',
    ref: 'c02f56b1557506103280d96496b1ff8f96803f8c',
    blob: 'e16e5ce66bb2fdb5466a7613394fc5b8ff9df6db',
    test: 'test.js',
    source: 'index.js',
    title: 'Keep capitals after Chinese text',
    zh: '中文后面的英文大写丢了',
    goal: 'Fix camelCase losing the capital letter after text from a script without letter case, for instance 用户Id and foo中文Bar. Preserve digit and punctuation behavior.',
  },
  {
    id: 'pretty-ms',
    repo: 'sindresorhus/pretty-ms',
    base: 'cc2326c2cb455046d302b8e8427ef7c30bcdb579',
    ref: 'c501a70c1954ca23b0d5407b081e72e6da90ca6f',
    blob: '7c13b222600214d8934c590528f8627b8beaf49c',
    test: 'test.js',
    source: 'index.js',
    title: 'Make short durations unambiguous',
    zh: '修复让人误读的时长显示',
    goal: 'When colonNotation and hideSeconds are both on, minutes alone are ambiguous. Keep an hours field even for short durations. Under a minute keep seconds too. Other formats should not change.',
  },
  {
    id: 'commander',
    repo: 'tj/commander.js',
    base: '3b4365777fe3df372c67226054b1021279b629cb',
    ref: '46c6f6b12829496c1bab71ab11fe00f140d4b3ff',
    blob: 'f73f7df71cbb714e5da2f5441e24abd9f61ca791',
    test: 'tests/helpGroup.test.js',
    source: 'lib',
    title: 'Keep help text in the right section',
    zh: '让帮助选项留在正确的分组',
    goal: 'When one of the default help flags conflicts with a user-defined option, the remaining flag loses its help group. Keep it in its assigned group whichever flag is taken.',
  },
  {
    id: 'humanize',
    repo: 'python-humanize/humanize',
    base: 'e1a5c7c9efe9f82edc89a2df8c2b599516a87dcb',
    ref: '08cf2c3026cfd7c553e397e1d91ea069eb2a4978',
    blob: 'cf55ee1d2cde0db2324ced0193d4366577e44a51',
    test: 'tests/test_number.py',
    source: 'src',
    title: 'Round fractions to whole numbers',
    zh: '修复分数进位时的错误显示',
    goal: 'Fix fractional so values that round to an integer render as that integer. Avoid mixed outputs like 2 1/1. Keep correct negative results and ordinary fractions.',
    python: true,
  },
  {
    id: 'sympy',
    repo: 'sympy/sympy',
    base: 'fdc707f73a65a429935c01532cd3970d3355eab6',
    row: 489,
    instance: 'sympy__sympy-23262',
    digest: '93364bb4634aab816f68f82f2b017708ccd412a98de15f602670027914db6089',
    test: 'sympy/utilities/tests/test_lambdify.py',
    source: 'sympy',
    title: 'Preserve single-item tuples',
    zh: '让单元素元组保留原类型',
    goal: 'Fix the regression where the Python code printer drops the comma for single-item tuples. lambdify([], (1,))() must return a one-item tuple, not an int. Keep longer tuples working.',
    python: true,
  },
  {
    id: 'sphinx',
    repo: 'sphinx-doc/sphinx',
    base: '21698c14461d27933864d73e6fba568a154e83b3',
    row: 409,
    instance: 'sphinx-doc__sphinx-8621',
    digest: 'd97debe60d0cc5894c5eb53db8aa0f8f258491bc2d516611c704b37a988c317a',
    test: 'tests/test_markup.py',
    source: 'sphinx',
    title: 'Render tricky keyboard shortcuts',
    zh: '正确展示含特殊符号的快捷键',
    goal: 'The Sphinx kbd role renders keyboard shortcuts incorrectly in HTML when separator characters are themselves keys. For example, the key "-" is a single key, and Alt+^ should show Alt and caret as keys separated by "+". Fix this behavior without breaking regular shortcuts.',
    python: true,
  },
  {
    id: 'indent-string',
    repo: 'sindresorhus/indent-string',
    base: '5a32e48a3e9ec58866abb61767bd7dd39a42e8e8',
    ref: '55fb1b1da3a8f5d2cabf5de01f75a3e8f983fcb3',
    blob: '37e1670a9282b174d8532695131231bf4f2abb9e',
    test: 'test.js',
    source: 'index.js',
    title: 'Keep Windows line endings intact',
    zh: '缩进空行时破坏了 Windows 换行',
    goal: 'Keep CRLF together when indenting lines with includeEmptyLines. Preserve the behavior of lone carriage returns, text with trailing newlines, and ordinary LF.',
  },
  {
    id: 'decamelize',
    repo: 'sindresorhus/decamelize',
    base: '850fb81e1fb0ee476db63a6eaac1f7f69bae2b03',
    ref: '6cea6a823f1e636fa239ba6cef04bee6035ca739',
    blob: 'a971d5e4d6b9dab57b42761ed6bd9d7d47ef1e03',
    test: 'test.js',
    source: 'index.js',
    title: 'Preserve single Unicode letters',
    zh: '单个 Unicode 字母的大小写不一致',
    goal: 'When preserveConsecutiveUppercase is enabled, preserve the case of a single Unicode letter regardless of its encoding, including supplementary letters and decomposed accents. Keep the usual lowercase default.',
  },
]

async function inputFor(task) {
  const url = task.instance
    ? 'https://datasets-server.huggingface.co/rows?dataset=' +
      encodeURIComponent(dataset) +
      '&config=default&split=test&offset=' +
      task.row +
      '&length=1'
    : 'https://raw.githubusercontent.com/' + task.repo + '/' + task.ref + '/' + task.test
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  ensure(res.ok, 'Task source returned HTTP ' + res.status)
  if (!task.instance) return Buffer.from(await res.arrayBuffer())
  const row = (await res.json()).rows[0].row
  ensure(
    row.instance_id === task.instance && row.base_commit === task.base,
    'The public dataset changed. Review its pinned row.',
  )
  return Buffer.from(row.test_patch)
}

function validateInput(task, bytes) {
  const hash = task.instance ? createHash('sha256') : createHash('sha1').update('blob ' + bytes.length + '\0')
  ensure(
    hash.update(bytes).digest('hex') === (task.digest || task.blob),
    'The upstream test differs from the pinned version',
  )
}

export async function installTask(w, id) {
  const task = tasks.find((t) => t.id === id)
  ensure(task, 'Unknown practice task')
  const dir = join(w.home, 'practice', task.id + '-' + randomUUID())
  const root = join(dir, 'base')
  await mkdir(root, { recursive: true })
  try {
    const input = await inputFor(task)
    validateInput(task, input)
    await writeFile(join(dir, 'verification'), input)
    await git(root, ['init', '--quiet'])
    await git(
      root,
      ['fetch', '--quiet', '--depth=1', '--no-tags', 'https://github.com/' + task.repo + '.git', task.base],
      { timeout: 180000 },
    )
    await git(root, ['checkout', '--quiet', '--detach', task.base])
    const result = await w.project({
      root,
      verify: JSON.stringify(['node', file, 'verify', task.id, dir]),
      protect: task.test + '\ntests/**\n**/tests/**',
      instructions:
        'Change implementation only. Do not modify tests or docs, use the network or look up upstream solutions. Work on ' +
        task.source +
        '. Independent checks run after the turn.',
    })
    result.practice = task.id
    result.managedBase = task.base
    result.name = task.repo
    w.persist()
    return result
  } catch (e) {
    if (inside(join(w.home, 'practice'), dir) && (await realpath(dir)) === dir)
      await rm(dir, { recursive: true, force: true })
    throw e
  }
}

// Replay our own saved patches. A replay never starts an agent or reuses a
// user-configured command. Both sides use the same pinned independent check.
export async function replay(w, id, zh = false) {
  const task = tasks.find((t) => t.id === id)
  ensure(task, 'Unknown practice task')
  const record = (name) => readFile(new URL('../records/' + id + '/' + name, import.meta.url), 'utf8')
  const report = JSON.parse(await record('result.json'))
  ensure(report.base === task.base && report.id === id, 'The replay does not match this task')
  const t = (en, cn) => (zh ? cn : en)
  const variants = [
    { id: 'original', name: t('Original', '原始版本') },
    ...(report.handoff
      ? [
          {
            id: 'before-handoff',
            name: t('DeepSeek · partial', 'DeepSeek · 中断时'),
            hash: report.handoff.firstPatch,
          },
          {
            id: 'after-handoff',
            name: t('Codex · handoff', 'Codex · 接力后'),
            hash: report.handoff.secondPatch,
          },
        ]
      : []),
    ...(report.relay
      ? [
          { id: 'relay', name: t('Sol · via gateway', 'Sol · 网关独立完成'), hash: report.relay.patchId },
          {
            id: 'handover',
            name: t('Flash → Sol · handoff', 'Flash → Sol · 接力'),
            hash: report.handover.patchId,
          },
        ]
      : []),
    { id: 'codex', name: t('Codex · direct', 'Codex · 独立完成'), hash: report.report.patchId },
  ]
  for (const v of variants) {
    if (!v.hash) continue
    v.patch = await record(v.id + '.patch')
    ensure(createHash('sha256').update(v.patch).digest('hex') === v.hash, 'Saved patch checksum mismatch')
  }
  let project
  for (const p of w.config.projects.filter((p) => p.practice === id)) {
    const info = await projectInfo(p.root).catch(() => null)
    if (
      info?.head === task.base &&
      !info.dirty &&
      info.root === p.root &&
      inside(join(w.home, 'practice'), info.root)
    ) {
      project = p
      break
    }
  }
  project ||= await installTask(w, id)
  const folder = join(project.root, '..')
  validateInput(task, await readFile(join(folder, 'verification')))
  const command = JSON.stringify(['node', file, 'verify', id, folder])
  return w.create(
    {
      project: project.id,
      goal: t(task.goal, goals[id]),
      title: t(task.title, task.zh),
      profiles: variants.map((v) => v.id),
      verify: command,
      rounds: 1,
      minutes: 6,
    },
    null,
    { base: task.base, variants },
  )
}

// A missing dependency or aborted process is not evidence of the expected failure.
export function verifiedReplay(runs) {
  if (!runs.some((r) => r.replay?.id === 'original') || !runs.some((r) => r.replay?.id === 'codex'))
    return false
  const totals = new Set()
  for (const r of runs) {
    const last = r.checks.findLast((c) => c.kind === 'check')
    if (!last?.counts) return false
    const { passed, failed, skipped } = last.counts
    if (![passed, failed, skipped].every((n) => Number.isSafeInteger(n) && n >= 0)) return false
    totals.add(passed + failed + skipped)
    const baseline = ['original', 'before-handoff'].includes(r.replay?.id)
    if (baseline) {
      if (r.status !== 'failed' || last.code !== 1 || !failed) return false
    } else if (
      r.status !== 'passed' ||
      last.code !== 0 ||
      !passed ||
      failed ||
      !r.verified ||
      r.verified !== r.change?.hash
    )
      return false
  }
  return totals.size === 1
}

function testCounts(text, python) {
  if (python) {
    const summary = text.trimEnd().split('\n').at(-1)
    const n = (name) => Number(summary.match(new RegExp('(\\d+) ' + name + '\\b'))?.[1] || 0)
    const passed = n('passed'),
      failed = n('failed')
    return passed + failed ? { passed, failed, skipped: n('skipped') } : null
  }
  const count = (name) => Number(text.match(new RegExp('^ℹ ' + name + ' (\\d+)', 'm'))?.[1] || 0)
  return count('tests') ? { passed: count('pass'), failed: count('fail'), skipped: count('skipped') } : null
}

async function judge(id, folder) {
  const task = tasks.find((t) => t.id === id)
  ensure(task, 'Unknown practice task')
  const bytes = await readFile(join(folder, 'verification'))
  validateInput(task, bytes)
  const base = join(folder, 'base')
  const parent = await mkdtemp(join(tmpdir(), 'arcbolt-check-'))
  const cwd = join(parent, 'project')
  try {
    await checkout(base, task.base, cwd)
    const change = await snapshot(await realpath(process.cwd()), task.base)
    ensure(
      change.files.every((f) => f.path === task.source || f.path.startsWith(task.source + '/')),
      'Only modify ' + task.source,
    )
    if (change.patch) await git(cwd, ['apply', '--binary', '-'], { input: change.patch })
    if (task.instance) await git(cwd, ['apply', '-'], { input: bytes })
    else await writeFile(join(cwd, task.test), bytes)
    if (task.id === 'humanize')
      await writeFile(join(cwd, 'src', 'humanize', '_version.py'), '__version__ = "0+local"\n')
    const cmd = task.python
      ? [
          'python',
          '-B',
          '-m',
          'pytest',
          '-q',
          '-p',
          'no:cacheprovider',
          '--color=no',
          '--tb=short',
          '--disable-warnings',
          task.test,
        ]
      : ['node', '--test', '--test-reporter=spec', task.test]
    const [exe, ...args] = cmd
    const result = await execute(exe, args, {
      cwd,
      kind: 'check',
      timeout: 180000,
      env: {
        PYTHONPATH: task.id === 'humanize' ? join(cwd, 'src') : cwd,
        SPHINX_TEST_TEMPDIR: join(cwd, '.sphinx'),
        MPLCONFIGDIR: join(cwd, '.mpl'),
      },
    })
    process.stdout.write(result.stdout)
    // Keep counts at the end even when failure traces exceed the log limit.
    const metrics = testCounts(result.stdout, task.python)
    if (metrics) console.log('\nARCBOLT_CHECKS ' + JSON.stringify(metrics))
    process.stderr.write(result.stderr)
    if (!metrics) process.stderr.write('\nNo test summary found. Check the toolchain and dependencies.\n')
    process.exitCode = result.code || (metrics && metrics.passed > 0 && !metrics.failed ? 0 : 1)
  } finally {
    if (inside(tmpdir(), parent)) await rm(parent, { recursive: true, force: true, maxRetries: 3 })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === file && process.argv[2] === 'verify') {
  await judge(process.argv[3], process.argv[4])
}
