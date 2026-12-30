import { join } from 'node:path'
import { git, projectInfo } from './git.mjs'
import { execute, program, ensure } from './process.mjs'

// Dialogs are opened only by the user's Browse action. No project text is executed.
function folderCommand() {
  if (process.platform === 'win32') {
    const exe =
      program('pwsh') ||
      join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    const script = [
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8',
      'Add-Type -AssemblyName System.Windows.Forms',
      '[Windows.Forms.Application]::EnableVisualStyles()',
      '$picker=[Windows.Forms.FolderBrowserDialog]::new()',
      '$picker.Description="Arcbolt - Git project"',
      '$picker.ShowNewFolderButton=$false',
      'try { if ($picker.ShowDialog() -eq "OK") { [Console]::Write($picker.SelectedPath) } } finally { $picker.Dispose() }',
    ].join(';')
    return [exe, '-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-Command', script]
  }
  if (process.platform === 'darwin')
    return ['/usr/bin/osascript', '-e', 'POSIX path of (choose folder with prompt "Arcbolt - Git project")']
  if (program('zenity')) return ['zenity', '--file-selection', '--directory', '--title=Arcbolt']
  if (program('kdialog')) return ['kdialog', '--getexistingdirectory']
}

let picking = false
export async function pickFolder() {
  const cmd = folderCommand()
  ensure(cmd, 'No system picker available. Paste an absolute project path instead.')
  ensure(!picking, 'An existing folder picker is still open')
  picking = true
  try {
    const [name, ...args] = cmd
    const result = await execute(name, args, { timeout: 180000, cwd: process.cwd() })
    if (result.code === 1 || !result.stdout.trim()) return ''
    ensure(!result.code, 'Paste the absolute project path instead')
    return result.stdout.trim()
  } finally {
    picking = false
  }
}

export async function inspect(root) {
  const info = await projectInfo(root)
  const names = new Set((await git(info.root, ['ls-tree', '--name-only', '-z', info.head])).split('\0'))
  const has = (name) => names.has(name)
  let setup = '',
    verify = '',
    protect = ''
  if (has('package.json')) {
    const spec = info.head + ':package.json'
    let test
    if (Number(await git(info.root, ['cat-file', '-s', spec])) <= 128000) {
      try {
        test = JSON.parse(await git(info.root, ['cat-file', 'blob', spec])).scripts?.test
      } catch {}
    }
    const manager = has('pnpm-lock.yaml')
      ? 'pnpm'
      : has('yarn.lock')
        ? 'yarn'
        : has('bun.lock') || has('bun.lockb')
          ? 'bun'
          : 'npm'
    if (manager === 'npm' && (has('package-lock.json') || has('npm-shrinkwrap.json')))
      setup = 'npm ci --ignore-scripts'
    if (manager === 'pnpm') setup = 'pnpm install --frozen-lockfile --ignore-scripts'
    if (typeof test === 'string' && !test.includes('no test specified')) verify = manager + ' test'
    else if (has('test') || [...names].some((n) => /^(?:.*\.test|test)\.[cm]?js$/.test(n)))
      verify = 'node --test'
    protect = '**/*.test.*\n**/*.spec.*'
  } else if (has('Cargo.toml')) {
    verify = 'cargo test'
    protect = 'tests/**'
  } else if (has('go.mod')) {
    verify = 'go test ./...'
    protect = '**/*_test.go'
  } else if (has('pyproject.toml') || has('pytest.ini') || has('setup.py')) {
    verify = 'python -m pytest'
    protect = '**/test_*.py\n**/*_test.py'
  }
  const rules = [...names].filter((n) => ['test', 'tests', '__tests__'].includes(n)).map((n) => n + '/**')
  protect = [...new Set([...rules, ...protect.split('\n').filter(Boolean)])].join('\n')
  return { ...info, suggestion: { setup, verify, protect } }
}
