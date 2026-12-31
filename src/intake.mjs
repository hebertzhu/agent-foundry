// Import a diff from a linked worktree or a separate clone. Never create a
// temporary index in the source repository. The candidate is still an
// independent checkout and goes through the regular checks and undo path.
import { createHash } from 'node:crypto'
import { matchesGlob, normalize, isAbsolute } from 'node:path'
import { allowedPath, fileIn, git, inside, projectInfo } from './git.mjs'
import { commands, field, ensure, integer } from './process.mjs'

const digest = (value) => createHash('sha256').update(value).digest('hex')
const stale = 'The inputs changed. Preview the changes again. / 内容已变，请重新预览改动。'
const diff = [
  'diff',
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--no-renames',
  '--ignore-submodules=none',
]
const regular = (mode) => ['000000', '100644', '100755'].includes(mode)

function projectFor(w, id) {
  const p = w.config.projects.find((item) => item.id === id)
  ensure(p && !p.example && !w.purging.has(id), 'Choose a local Git project. / 请选择本机 Git 项目。')
  return p
}
export function projectStamp(p) {
  return digest(JSON.stringify([p.id, p.root, p.protect, p.setup, p.verify, p.instructions]))
}
export async function sourcesFor(w, id) {
  const p = projectFor(w, id)
  const target = await projectInfo(p.root)
  ensure(p.root === target.root, stale)
  const raw = await git(target.root, ['worktree', 'list', '--porcelain', '-z'])
  const trees = raw.split('\0\0').flatMap((group) => {
    const lines = group.split('\0')
    const root = lines[0]?.slice(9)
    const base = lines.find((s) => s.startsWith('HEAD '))?.slice(5)
    if (!root || !isAbsolute(root) || root.includes('\ufffd') || /[\r\n]/.test(root) || !base) return []
    const branch = lines.find((s) => s.startsWith('branch refs/heads/'))?.slice(18) || ''
    return [{ root: normalize(root), base, branch, current: normalize(root) === target.root }]
  })
  return { target, trees }
}
async function tracked(source, p) {
  const output = await git(source.root, [...diff, '--raw', '--numstat', '-z', source.head, '--'])
  const rows = output.split('\0')
  const modes = new Map()
  let cursor = 0
  while (rows[cursor]?.startsWith(':')) {
    const [prior, next, , , kind] = rows[cursor++].slice(1).split(' ')
    const name = rows[cursor++]
    modes.set(name, { prior, next, kind })
  }
  const files = []
  let excluded = 0
  for (const row of rows.slice(cursor)) {
    if (!row) continue
    const [a, b, ...rest] = row.split('\t')
    const path = rest.join('\t')
    const info = modes.get(path)
    if (
      !info ||
      !['M', 'A', 'D'].includes(info.kind) ||
      !regular(info.prior) ||
      !regular(info.next) ||
      !allowedPath(path) ||
      path.includes('\ufffd') ||
      !/^\d+$/.test(a) ||
      !/^\d+$/.test(b) ||
      p.protect.some((glob) => matchesGlob(path, glob))
    ) {
      excluded++
      continue
    }
    files.push({ path, kind: info.kind, added: Number(a), removed: Number(b) })
  }
  ensure(files.length <= 4000, 'Narrow the change to 4,000 files. / 请将变动范围缩小至 4,000 个文件。')
  return { files, excluded }
}
async function context(w, data) {
  const p = projectFor(w, data.project)
  const stamp = projectStamp(p)
  const target = await projectInfo(p.root)
  const source = await projectInfo(data.source || p.root)
  ensure(
    target.root === p.root &&
      (source.root === target.root || !inside(w.home, source.root)) &&
      !inside(w.runRoot, source.root) &&
      !inside(source.root, w.home),
    'Choose a worktree outside Arcbolt data. / 请使用工作台数据目录外的工作树。',
  )
  ensure(
    target.head === source.head,
    'Use the same base commit in both folders. / 两个目录的 HEAD 提交不同，请选择相同基线。',
  )
  const conflicts = await git(source.root, ['ls-files', '--unmerged', '-z'])
  ensure(!conflicts, 'Resolve the source conflicts first. / 请先解决来源目录中的合并冲突。')
  const listing = await tracked(source, p)
  ensure(projectStamp(p) === stamp, stale)
  return { source, target, stamp, ...listing }
}
export async function intakeFiles(w, data) {
  const info = await context(w, data)
  const untracked = await git(info.source.root, [
    'ls-files',
    '--others',
    '--exclude-standard',
    '--directory',
    '-z',
  ])
  return { ...info, untracked: untracked.split('\0').filter(Boolean).length }
}
async function planFor(w, data) {
  const { source, target, stamp, files } = await context(w, data)
  const chosen = data.files
  ensure(
    Array.isArray(chosen) &&
      chosen.length >= 1 &&
      chosen.length <= 50 &&
      new Set(chosen).size === chosen.length &&
      chosen.every(allowedPath) &&
      chosen.join('').length <= 12000,
    'Select 1–50 files. / 请选择 1 至 50 个文件。',
  )
  const selected = files.filter((e) => chosen.includes(e.path))
  ensure(selected.length === chosen.length, stale)
  for (const f of selected) await fileIn(source.root, f.path, f.kind === 'D')
  const patch = await git(source.root, [
    ...diff,
    '--binary',
    '--full-index',
    '--src-prefix=a/',
    '--dst-prefix=b/',
    source.head,
    '--',
    ...selected.map((f) => ':(literal)' + f.path),
  ])
  ensure(
    patch &&
      !patch.includes('\ufffd') &&
      !/^(?:new file mode|new mode|old mode|deleted file mode) (?:120000|160000)|^GIT binary patch$/m.test(
        patch,
      ) &&
      patch.split(/^diff --git /m).length === selected.length + 1 &&
      Buffer.byteLength(patch) <= 2 * 1024 * 1024,
    'Select a smaller UTF-8 text patch (up to 2 MiB). / 请选择不超过 2 MiB 的 UTF-8 文本改动。',
  )
  const goal = field(data.goal, 16000, true)
  const setup = commands(data.setup)
  const verify = commands(data.verify)
  const minutes = integer(data.minutes, 1, 120, 15)
  const hash = digest(patch)
  const spec = { project: data.project, source, target, stamp, selected, hash, goal, setup, verify, minutes }
  ensure(projectStamp(projectFor(w, data.project)) === stamp, stale)
  return { ...spec, patch, ticket: digest(JSON.stringify(spec)) }
}
export async function intakePreview(w, data) {
  const plan = await planFor(w, data)
  return plan
}
export async function intake(w, data) {
  const plan = await planFor(w, data)
  ensure(data.confirm === true && data.ticket === plan.ticket, stale)
  // Nothing from the caller can select an agent, fallback, checkpoint, or
  // command other than the ones included in this just-reconstructed preview.
  const [run] = await w.create(
    {
      project: plan.project,
      goal: plan.goal,
      profiles: ['local-intake'],
      verify: plan.verify.join('\n'),
      rounds: 1,
      minutes: plan.minutes,
    },
    null,
    null,
    plan,
  )
  return run.id
}
