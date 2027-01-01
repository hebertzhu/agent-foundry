import { createHash } from 'node:crypto'
import { isAbsolute, parse } from 'node:path'
import { pathToFileURL } from 'node:url'
import { formatDiffExcerpt } from './excerpt.mjs'
import { firstRequest, outputLimit } from './gateway.mjs'
import { snapshot } from './git.mjs'
import { clean, ensure, field, integer } from './process.mjs'
import { lineNotes } from './review.mjs'
import { receipt } from './routing.mjs'

const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const stale = 'The handoff changed. Review it again. / 交接内容已变化，请重新预览。'
const changed = 'The copy has changed. Check the current files again. / 副本已变化，请重新检查当前文件。'

// Coordinates on both sides are needed even when the selection contains only deletions.
// Limit the picker, never silently shorten a selected line or include a neighbouring hunk.
export function snippets(patch, files) {
  const parts = []
  let file = -1,
    rows = [],
    oldPos = 0,
    newPos = 0,
    reading = false,
    bytes = 0,
    omitted = false
  function flush() {
    if (rows.some((r) => r.change !== 'context')) {
      const name = files[file]?.path
      if (name && rows.length <= 240 && parts.length < 60 && bytes <= 100000) {
        const lines = rows.map((x) => ({ old: x.oldLineNumber, now: x.newLineNumber, text: x.content }))
        const id = digest([name, rows])
        parts.push({ name, id, lines, rows })
      } else omitted = true
    }
    rows = []
  }
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      flush()
      file++
      reading = false
      continue
    }
    const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (header) {
      flush()
      oldPos = Number(header[1]) + Number(header[2] === '0')
      newPos = Number(header[3]) + Number(header[4] === '0')
      reading = true
      continue
    }
    if (!reading || !/^[ +\-]/.test(line)) continue
    const add = line[0] === '+',
      del = line[0] === '-'
    bytes += line.length
    if (rows.length <= 240)
      rows.push({
        oldPosition: oldPos,
        newPosition: newPos,
        oldLineNumber: add ? null : oldPos,
        newLineNumber: del ? null : newPos,
        content: line.slice(1),
        change: add ? 'add' : del ? 'delete' : 'context',
      })
    if (!add) oldPos++
    if (!del) newPos++
  }
  flush()
  if (files.some((x) => x.binary)) omitted = true
  return { parts, omitted }
}

export async function pickContext(w, run) {
  const patch = run.change?.files.length ? await w.patch(run, run.change.hash) : ''
  const { parts, omitted } = snippets(patch, run.change?.files || [])
  const notes = await lineNotes(w, run)
  return {
    parts: parts.map(({ rows, ...publicPart }) => publicPart),
    omitted,
    notes,
    hash: run.change?.hash || '',
    round: run.round,
  }
}

export function selectedLessons(project, ids = []) {
  ensure(Array.isArray(ids) && ids.length <= 8, 'Choose up to eight project notes / 最多选择八条项目经验')
  return [...new Set(ids)].map((id) => {
    const item = project.lessons?.find((x) => x.id === id)
    ensure(item, 'Project note removed. Refresh the project. / 这条经验已移除，请刷新项目。')
    return { id: item.id, text: item.text }
  })
}

// Keep the diagnostic, not a local command line. Old run errors embedded the
// verification command. Windows test output may use JSON, slash paths or URLs.
export function diagnostic(w, run, value) {
  let text = clean(value).replace(/^Verification failed · [^\r\n]*/, 'Verification failed')
  const forms = new Set()
  for (const path of [
    w.home,
    run.root,
    process.env.TEMP,
    process.env.TMPDIR,
    process.env.USERPROFILE,
    process.env.HOME,
  ]) {
    if (!path || !isAbsolute(path) || path.length <= parse(path).root.length) continue
    forms.add(path)
    forms.add(path.replaceAll('\\', '/'))
    forms.add(JSON.stringify(path).slice(1, -1))
    forms.add(pathToFileURL(path).href)
  }
  for (const form of [...forms].sort((a, b) => b.length - a.length)) {
    const literal = form.replace(/[.*+?^${}()|[\]\\]/g, (ch) => '\\' + ch)
    text = text.replace(new RegExp(literal, process.platform === 'win32' ? 'gi' : 'g'), '<local>')
  }
  return text
}

async function selection(w, run, data, patch) {
  const blocks = []
  if (data.last === true && run.messages.length) {
    const last = run.messages.at(-1)
    blocks.push('Previous message:\n' + last.role + ' · ' + last.text)
  }
  if (data.failure === true && run.error) blocks.push('Failure:\n' + diagnostic(w, run, run.error))
  if (data.notes?.length) {
    ensure(Array.isArray(data.notes) && data.notes.length <= 20, 'Choose up to 20 notes')
    const notes = await lineNotes(w, run)
    for (const id of new Set(data.notes)) {
      const n = notes.find((n) => n.id === id)
      ensure(n && !n.stale && !n.resolved, stale)
      blocks.push('Review · ' + n.name + ':' + n.line + '\n' + n.text)
    }
  }
  if (data.parts?.length) {
    ensure(Array.isArray(data.parts) && data.parts.length <= 12, 'Choose up to 12 excerpts / 最多选择十二段')
    const { parts } = snippets(patch, run.change?.files || [])
    for (const pick of data.parts) {
      const part = parts.find((p) => p.id === pick.id)
      ensure(part, stale)
      const start = integer(pick.start, 1, part.rows.length, 1)
      const end = integer(pick.end, start, part.rows.length, part.rows.length)
      blocks.push(
        'Selected change · ' + part.name + '\n' + formatDiffExcerpt(part.rows.slice(start - 1, end)),
      )
    }
  }
  const joined = blocks.join('\n\n')
  ensure(joined.length <= 18000, 'Select smaller excerpts / 请缩小摘录范围')
  return clean(joined, 18000)
}

function target(profile) {
  const { kind, protocol, model, url } = receipt(profile)
  return {
    name: profile.name,
    kind,
    model,
    url,
    protocol,
    output: kind === 'gateway' ? outputLimit(profile) : null,
    ...(kind === 'gateway'
      ? { priceIn: profile.priceIn ?? null, priceOut: profile.priceOut ?? null, turns: profile.turns || 32 }
      : {}),
  }
}

export async function planHandoff(w, run, data, desired, agent, backup) {
  ensure(run.ready && run.prepared, 'Prepare this copy first. / 请先完成副本准备。')
  ensure(data.hash === (run.change?.hash || '') && data.round === run.round, stale)
  const cwd = w.workspace(run)
  const fresh = await snapshot(cwd, run.base)
  ensure(!run.change || fresh.hash === run.change.hash, changed)
  const excerpt = await selection(w, run, data, fresh.patch)
  const note = field(data.note, 8000)
  const prompt = await w.prompt({ ...run, ...desired, messages: [], change: null }, '', { note, excerpt })
  const request =
    agent.kind === 'gateway' ? await firstRequest(cwd, prompt, desired.focus) : { system: '', body: prompt }
  const routes = [target(agent)]
  if (backup && backup.id !== agent.id && desired.rounds > 1) routes.push(target(backup))
  const plan = {
    routes,
    request,
    focus: desired.focus,
    verify: desired.verify,
    rounds: desired.rounds,
    minutes: run.minutes,
    hash: fresh.hash,
  }
  const ticket = digest([run.id, run.updatedAt, run.status, run.round, desired, plan, data.routeRevision])
  const stamp = {
    ticket,
    from: run.agent,
    to: agent.name,
    hash: fresh.hash,
    excerpts: data.parts?.length || 0,
    notes: data.notes?.length || 0,
    last: !!data.last,
    failure: !!data.failure,
  }
  return { public: { ...plan, ticket }, dispatch: { prompt, request, stamp }, note }
}

export async function confirmCopy(w, run, dispatch) {
  try {
    const fresh = await snapshot(w.workspace(run), run.base)
    ensure(fresh.hash === dispatch.stamp.hash, changed)
  } catch (error) {
    throw Object.assign(error, { handoffConflict: true })
  }
}
