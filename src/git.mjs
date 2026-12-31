import { createHash, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { join, resolve, relative, dirname, basename, sep, isAbsolute, matchesGlob } from 'node:path'
import { pathToFileURL } from 'node:url'
import { clean, ensure, execute, field } from './process.mjs'

const limit = 6 * 1024 * 1024
const digest = (contents) => createHash('sha256').update(contents).digest('hex')
const secret =
  /(^|\/)(?:\.env(?:\..*)?|\.netrc|\.npmrc|\.pypirc|\.git-credentials|id_(?:rsa|ed25519|ecdsa)|[^/]*\.(?:p12|key|pem|pfx))$/i

export function inside(parent, path) {
  const rel = relative(parent, path)
  return rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel)
}

export function allowedPath(name) {
  return (
    typeof name === 'string' &&
    name.length &&
    name.length < 1200 &&
    !/[\x00-\x1f\\:]/.test(name) &&
    !name.split('/').some((x) => !x || x === '.' || x === '..' || /^\.git$/i.test(x)) &&
    (!secret.test(name) || /(^|\/)\.env\.example$/i.test(name))
  )
}

// Reading remains independent of the write scope. External processes are
// checked against the same rules on the Git-visible patch before verification.
export function writeRestriction(path, { protect = [], editOnly = [] } = {}) {
  if (protect.some((rule) => matchesGlob(path, rule))) return 'Protected file / 受保护文件'
  if (editOnly.length && !editOnly.some((rule) => matchesGlob(path, rule)))
    return 'Outside allowed edits / 超出允许修改范围'
  return ''
}

export async function fileIn(root, name, create = false) {
  ensure(allowedPath(name), 'Private or invalid path')
  const target = resolve(root, name)
  ensure(inside(root, target), 'Path outside the candidate')
  for (let path = target; path !== root; path = dirname(path)) {
    const info = await lstat(path).catch((err) => {
      if (err.code !== 'ENOENT' || !create) throw err
    })
    if (!info) continue
    ensure(!info.isSymbolicLink(), 'Linked paths are unavailable')
    if (path === target) ensure(info.isFile() && info.nlink === 1, 'Expected a regular file')
    else ensure(info.isDirectory(), 'Expected a directory')
  }
  ensure((await realpath(root)) === root, 'Candidate root changed')
  return target
}

export async function git(cwd, args, options = {}) {
  const out = await execute(
    'git',
    [
      '--no-optional-locks',
      '-c',
      'core.hooksPath=' + (process.platform === 'win32' ? 'NUL' : '/dev/null'),
      '-c',
      'core.fsmonitor=false',
      '-c',
      'core.quotePath=false',
      ...args,
    ],
    { cwd, strict: true, max: limit, ...options },
  )
  if (args[0] === 'grep' && out.code === 1 && !out.stdout && !out.stderr) return ''
  ensure(out.code === 0, clean(out.stderr || out.stdout || 'Git failed', 1600))
  return out.stdout
}

export async function projectInfo(path) {
  const input = field(path, 2000, true)
  ensure(isAbsolute(input), 'Enter an absolute path to a Git project')
  const root = await realpath((await git(input, ['rev-parse', '--show-toplevel'])).trim())
  const head = (await git(root, ['rev-parse', '--verify', 'HEAD^{commit}'])).trim()
  const branch = (await git(root, ['branch', '--show-current'])).trim()
  const status = await git(root, ['status', '--porcelain', '-z', '--untracked-files=normal'])
  return { root, name: basename(root), head, branch, dirty: Boolean(status) }
}

// Independent shallow repositories have no shared index, remote, hooks or worktree metadata.
export async function checkout(root, base, cwd, signal) {
  ensure(/^[a-f0-9]{40,64}$/.test(base), 'Invalid base commit')
  await mkdir(cwd, { recursive: false })
  await git(cwd, ['init', '--quiet'], { signal })
  await git(
    cwd,
    [
      '-c',
      'protocol.file.allow=always',
      'fetch',
      '--quiet',
      '--depth=1',
      '--no-tags',
      '--no-write-fetch-head',
      pathToFileURL(root).href,
      base,
    ],
    { signal, timeout: 180000 },
  )
  await git(cwd, ['checkout', '--quiet', '--detach', base], { signal, timeout: 180000 })
}

export async function snapshot(cwd, base, checkPaths = false) {
  ensure(
    (await realpath(cwd)) === cwd && (await lstat(join(cwd, '.git'))).isDirectory(),
    'Candidate unavailable',
  )
  const index = join(cwd, '.git', 'arcbolt-' + randomUUID())
  const options = { env: { GIT_INDEX_FILE: index }, timeout: 120000 }
  const run = (args) => git(cwd, args, options)
  try {
    // The temporary index includes new files AND commits an agent made. Its staging area stays intact.
    await run(['read-tree', base])
    await run(['add', '-A', '--', '.'])
    const diff = ['diff', '--cached', '--no-ext-diff', '--no-textconv', '--no-renames', base]
    const raw = await run([...diff, '--numstat', '-z'])
    const files = raw
      .split('\0')
      .filter(Boolean)
      .map((row) => {
        const [a, b, path] = row.split('\t')
        ensure(
          row.split('\t').length === 3 && allowedPath(path),
          'Change contains a private or unsupported path. Remove it before reviewing.',
        )
        return { path, added: Number(a) || 0, removed: Number(b) || 0, binary: a === '-' }
      })
    ensure(files.length <= 400, 'More than 400 changed files. Narrow the task.')
    // Use the same temporary index as the patch. Zero removed lines can
    // mean either a pure insertion into an old file or a brand new file.
    if (checkPaths && files.length) {
      const paths = await run([...diff, '--name-only', '--diff-filter=AD', '-z'])
      const changed = new Set(paths.split('\0').filter(Boolean))
      for (const file of files) if (changed.has(file.path)) file.pathChanged = true
    }
    const patch = files.length ? await run([...diff, '--binary', '--full-index', '--no-color']) : ''
    ensure(!patch.includes('\ufffd'), 'A text change is not UTF-8. Export it manually from the candidate.')
    const total = (key) => files.reduce((sum, f) => sum + f[key], 0)
    return { patch, hash: digest(patch), files, added: total('added'), removed: total('removed') }
  } finally {
    await rm(index, { force: true })
    await rm(index + '.lock', { force: true })
  }
}

export function summary({ patch, ...meta }) {
  return meta
}

export async function filesIn(cwd) {
  const names = await git(cwd, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'])
  return names.split('\0').filter(allowedPath)
}

export async function fingerprint(root, files) {
  const rows = []
  for (const file of files) {
    const full = await fileIn(root, file.path, true)
    const info = await lstat(full).catch((e) => {
      if (e.code !== 'ENOENT') throw e
    })
    rows.push([file.path, info ? [info.mode, digest(await readFile(full))] : null])
  }
  return digest(JSON.stringify(rows))
}

// Git may check files out with different line endings on Windows. Preserve the
// original bytes so that undo can restore the exact pre-application working tree.
async function saveOriginal(root, files, backup) {
  let size = 0
  const bytes = []
  for (const file of files) {
    const full = await fileIn(root, file.path, true)
    const meta = await lstat(full).catch((err) => {
      if (err.code !== 'ENOENT') throw err
    })
    size += meta?.size || 0
    ensure(size <= 48 * 1024 * 1024, 'The undo image exceeds 48 MiB. Export the patch instead.')
    bytes.push(meta ? (await readFile(full)).toString('base64') : null)
  }
  await writeFile(backup, JSON.stringify(bytes), { mode: 0o600 })
}

async function restoreEol(root, files, bytes) {
  for (const [i, file] of files.entries()) {
    if (bytes[i] == null) continue
    const full = await fileIn(root, file.path)
    const current = await readFile(full)
    const original = Buffer.from(bytes[i], 'base64')
    if (current.equals(original)) continue
    const normalize = (b) => b.toString('latin1').replace(/\r\n/g, '\n')
    ensure(
      normalize(current) === normalize(original),
      'Unexpected change after Git undo. Inspect ' + file.path,
    )
    await writeFile(full, original)
  }
}

export async function applyPatch(run, patch, backup, reverse = false) {
  ensure(patch && digest(patch) === run.change.hash, 'Review the current diff before applying')
  const info = await projectInfo(run.root)
  ensure(
    info.root === run.root && info.head === run.base,
    'The repository moved. Start a new run from the current commit.',
  )
  const before = await fingerprint(run.root, run.change.files)
  if (reverse) {
    ensure(
      run.appliedHash && run.appliedHash === before,
      'Files changed since adoption. Undo manually to preserve later work.',
    )
    const staged = await git(run.root, [
      'diff',
      '--cached',
      '--name-only',
      '-z',
      '--',
      ...run.change.files.map((f) => ':(literal)' + f.path),
    ])
    ensure(!staged, 'Unstage these files first')
  } else {
    ensure(!info.dirty, 'Commit or stash local changes before applying a candidate.')
    ensure(
      !/^(?:new file mode|new mode) (?:120000|160000)$/m.test(patch),
      'Apply symlink or submodule changes manually',
    )
  }
  const args = ['apply', '--binary', '--whitespace=nowarn', ...(reverse ? ['--reverse'] : [])]
  await git(run.root, [...args, '--check', '-'], { input: patch })
  let bytes
  if (reverse) {
    bytes = JSON.parse(await readFile(backup, 'utf8'))
    ensure(Array.isArray(bytes) && bytes.length === run.change.files.length, 'The undo image is missing')
  } else await saveOriginal(run.root, run.change.files, backup)
  ensure(before === (await fingerprint(run.root, run.change.files)), 'Files changed during review')
  await git(run.root, [...args, '-'], { input: patch })
  if (reverse) {
    await restoreEol(run.root, run.change.files, bytes)
    await rm(backup, { force: true })
  }
  return reverse ? null : fingerprint(run.root, run.change.files)
}
