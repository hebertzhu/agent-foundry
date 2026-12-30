import { spawn, which } from './runtime.mjs'
import { StringDecoder } from 'node:string_decoder'
import { stripVTControlCharacters } from 'node:util'
import { isAbsolute, join } from 'node:path'
import { spawn as nativeSpawn } from 'node:child_process'

const win = process.platform === 'win32'

export function ensure(ok, message) {
  if (!ok) throw new Error(message)
}

export function field(value, max = 300, required = false) {
  ensure(value == null || typeof value === 'string', 'Expected text')
  const str = value?.trim() || ''
  ensure((!required || str) && str.length <= max && !str.includes('\0'), 'Missing or oversized field')
  return str
}

export function integer(value, min, max, fallback) {
  const n = Number(value ?? fallback)
  ensure(Number.isInteger(n) && n >= min && n <= max, `Expected an integer between ` + min + ' and ' + max)
  return n
}

// Keep command lines, API credentials and ANSI control sequences out of history.
export function clean(value, limit = 6000) {
  let text = stripVTControlCharacters(String(value || ''))
    .replace(
      /(authorization:\s*(?:bearer|basic)\s+|(?:api[_-]?key|password|secret|access_token)\s*[=:]\s*)[^\s,;]+/gi,
      '$1[hidden]',
    )
    .replace(/\b(?:sk-|gh[pousr]_|github_pat_)[\w-]{12,}\b/g, '[hidden]')
    .replace(/(https?:\/\/)[^/\s@]+@/g, '$1[hidden]@')
  for (const [name, val] of Object.entries(process.env)) {
    if (/^(?:ARCBOLT_KEY_|HF_TOKEN$|DEEPSEEK_API_KEY$)/i.test(name) && val?.length >= 6)
      text = text.replaceAll(val, '[hidden]')
  }
  return text.length > limit ? '…' + text.slice(1 - limit) : text
}

// Only search absolute PATH entries. In particular, don't resolve an agent from the project.
const executables = new Map()
export function program(name) {
  if (name === 'node') return process.execPath
  const key = name + '\0' + process.env.PATH
  const cached = executables.get(key)
  if (cached?.expires > Date.now()) return cached.value
  const value = findProgram(name)
  if (executables.size > 128) executables.clear()
  executables.set(key, { value, expires: Date.now() + 5000 })
  return value
}
function findProgram(name) {
  if (isAbsolute(name)) return which.sync(name, { nothrow: true })
  const separator = win ? ';' : ':'
  const path = (process.env.PATH || '')
    .split(separator)
    .filter((p) => isAbsolute(p))
    .join(separator)
  if (win) {
    for (const folder of path.split(separator)) {
      if (!folder) continue
      const exe = which.sync(join(folder, name), { nothrow: true, pathExt: '.EXE;.CMD;.BAT;.COM' })
      if (exe) return exe
    }
    return null
  }
  return which.sync(name, { nothrow: true, path })
}

export function childEnvironment(kind) {
  const env = {}
  for (const [key, val] of Object.entries(process.env)) {
    if (/^GIT_|^ARCBOLT_/i.test(key)) continue
    if (kind !== 'agent' && /TOKEN|SECRET|PASSWORD|API_KEY|ACCESS_KEY|SSH_AUTH|^CODEX_|^CLAUDE_/i.test(key))
      continue
    env[key] = val
  }
  env.GIT_TERMINAL_PROMPT = '0'
  env.GCM_INTERACTIVE = 'never'
  env.NO_COLOR = '1'
  if (kind === 'check') env.CI = '1'
  return env
}

export function launch(name, args, { cwd, kind, env = {} }) {
  const path = program(name)
  ensure(path, `Missing executable: ` + name)
  return spawn(path, args, {
    cwd,
    windowsHide: true,
    detached: !win,
    env: { ...childEnvironment(kind), ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: false,
  })
}

export function terminate(proc) {
  if (!proc?.pid || proc.exitCode != null || proc.signalCode) return
  if (win) {
    const taskkill = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe')
    const killer = nativeSpawn(taskkill, ['/pid', String(proc.pid), '/T', '/F'], {
      windowsHide: true,
      stdio: 'ignore',
    })
    killer.on('error', () => proc.kill())
    killer.on('exit', (code) => {
      if (code && proc.exitCode == null) proc.kill()
    })
  } else {
    try {
      process.kill(-proc.pid, 'SIGTERM')
    } catch {
      proc.kill()
    }
    setTimeout(() => {
      if (proc.exitCode == null && !proc.signalCode) {
        try {
          process.kill(-proc.pid, 'SIGKILL')
        } catch {}
      }
    }, 1500).unref()
  }
}

export async function execute(name, args, options = {}) {
  const { signal, onLine, input, timeout = 60000, max = 1024 * 1024, strict = false } = options
  signal?.throwIfAborted()
  const proc = launch(name, args, options)
  let failure
  const stop = (reason) => {
    if (!failure) {
      failure = reason
      terminate(proc)
    }
  }
  const abort = () => stop(signal.reason)
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => stop(new Error('Timeout after ' + Math.ceil(timeout / 1000) + 's')), timeout)
  const out = { stdout: '', stderr: '' }
  for (const type of ['stdout', 'stderr']) {
    const stream = proc[type]
    const decoder = new StringDecoder('utf8')
    let fragment = ''
    const emit = (data) => {
      if (!onLine || failure) return
      try {
        onLine(data, type)
      } catch (err) {
        stop(err)
      }
    }
    stream.on('data', (chunk) => {
      const text = decoder.write(chunk)
      out[type] += text
      if (out[type].length > max) {
        if (strict) stop(new Error('Output too large for review. Narrow the change and try again.'))
        out[type] = out[type].slice(-max)
      }
      if (onLine) {
        const parts = (fragment + text).split(/\r?\n/)
        fragment = parts.pop().slice(-2000000)
        for (const line of parts) if (line) emit(line)
      }
    })
    stream.on('end', () => {
      fragment += decoder.end()
      if (fragment) emit(fragment)
    })
  }
  proc.stdin.on('error', () => {})
  const closed = new Promise((resolve, reject) => {
    proc.once('error', reject)
    proc.once('close', (code) => resolve(code ?? -1))
  })
  proc.stdin.end(input ?? '')
  try {
    const code = await closed
    if (failure) throw failure
    return { code, ...out }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

// Verification is an explicit local user action. There is no shell expansion.
// Accept quoted paths on Windows, or a JSON argv array for unusual commands.
export function commandParts(value) {
  const line = field(value, 2000, true)
  let parts = []
  if (line.startsWith('[')) {
    parts = JSON.parse(line)
    ensure(
      Array.isArray(parts) && parts.every((x) => typeof x === 'string' && !x.includes('\0')),
      'Expected a JSON argument list',
    )
  } else {
    ensure(!/[\r\n]/.test(line), 'One command per line')
    let quote = '',
      word = ''
    for (const c of line) {
      if (quote) {
        if (c === quote) quote = ''
        else word += c
      } else if (c === '"' || c === "'") quote = c
      else if (/\s/.test(c)) {
        if (word) parts.push(word)
        word = ''
      } else {
        ensure(!/[|&;<>]/.test(c), 'Use one executable per line. Shell operators are not supported.')
        word += c
      }
    }
    ensure(!quote, 'Unclosed quote')
    if (word) parts.push(word)
  }
  ensure(
    parts[0] && (isAbsolute(parts[0]) || /^[\w.+-]+$/.test(parts[0])),
    'Specify an executable on PATH or an absolute path',
  )
  return parts
}

export function commands(value) {
  const items = field(value, 6000)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  ensure(items.length <= 6, 'At most six commands')
  for (const entry of items) commandParts(entry)
  return items
}
