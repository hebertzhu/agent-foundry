import { meterSummary } from './code-usage.mjs'
import { pauseJournal } from './request-pauses.mjs'
import { RequestQueue, requestOptions } from './request-queue.mjs'
import { projectStamp } from './intake.mjs'
import { planHandoff, selectedLessons } from './brief.mjs'
import { snapshot } from './git.mjs'
import { receipt, classify } from './routing.mjs'
import { generate } from './connections.mjs'
import { Jobs } from './jobs.mjs'
import { Library, Methods } from './library.mjs'
import { sameEndpoint, hasTemporary, forgetSecret, prepareSecret } from './connections.mjs'
import { randomUUID, createHash } from 'node:crypto'
import { join, isAbsolute, matchesGlob, dirname, basename } from 'node:path'
import { realpath, readFile, writeFile, rm, stat, readdir } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { selectedSkills } from './context.mjs'
import { Harness } from './harness.mjs'
import { active, atomic, now } from './store.mjs'
import {
  allowedPath,
  applyPatch,
  fileIn,
  filesIn,
  git,
  inside,
  projectInfo,
  writeRestriction,
} from './git.mjs'
import { available, canRetryHigh, profileData } from './agents.mjs'
import { clean, commands, ensure, field, integer, program } from './process.mjs'

function shortTitle(goal) {
  const line = goal.split('\n', 1)[0]
  if (line.length <= 84) return line
  const words = line.split(/(?:[.!?]\s|[。！？])/u, 1)[0]
  if (words.length >= 10 && words.length <= 84) return words
  const start = [...line].slice(0, 81).join('')
  return (start.lastIndexOf(' ') >= 55 ? start.slice(0, start.lastIndexOf(' ')) : start) + '…'
}

function patterns(value, allow = false) {
  const list = field(value, 1500)
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  ensure(list.length <= 20, 'Use at most 20 path rules / 路径规则最多 20 条')
  for (const p of list) {
    ensure(p.length < 180 && !isAbsolute(p) && !p.includes('..'), 'Expected relative globs')
    if (allow)
      ensure(
        !/^[!#]|[\\:\x00-\x1f]|^\.\/|\/$|\/\//.test(p),
        'Use a relative pattern like src/** or src/**/*.py / 请用相对路径规则，例如 src/** 或 src/**/*.py',
      )
    matchesGlob('example', p)
  }
  return list
}

function checkScope(focus, rules) {
  for (const path of focus) {
    const reason = writeRestriction(path, rules)
    ensure(!reason, reason + ': ' + path)
  }
}

function focusFiles(value) {
  const files = field(value, 1200)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  ensure(files.length <= 5 && files.every(allowedPath), 'Select up to five project files')
  return [...new Set(files)]
}

function getProfile(profiles, id) {
  const profile = profiles.find((p) => p.id === id)
  ensure(profile, 'Unknown agent profile')
  ensure(available(profile), 'Missing command or environment variable for ' + profile.name)
  return profile
}

export class Workbench extends Harness {
  requests = new RequestQueue(this.config.requests, () => this.notify(), pauseJournal(this.home))
  probes = new Map()
  routeRevision = randomUUID()

  checkRoutes(revision) {
    ensure(
      revision === this.routeRevision,
      'Connections changed. Reopen the form and confirm destinations. / 连接已改变，请重新打开表单并核对发送目标。',
    )
  }

  locks = new Set()
  accepting = new Set()
  purging = new Set()

  docs = new Library(this.home)
  methods = new Methods(this.home)
  workflows = new Jobs(this)

  async close() {
    this.requests.close()
    await this.workflows.close()
    await super.close()
    for (const p of this.config.profiles) forgetSecret(p.id)
  }
  state() {
    return {
      home: this.home,
      routeRevision: this.routeRevision,
      recovered: !!this.settingsError,
      damaged: this.badRuns,
      parallel: this.config.parallel,
      requests: this.requests.state,
      projects: this.config.projects,
      git: !!program('git'),
      profiles: this.profiles().map((p) => ({
        ...p,
        route: receipt(p),
        probe: this.probes.get(p.id),
        restriction: this.requests.restriction(p),
        available: available(p),
        canRetryHigh: canRetryHigh(p),
        temporary: hasTemporary(p),
      })),
      runs: [...this.runs.values()].sort((a, b) => b.createdAt - a.createdAt).map((r) => this.brief(r)),
    }
  }

  async project(data) {
    const info = await projectInfo(data.root)
    ensure(
      !inside(this.runRoot, info.root) && !inside(info.root, this.home),
      'Keep Arcbolt data outside the project',
    )
    const existing = this.config.projects.find((p) => p.root === info.root)
    ensure(!this.purging.has(existing?.id), 'Cleanup in progress')
    const item = {
      ...info,
      name: existing?.practice ? existing.name : info.name,
      id: existing?.id || randomUUID(),
      verify: commands(data.verify ?? existing?.verify.join('\n')),
      setup: commands(data.setup ?? existing?.setup.join('\n')),
      protect: patterns(data.protect ?? existing?.protect.join('\n')),
      instructions: field(data.instructions ?? existing?.instructions, 4000),
      defaults: existing?.defaults || {},
    }
    if (existing) Object.assign(existing, item)
    else this.config.projects.push(item)
    this.persist()
    return existing || item
  }

  forget(id) {
    ensure(![...this.runs.values()].some((r) => r.projectId === id), 'Remove the project’s runs first')
    this.config.projects = this.config.projects.filter((p) => p.id !== id)
    this.persist()
  }

  async purge(id) {
    const project = this.config.projects.find((p) => p.id === id)
    ensure(
      project?.managedBase && (project.practice || project.example),
      'Only Arcbolt examples and practice projects can be cleared',
    )
    ensure(!this.purging.has(id), 'Cleanup in progress')
    const runs = [...this.runs.values()].filter((r) => r.projectId === id)
    ensure(
      runs.every((r) => !active.has(r.status) && !r.appliedHash && !this.locks.has(r.id)),
      'Stop runs and undo applied patches first',
    )
    this.purging.add(id)
    try {
      const { root } = project
      const dir = project.practice ? dirname(root) : root
      const parent = join(this.home, project.practice ? 'practice' : 'examples')
      const pattern = project.practice ? /^[a-z-]+-[a-f0-9-]{36}$/ : /^tickets-[a-f0-9]{8}$/
      ensure(
        dirname(dir) === parent &&
          pattern.test(basename(dir)) &&
          (await realpath(dir)) === dir &&
          (await realpath(root)) === root,
        'Unexpected project location',
      )
      ensure(
        !this.config.projects.some((p) => p.id !== id && inside(dir, p.root)),
        'Another project is registered inside this one',
      )
      if (project.practice) {
        ensure(
          basename(root) === 'base' && (await readdir(dir)).sort().join(',') === 'base,verification',
          'Unexpected practice files',
        )
      }
      const info = await projectInfo(root)
      ensure(
        info.root === root && info.head === project.managedBase && !info.dirty,
        'Original project changed. Keep your files and remove the project manually.',
      )
      const extra = await git(root, ['ls-files', '--others', '-z'])
      const refs = await git(root, ['for-each-ref', '--format=%(objectname)'])
      ensure(
        !extra &&
          !refs
            .trim()
            .split('\n')
            .some((hash) => hash && hash !== project.managedBase),
        'The project contains extra files or branches',
      )
      for (const run of runs) {
        const folder = this.folder(run)
        ensure(inside(this.runRoot, folder) && (await realpath(folder)) === folder, 'Run folder changed')
      }
      for (const run of runs) {
        await rm(this.folder(run), { recursive: true, force: true, maxRetries: 2 })
        this.runs.delete(run.id)
      }
      await rm(dir, { recursive: true, force: true, maxRetries: 2 })
      this.forget(id)
    } finally {
      this.purging.delete(id)
    }
  }

  async connectionRequest(p, data, fn, probe = false) {
    const saved = this.config.profiles.find((x) => x.id === p.id)
    const target =
      saved &&
      !data.secret &&
      !data.clearSecret &&
      sameEndpoint(saved, p) &&
      p.key === saved.key &&
      saved.magpie === p.magpie
        ? { ...p, binding: saved.binding }
        : { ...p, id: '' }
    return this.requests.call(target, AbortSignal.timeout(900000), fn, {
      probe,
      confirm: () => {
        if (data.id) this.checkRoutes(data.routeRevision)
      },
    })
  }

  async probe(p, data) {
    const saved = this.config.profiles.find((x) => x.id === data.id)
    const comparable =
      saved &&
      !data.secret &&
      !(data.clearSecret && hasTemporary(saved)) &&
      sameEndpoint(saved, p) &&
      saved.key === p.key &&
      saved.model === p.model &&
      saved.magpie === p.magpie
    const start = Date.now()
    const record = (observation) => {
      if (comparable && this.config.profiles.includes(saved)) {
        this.probes.set(saved.id, { at: Date.now(), ms: Date.now() - start, ...observation })
        this.notify()
      }
    }
    try {
      const r = await this.connectionRequest(
        p,
        data,
        async (signal) => {
          const result = await generate(
            p,
            'Reply with the single word OK.',
            AbortSignal.any([signal, AbortSignal.timeout(45000)]),
            500,
            data.secret,
          )
          ensure(result.text?.trim() && !result.clipped, 'The provider did not complete the test reply.')
          return result
        },
        Boolean(comparable),
      )
      record({ ok: true, reported: r.reported })
      return { ms: Date.now() - start, usage: r.usage, reported: r.reported }
    } catch (e) {
      if (!e.notSent) record({ ok: false, issue: classify(e) })
      throw e
    }
  }

  settingsUpdate(fields, afterWrite) {
    const next = { ...this.config, ...fields }
    atomic(this.settings, JSON.stringify(next))
    this.config = next
    afterWrite?.()
    this.notify()
  }

  profile(data) {
    ensure(!this.workflows.uses(data.id), 'In use by a workflow')
    const current = this.config.profiles.find((p) => p.id === data.id)
    ensure(!data.id || current, 'Built-in profiles are read-only. Create a copy.')
    ensure(
      !current ||
        ![...this.runs.values()].some(
          (r) => active.has(r.status) && [r.profile, r.fallback, r.next?.profile].includes(current.id),
        ),
      'Profile in use',
    )
    ensure(!data.secret || !data.key, 'Use either a session key or an environment variable')
    const item = profileData(data.secret ? { ...data, sessionOnly: true } : data, current?.id || randomUUID())
    const clear = data.clearSecret || item.key || !sameEndpoint(current, item)
    const saveSecret = data.secret
      ? prepareSecret(item, data.secret)
      : clear
        ? () => forgetSecret(item.id)
        : null
    const identityChanged =
      !current ||
      data.secret ||
      data.clearSecret ||
      current.key !== item.key ||
      current.sessionOnly !== item.sessionOnly ||
      current.magpie !== item.magpie ||
      !sameEndpoint(current, item)
    item.binding = identityChanged ? randomUUID() : current.binding
    const profiles = current
      ? this.config.profiles.map((p) => (p === current ? item : p))
      : [...this.config.profiles, item]
    this.settingsUpdate({ profiles }, () => {
      saveSecret?.()
      if (identityChanged) this.requests.forget(current)
      this.routeRevision = randomUUID()
      if (identityChanged || current?.model !== item.model) this.probes.delete(item.id)
    })
    return item
  }

  removeProfile(id) {
    ensure(!this.workflows.uses(id), 'In use by a workflow')
    ensure(
      ![...this.runs.values()].some(
        (r) => active.has(r.status) && [r.profile, r.fallback, r.next?.profile].includes(id),
      ),
      'Profile in use',
    )
    const previous = this.config.profiles.find((p) => p.id === id)
    const profiles = this.config.profiles.filter((p) => p.id !== id)
    ensure(profiles.length < this.config.profiles.length, 'Connection not found')
    this.settingsUpdate({ profiles, ...(this.config.preferred === id ? { preferred: '' } : {}) }, () => {
      forgetSecret(id)
      this.requests.forget(previous)
      this.routeRevision = randomUUID()
      this.probes.delete(id)
    })
  }

  prefer(id) {
    if (id !== '') {
      const p = getProfile(this.profiles(), id)
      ensure(p.kind !== 'acp', 'Select a document model')
    }
    this.settingsUpdate({ preferred: id })
    return id
  }

  parallel(value, requests) {
    const options = requestOptions({ ...this.config.requests, ...requests })
    this.settingsUpdate({ parallel: integer(value, 1, 4, this.config.parallel), requests: options }, () =>
      this.requests.change(options),
    )
    this.workflows.resize()
    this.pump()
  }

  async create(data, sample = null, record = null, imported = null) {
    const revision = this.routeRevision
    const project = this.config.projects.find((p) => p.id === data.project)
    ensure(project && !this.purging.has(data.project), 'Choose a Git project')
    const info = await projectInfo(project.root)
    ensure(project.root === info.root, 'Project path changed')
    const goal = field(data.goal, 16000, true)
    if (data.skills?.length)
      ensure(
        data.skillRevision === undefined || data.skillRevision === info.head,
        'The project changed. Reopen project skills before starting.',
      )
    const skills = await selectedSkills({ ...project, head: info.head }, data.skills)
    const mode = data.mode === 'plan' ? 'plan' : 'build'
    const group = randomUUID()
    const focus = focusFiles(data.focus)
    const editOnly = patterns(data.editOnly, true)
    ensure(data.existingOnly == null || typeof data.existingOnly === 'boolean', 'Invalid file restriction')
    if (editOnly.length || data.existingOnly) {
      ensure(
        !record && !sample && !imported && mode === 'build',
        'Set edit patterns and file restrictions on new implementation tasks only',
      )
      checkScope(focus, { editOnly, protect: project.protect })
    }
    const list = data.profiles
    ensure(Array.isArray(list) && list.length >= 1 && list.length <= 4, 'Select one to four profiles')
    if (record) ensure(project.practice && record.base === info.head, 'Practice project revision changed')
    const profiles = list.map(
      (id) =>
        (imported && {
          id: 'local-intake',
          name: 'Git · ' + (imported.source.branch || imported.source.name),
        }) ||
        record?.variants.find((p) => p.id === id) ||
        sample?.find((p) => p.id === id) ||
        getProfile(this.profiles(), id),
    )
    const rounds = integer(data.rounds, 1, 6, 2)
    const minutes = integer(data.minutes, 1, 120, 15)
    const fallback = data.fallback ? getProfile(this.profiles(), data.fallback).id : ''
    const verify = data.verify == null ? project.verify : commands(data.verify)
    const reproduce = data.mode === 'repair'
    if (data.checkEarly) {
      ensure(
        data.checkEarly === true && reproduce && profiles.length === 1 && profiles[0].kind === 'gateway',
        'Early checking needs one gateway profile with reproduction. / 提前验收需要选择先复现再修复和单个网关配置。',
      )
    }
    if (data.retryHigh) {
      ensure(
        data.retryHigh === true &&
          !sample &&
          !record &&
          !imported &&
          profiles.length === 1 &&
          canRetryHigh(profiles[0]) &&
          mode === 'build' &&
          !fallback &&
          rounds >= 2 &&
          verify.length,
        'High retry needs one official DeepSeek Chat profile set to off or low, checks and at least two rounds, without another fallback. / 失败后高推理需要一个关闭或低推理的 DeepSeek 官方 Chat 配置、验收命令和至少两轮，不能另选接力代理。',
      )
    }
    if (reproduce) {
      ensure(
        !sample && !imported && !record && !data.seed,
        'Start from the last commit to reproduce a bug. / 请从最近一次提交开始复现。',
      )
      ensure(verify.length, 'A reproduction needs a verification command. / 请填写能复现问题的验收命令。')
    }
    const seed = data.seed && this.get(data.seed)
    let patch = ''
    if (seed) {
      ensure(
        seed.base === info.head && seed.projectId === project.id && !active.has(seed.status),
        'Choose a finished checkpoint on this commit',
      )
      patch = await this.patch(seed, data.hash)
    }
    // Do not yield between the last destination check and registering the active runs.
    if (imported)
      ensure(
        info.head === imported.target.head &&
          info.root === imported.target.root &&
          info.dirty === imported.target.dirty &&
          info.branch === imported.target.branch &&
          projectStamp(project) === imported.stamp,
        'Project changed. Preview again. / 项目已变化，请重新预览。',
      )
    if (!sample && !record && !imported) this.checkRoutes(revision)
    const lessons = selectedLessons(project, data.lessons)
    ensure(
      this.config.projects.includes(project) && !this.purging.has(project.id),
      'Project changed. Reopen it.',
    )
    const runs = []
    for (const [index, agent] of profiles.entries()) {
      const run = {
        id: randomUUID(),
        group,
        projectId: project.id,
        root: project.root,
        base: info.head,
        branch: info.branch,
        practice: project.practice,
        ...(editOnly.length ? { editOnly: [...editOnly] } : {}),
        ...(data.existingOnly ? { existingOnly: true } : {}),
        focus,
        title: field(data.title, 100) || shortTitle(goal),
        goal,
        profile: agent.id,
        agent: agent.name,
        fallback,
        mode,
        ...(reproduce ? { reproduce: true } : {}),
        ...(data.checkEarly ? { checkEarly: true } : {}),
        ...(data.retryHigh ? { retryHigh: true } : {}),
        rounds,
        minutes,
        round: 0,
        setup: imported ? imported.setup : record ? [] : [...project.setup],
        verify: [...verify],
        protect: record ? [] : [...project.protect],
        instructions: [project.instructions, skills].filter(Boolean).join('\n\n'),
        skills: data.skills || [],
        lessons,
        createdAt: now(),
        elapsed: 0,
        usage: { input: 0, output: 0, cached: 0 },
        status: 'queued',
        messages: [],
        history: [],
        events: [],
        checks: [],
        change: null,
        lane: index + 1,
        ...(sample ? { sample: agent } : {}),
      }
      mkdirSync(this.folder(run), { mode: 0o700 })
      if (imported) {
        run.intake = {
          branch: imported.source.branch,
          name: imported.source.name,
          hash: imported.hash,
          count: imported.selected.length,
        }
        run.seed = 'intake'
        atomic(join(this.folder(run), 'seed.patch'), imported.patch)
      }
      if (record) {
        run.replay = { id: agent.id, task: project.practice }
        if (agent.patch) {
          run.seed = 'replay'
          atomic(join(this.folder(run), 'seed.patch'), agent.patch)
        }
      }
      if (seed) {
        if (patch) {
          run.seed = seed.id
          atomic(join(this.folder(run), 'seed.patch'), patch)
        }
        run.messages.push({ role: 'Previous goal', text: seed.goal.slice(0, 1800) })
      }
      if (info.dirty && !imported) this.event(run, 'notice', 'Only the last commit is included')
      runs.push(run)
    }
    ensure(this.config.projects.includes(project) && !this.purging.has(project.id), 'Project was removed')
    Object.assign(project, info, { name: project.practice ? project.name : info.name })
    if (!sample && !record && !imported) project.defaults = { profiles: list, fallback, rounds, minutes }
    this.persist()
    for (const run of runs) {
      this.runs.set(run.id, run)
      this.schedule(run, record || imported ? 'verify' : 'build')
    }
    return runs
  }

  async locked(run, fn) {
    ensure(
      !this.purging.has(run.projectId) && !this.locks.has(run.id) && !active.has(run.status),
      'Wait for this candidate to finish',
    )
    this.locks.add(run.id)
    try {
      return await fn()
    } finally {
      this.locks.delete(run.id)
    }
  }

  enqueue(run, data) {
    ensure(
      !run.sample && active.has(run.status) && run.action === 'build' && run.status !== 'stopping',
      'No active agent',
    )
    if (data.cancel) delete run.next
    else {
      const profile = getProfile(this.profiles(), data.profile || run.profile)
      run.next = { profile: profile.id, note: field(data.note, 8000, true), name: profile.name }
    }
    this.persist(run)
  }

  async prepareCopy(run) {
    return this.locked(run, async () => {
      ensure(!run.appliedHash && !run.sample && !run.prepared, 'This copy is already prepared or read-only')
      this.schedule(run, 'prepare')
      return run.id
    })
  }

  async resume(run, data, verifyOnly = false, preview = false) {
    return this.locked(run, async () => {
      ensure(!run.appliedHash, 'Undo the applied patch or start a new candidate')
      const focus = data.focus == null ? run.focus || [] : focusFiles(data.focus)
      if (run.editOnly?.length) checkScope(focus, run)
      const verify = data.verify == null ? run.verify : commands(data.verify)
      ensure(!this.closing && !this.jobs.has(run.id), 'This candidate is busy')
      const checksChanged = run.baseline && JSON.stringify(verify) !== JSON.stringify(run.verify)
      if (verifyOnly) {
        ensure(verify.length && run.mode !== 'plan', 'Provide a verification command')
        if (data.hash != null)
          ensure(
            data.hash === (run.change?.hash || '') && data.round === run.round,
            'This copy has changed. Reopen the check. / 副本已变化，请重新打开验收。',
          )
        if (checksChanged) run.baseline.changed = true
        Object.assign(run, { focus, verify })
        this.schedule(run, 'verify')
        return run.id
      }
      ensure(!run.sample, 'Start a new sample pair')
      const agent = getProfile(this.profiles(), data.profile ?? run.profile)
      const fallback = data.fallback ? getProfile(this.profiles(), data.fallback) : null
      const rounds = integer(data.rounds, 1, 6, run.rounds)
      const project = this.config.projects.find((p) => p.id === run.projectId)
      const desired = {
        focus,
        verify,
        profile: agent.id,
        agent: agent.name,
        fallback: rounds > 1 && fallback && fallback.id !== agent.id ? fallback.id : '',
        rounds,
        mode: 'build',
        lessons: selectedLessons(project, data.lessons),
      }
      this.checkRoutes(data.routeRevision)
      const packet = await planHandoff(this, run, data, desired, agent, fallback)
      this.checkRoutes(data.routeRevision)
      ensure(this.config.projects.includes(project), 'Project notes changed / 请重新核对项目经验')
      if (preview) return packet.public
      ensure(
        packet.public.ticket === data.ticket,
        'Preview this handoff again. / 交接内容已变化，请重新预览。',
      )
      ensure(!this.closing && !this.jobs.has(run.id), 'This candidate is busy')
      // Nothing above this line writes to the run. Keep the initial source and prompt in memory only.
      const { note, dispatch } = packet
      const scope = randomUUID()
      if (checksChanged) run.baseline.changed = true
      Object.assign(run, desired, { scope, scopeStart: run.round })
      delete run.retryHigh
      delete run.replay
      delete run.feedback
      if (note) {
        run.messages.push({ role: 'user', text: note, scope })
        delete run.undelivered
      }
      this.event(run, 'user', note || agent.name)
      this.schedule(run, 'build', dispatch)
      return run.id
    })
  }

  async remember(run, data) {
    return this.locked(run, async () => {
      const hash = run.change?.hash
      ensure(
        !run.replay &&
          !run.sample &&
          hash &&
          data.hash === hash &&
          run.verified === hash &&
          ['passed', 'applied', 'archived'].includes(run.status),
        'Select a verified change / 请选择已验收的改动',
      )
      const text = clean(field(data.text, 800, true), 800).trim()
      ensure(text, 'Enter a project note / 请填写项目经验')
      ensure(
        (await snapshot(this.workspace(run), run.base)).hash === hash,
        'Recheck this copy / 请重新验收副本',
      )
      const item = {
        id: randomUUID(),
        source: run.id,
        title: run.title,
        hash,
        base: run.base,
        round: run.round,
        text,
      }
      this.updateLessons(run.projectId, (notes) => {
        ensure(notes.length < 32, 'Remove an old note first / 请先移除不再使用的经验')
        ensure(!notes.some((n) => n.text === text), 'Already saved / 已保存这条经验')
        return [item, ...notes]
      })
      return item
    })
  }

  updateLessons(id, fn) {
    const project = this.config.projects.find((p) => p.id === id)
    ensure(project && !this.purging.has(id), 'Choose a project')
    const notes = fn(project.lessons || [])
    this.settingsUpdate({
      projects: this.config.projects.map((p) => (p === project ? { ...project, lessons: notes } : p)),
    })
  }

  async adopt(run, data, reverse = false) {
    return this.locked(run, async () => {
      ensure(!this.accepting.has(run.root), 'Another patch operation is in progress')
      this.accepting.add(run.root)
      try {
        ensure(
          run.change?.files.length && data.hash === run.change.hash,
          'The reviewed change is out of date',
        )
        if (!reverse) {
          ensure(
            run.status === 'passed' && run.verified === data.hash,
            'Verify this exact patch before applying',
          )
          const fresh = await this.capture(run)
          if (fresh.hash !== data.hash) {
            this.status(run, 'unverified')
            throw new Error('Candidate changed. Review it and run the checks again.')
          }
        }
        run.appliedHash = await applyPatch(
          run,
          await this.patch(run, data.hash),
          join(this.folder(run), 'undo.json'),
          reverse,
        )
        this.event(run, reverse ? 'undo' : 'adopt', run.change.files.map((f) => f.path).join(', '))
        this.status(run, reverse ? 'passed' : 'applied')
        return run.id
      } finally {
        this.accepting.delete(run.root)
      }
    })
  }

  async browse(run, search = '') {
    ensure(run.ready, 'Waiting for the checkout')
    const q = field(search, 180).toLowerCase()
    const names = (await filesIn(this.workspace(run))).filter((name) => name.toLowerCase().includes(q))
    return { total: names.length, paths: names.slice(0, 250) }
  }

  async read(run, name) {
    const full = await fileIn(this.workspace(run), name)
    ensure((await stat(full)).size <= 600000, 'File exceeds the editor limit')
    const text = await readFile(full, 'utf8')
    ensure(!text.includes('\0') && !text.includes('\ufffd'), 'The editor supports UTF-8 text')
    return {
      name,
      text,
      hash: createHash('sha256').update(text).digest('hex'),
      restriction: writeRestriction(name, run),
    }
  }

  async edit(run, data) {
    return this.locked(run, async () => {
      ensure(!run.appliedHash && run.mode !== 'plan' && !run.sample, 'This candidate is read-only')
      ensure(
        typeof data.text === 'string' && data.text.length < 600000 && !data.text.includes('\0'),
        'Invalid file content',
      )
      const reason = writeRestriction(data.name, run)
      ensure(!reason, reason + ': ' + data.name)
      const original = await this.read(run, data.name)
      ensure(original.hash === data.hash, 'File changed on disk. Reopen it.')
      let text = data.text
      if (original.text.includes('\r\n')) text = text.replace(/\r?\n/g, '\r\n')
      await writeFile(await fileIn(this.workspace(run), data.name), text)
      delete run.replay
      run.verified = null
      this.event(run, 'edit', data.name)
      this.status(run, 'unverified')
      await this.capture(run)
      this.persist(run)
    })
  }

  async remove(run) {
    return this.locked(run, async () => {
      ensure(!run.appliedHash, 'Undo the patch first or archive it after committing')
      const folder = this.folder(run)
      ensure((await realpath(folder)) === folder && inside(this.runRoot, folder), 'Run folder changed')
      await rm(folder, { recursive: true, force: true, maxRetries: 2 })
      this.runs.delete(run.id)
      this.notify(run.id)
    })
  }

  async archive(run) {
    return this.locked(run, async () => {
      ensure(
        run.appliedHash && (await projectInfo(run.root)).head !== run.base,
        'Commit the adopted change first',
      )
      run.appliedHash = null
      await rm(join(this.folder(run), 'undo.json'), { force: true })
      this.status(run, 'archived')
    })
  }

  report(run) {
    return {
      id: run.id,
      replay: run.replay,
      baseline: run.baseline,
      ...(run.retryHigh ? { retryHigh: true } : {}),
      ...(run.checkEarly ? { checkEarly: true, earlyResult: run.earlyResult } : {}),
      ...(run.editOnly?.length ? { editOnly: run.editOnly } : {}),
      ...(run.existingOnly ? { existingOnly: true } : {}),
      title: run.title,
      base: run.base,
      status: run.status,
      agent: run.agent,
      elapsedMs: run.elapsed,
      usage: run.usage,
      metering: meterSummary(run),
      meters: run.meters,
      history: run.history,
      files: run.change?.files,
      patchId: run.change?.hash,
      verified: run.verified || null,
      checks: run.checks.map(({ code, kind, duration, round, counts, comparison, rejection, early }) => ({
        ...(early ? { early: true } : {}),
        ...(rejection ? { rejection } : {}),
        ...(comparison
          ? {
              comparison: Object.fromEntries(
                Object.entries(comparison).map(([key, names]) => [key, names.length]),
              ),
            }
          : {}),
        code,
        kind,
        duration,
        round,
        counts,
      })),
      error: run.error ? clean(run.error, 800) : undefined,
    }
  }
}
