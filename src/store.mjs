import { meterSummary, validMeters } from './code-usage.mjs'
import { requestOptions } from './request-queue.mjs'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { ensure, clean } from './process.mjs'
import { defaults, profileData } from './agents.mjs'

export const active = new Set(['queued', 'preparing', 'running', 'checking', 'waiting', 'stopping'])
export const now = () => Date.now()
export const identifier = /^[a-f0-9-]{36}$/

export function atomic(path, value) {
  writeFileSync(path + '.new', value, { mode: 0o600 })
  renameSync(path + '.new', path)
}

function read(path, fallback) {
  if (!existsSync(path)) return fallback
  return JSON.parse(readFileSync(path, 'utf8'))
}

function readSettings(path) {
  const value = read(path, { projects: [], profiles: [], parallel: 2 })
  ensure(
    Array.isArray(value?.profiles) &&
      Array.isArray(value.projects) &&
      Number.isInteger(value.parallel) &&
      value.parallel >= 1 &&
      value.parallel <= 4 &&
      (value.tools == null || Array.isArray(value.tools)),
    'Invalid settings',
  )
  if (value.requests != null) requestOptions(value.requests)
  for (const p of value.profiles) {
    ensure(identifier.test(p?.id), 'Invalid connection')
    profileData(p, p.id)
  }
  for (const p of value.projects)
    ensure(
      identifier.test(p?.id) &&
        typeof p.root === 'string' &&
        typeof p.name === 'string' &&
        [p.verify, p.setup, p.protect].every(Array.isArray),
      'Invalid project',
    )
  for (const tool of value.tools || [])
    ensure(identifier.test(tool?.id) && typeof tool.name === 'string', 'Invalid tool')
  return value
}

export function homePath() {
  return resolve(
    process.env.ARCBOLT_HOME ||
      join(
        process.env.XDG_STATE_HOME || process.env.LOCALAPPDATA || join(homedir(), '.local', 'state'),
        'arcbolt',
      ),
  )
}

function lock(path) {
  const filename = join(path, 'instance.lock')
  if (existsSync(filename)) {
    let live = true
    const pid = Number(readFileSync(filename, 'utf8'))
    if (!Number.isSafeInteger(pid) || pid <= 0) live = false
    else
      try {
        process.kill(pid, 0)
      } catch (err) {
        live = err.code !== 'ESRCH'
      }
    ensure(!live, 'This workspace is already open. Return to the running process or set ARCBOLT_HOME.')
    rmSync(filename, { force: true })
  }
  writeFileSync(filename, '' + process.pid, { flag: 'wx', mode: 0o600 })
  const release = () => {
    if (existsSync(filename) && readFileSync(filename, 'utf8') === '' + process.pid) rmSync(filename)
    process.off('exit', release)
  }
  process.once('exit', release)
  return release
}

export class Store {
  constructor(location = homePath()) {
    mkdirSync(location, { recursive: true, mode: 0o700 })
    this.home = realpathSync.native(location)
    this.release = lock(this.home)
    this.listeners = new Set()
    this.settings = join(this.home, 'settings.json')
    try {
      this.config = readSettings(this.settings)
    } catch (e) {
      // Never save over the unreadable file. Permissions / I/O failures must stay visible.
      if (e.code) {
        this.release()
        throw e
      }
      this.settingsError = true
      this.settings = join(this.home, 'settings.recovered.json')
      try {
        this.config = readSettings(this.settings)
      } catch {
        this.release()
        throw Error(
          'Check settings.json and settings.recovered.json or use a new ARCBOLT_HOME. / 请检查两份设置文件或指定新的 ARCBOLT_HOME。',
        )
      }
    }
    this.badRuns = 0
    this.runs = new Map()
    this.runRoot = join(this.home, 'runs')
    mkdirSync(this.runRoot, { recursive: true, mode: 0o700 })
    for (const entry of readdirSync(this.runRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || !identifier.test(entry.name)) continue
      let run
      try {
        run = read(join(this.runRoot, entry.name, 'run.json'))
        ensure(
          run?.id === entry.name &&
            typeof run.title === 'string' &&
            typeof run.status === 'string' &&
            [run.checks, run.events, run.messages, run.history].every(Array.isArray) &&
            validMeters(run.meters) &&
            (!run.change || Array.isArray(run.change.files)),
          'Invalid run',
        )
        if (run.baseline?.status === 'checking') run.baseline.status = 'interrupted'
        this.brief(run)
      } catch {
        this.badRuns++
        continue
      }
      this.runs.set(run.id, run)
      if (active.has(run.status)) {
        run.status = 'interrupted'
        run.error = 'The last process ended. Inspect the candidate and continue when ready.'
        run.finishedAt = now()
        delete run.approval
        delete run.draft
        this.persist(run)
      }
    }
  }
  folder(run) {
    ensure(identifier.test(run.id), 'Invalid run ID')
    return join(this.runRoot, run.id)
  }
  workspace(run) {
    return join(this.folder(run), 'project')
  }
  profiles() {
    return [...defaults, ...this.config.profiles]
  }
  get(id) {
    const run = this.runs.get(id)
    ensure(run, 'Run not found')
    return run
  }
  notify(id) {
    for (const callback of this.listeners) callback(id)
  }
  persist(run) {
    if (!run) atomic(this.settings, JSON.stringify(this.config))
    else {
      run.updatedAt = now()
      atomic(join(this.folder(run), 'run.json'), JSON.stringify(run))
    }
    this.notify(run?.id)
  }
  event(run, type, text) {
    if (type === 'draft') {
      run.draft = clean(text)
    } else {
      if (type === 'message') {
        delete run.draft
        run.answer = clean(text, 12000)
      }
      run.events.push({
        at: now(),
        type,
        text: clean(text, type === 'message' ? 12000 : 3000),
        round: run.round,
      })
      while (run.events.length > 240) run.events.shift()
    }
    this.notify(run.id)
  }
  status(run, status) {
    run.status = status
    this.persist(run)
  }
  brief(run) {
    const {
      events,
      meters,
      draft,
      checks,
      answer,
      messages,
      history,
      setup,
      change,
      instructions,
      verify,
      protect,
      focus,
      feedback,
      next,
      undelivered,
      lineNotes,
      lessons,
      scope,
      scopeStart,
      ...rest
    } = run
    const verifiedEarly =
      run.earlyResult?.status === 'passed' &&
      run.earlyResult.hash === run.verified &&
      run.verified === change?.hash
    const last = checks.findLast((c) => c.kind === 'check' && (!c.early || verifiedEarly))
    const sampleChecks =
      run.sample && last?.round === run.round
        ? last.output.split(/\r?\n/).filter((l) => /^(PASS|FAIL) /.test(l))
        : []
    const sampleCounts =
      sampleChecks.length === 3
        ? {
            passed: sampleChecks.filter((l) => l.startsWith('PASS')).length,
            failed: sampleChecks.filter((l) => l.startsWith('FAIL')).length,
          }
        : null
    return {
      ...rest,
      metering: meterSummary(run),
      overview: {
        method: run.meters?.at(-1)?.model || '',
        check:
          last?.round === run.round
            ? { duration: last.duration, code: last.code, rejected: !!last.rejection, early: !!last.early }
            : null,
        checks: verify?.length || 0,
        baseline: run.baseline?.status || '',
        paths: (change?.files || []).slice(0, 6).map((f) => f.path),
        message: (run.error || run.warning || draft || answer || events.at(-1)?.text || '').slice(0, 560),
      },
      counts: sampleCounts || (last?.round === run.round ? last?.counts : undefined),
      change: change && {
        hash: change.hash,
        added: change.added,
        removed: change.removed,
        count: change.files.length,
      },
      latest: events.at(-1)?.text?.slice(0, 140) || '',
    }
  }
}
