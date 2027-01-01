import { publicOrders } from './trial.mjs'
import { sourcesFor, intakeFiles, intakePreview, intake } from './intake.mjs'
import { pickContext } from './brief.mjs'
import { findLines, lineNotes, changeNote } from './review.mjs'
import { toolSetup, useTool } from './tools.mjs'
import { publicPlan } from './plan.mjs'
import { LocalRanker } from './local-model.mjs'
import { maxDocument } from './library.mjs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Workbench } from './workbench.mjs'
import { clean, ensure } from './process.mjs'
import { startSample } from './sample.mjs'
import { profileData } from './agents.mjs'
import { discover } from './hub.mjs'
import { catalog } from './gateway.mjs'
import { projectSkills, skillText, issue } from './context.mjs'
import { tasks, installTask, replay } from './practice.mjs'
import { inspect, pickFolder } from './projects.mjs'

const bundles = new Map()
async function studioPart(name) {
  if (!bundles.has(name))
    bundles.set(
      name,
      readFile(new URL('../web/' + name, import.meta.url))
        .catch(async (e) => {
          if (e.code !== 'ENOENT') throw e
          const { buildPart } = await import('../scripts/studio.mjs')
          return (await buildPart(name.slice(0, -3))).bytes
        })
        .catch((e) => {
          bundles.delete(name)
          throw e
        }),
    )
  return bundles.get(name)
}
let editor
async function loadEditor() {
  try {
    return await readFile(new URL('../web/editor.mjs', import.meta.url))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const { build } = await import('esbuild')
  const result = await build({
    entryPoints: [fileURLToPath(new URL('./editor.mjs', import.meta.url))],
    bundle: true,
    write: false,
    minify: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
  })
  return result.outputFiles[0].contents
}

const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2',
  png: 'image/png',
}

async function route(w, name, data) {
  if (name === 'intake-trees') return sourcesFor(w, data.project)
  if (name === 'intake-files') return intakeFiles(w, data)
  if (name === 'intake-preview') return intakePreview(w, data)
  if (name === 'intake') return intake(w, data)
  if (
    [
      'trial-start',
      'flow-create',
      'flow-resume',
      'flow-preview',
      'start',
      'continue',
      'continue-preview',
    ].includes(name) ||
    (name === 'enqueue' && !data.cancel) ||
    (['probe', 'models', 'profile'].includes(name) && data.id)
  )
    w.checkRoutes(data.routeRevision)
  switch (name) {
    case 'tool-setup':
      return toolSetup(w, data)
    case 'tool-use':
      return useTool(w, data)
    case 'method-add': {
      const item = w.methods.add(data)
      w.notify()
      return item
    }
    case 'method-remove':
      w.methods.delete(data.id)
      w.notify()
      return
    case 'overview':
      return {
        ...w.state(),
        methods: w.methods.list(),
        tools: w.config.tools || [],
        documents: w.docs.list(),
        workflows: w.workflows.list(),
        usage: w.workflows.usage(),
        preferred: w.config.preferred || '',
        damaged: w.badRuns + w.docs.bad + w.workflows.bad + w.methods.bad,
      }
    case 'document':
      return w.docs.read(data.id)
    case 'document-save': {
      const item = w.docs.save(data)
      w.notify()
      return item
    }
    case 'document-remove': {
      const associated = w.workflows.list().filter((j) => j.scope === data.id)
      ensure(
        !associated.some((j) => ['queued', 'running', 'stopping'].includes(j.state)),
        'Stop active work first.',
      )
      w.docs.remove(data.id, data.revision)
      for (const j of associated) w.workflows.forget(j.id)
      w.notify()
      return
    }
    case 'trial-preview':
      return publicOrders()
    case 'trial-start':
      return w.workflows.trial(data)
    case 'flow-create':
      return w.workflows.launch(data)
    case 'flow':
      return publicPlan(w.workflows.get(data.id), true)
    case 'flow-stop':
      return w.workflows.stop(data.id)
    case 'flow-preview':
      return w.workflows.revise(data, true)
    case 'flow-resume':
      return w.workflows.revise(data)
    case 'flow-formula':
      return w.workflows.chooseFormula(data)
    case 'flow-review':
      return w.workflows.resolve(data.id, data.result, data.ticket, data.figuresReviewed)
    case 'flow-apply': {
      const job = w.workflows.get(data.id)
      w.workflows.reviewable(job.id, 'accepted', data.ticket, data.figuresReviewed)
      ensure(
        job.state === 'review' && data.doc?.id === job.scope && data.doc?.accepted?.includes(job.id),
        'Open the latest draft and the linked report. / 请打开当前草稿及对应成果。',
      )
      if (job.purpose === 'lookup')
        ensure(
          data.doc.revision === job.revision,
          'The table has changed. Run the question again. / 表格有改动，请重新查表。',
        )
      const entry = w.docs.save(data.doc)
      w.workflows.resolve(job.id, 'accepted', data.ticket, data.figuresReviewed)
      return entry
    }
    case 'flow-remove':
      return w.workflows.forget(data.id)
    case 'state':
      return w.state()
    case 'skills': {
      const project = w.config.projects.find((p) => p.id === data.project)
      ensure(project, 'Choose a project')
      if (data.path) {
        ensure(data.head === project.head, 'The project changed. Reopen project skills before starting.')
        return skillText(project, data.path)
      }
      const current = await w.project({ root: project.root })
      return { head: current.head, paths: await projectSkills(current) }
    }
    case 'issue':
      return issue(data.url)
    case 'browse-project':
      return pickFolder()
    case 'inspect':
      return inspect(data.root)
    case 'project':
      return w.project(data)
    case 'purge':
      return w.purge(data.id)
    case 'forget-lesson':
      return w.updateLessons(data.project, (notes) => notes.filter((n) => n.id !== data.note))
    case 'forget':
      return w.forget(data.id)
    case 'profile':
      return w.profile(data)
    case 'unprofile':
      if (data.routeRevision != null) w.checkRoutes(data.routeRevision)
      return w.removeProfile(data.id)
    case 'prefer':
      return w.prefer(data.id)
    case 'hub':
      return discover(w.requests)
    case 'models':
    case 'probe': {
      const p = profileData(
        { ...data, kind: 'gateway' },
        data.clearSecret ? '' : data.id || '',
        name === 'models',
      )
      if (name === 'models') return w.connectionRequest(p, data, (signal) => catalog(p, data.secret, signal))
      return w.probe(p, data)
    }
    case 'parallel':
      return w.parallel(data.value, data.requests)
    case 'start':
      return (await w.create(data)).map((r) => r.id)
    case 'practice':
      return tasks
    case 'replay':
      return (await replay(w, data.id, !!data.zh)).map((r) => r.id)
    case 'import':
      return installTask(w, data.id)
    case 'sample':
      return (await startSample(w, !!data.zh)).map((r) => r.id)
    case 'decision': {
      const answer = w.approvals.get(data.request)
      ensure(answer, 'Permission request expired')
      return answer(data.allow === true)
    }
  }
  const run = w.get(data.id)
  switch (name) {
    case 'run':
      return { ...run, metering: w.brief(run).metering, cwd: w.workspace(run) }
    case 'stop':
      return w.cancel(run)
    case 'enqueue':
      return w.enqueue(run, data)
    case 'remember':
      return w.remember(run, data)
    case 'prepare-copy':
      return w.prepareCopy(run)
    case 'handoff-options':
      return w.locked(run, () => pickContext(w, run))
    case 'continue-preview':
      return w.resume(run, data, false, true)
    case 'continue':
      return w.resume(run, data)
    case 'check':
      return w.resume(run, data, true)
    case 'adopt':
      return w.adopt(run, data)
    case 'undo':
      return w.adopt(run, data, true)
    case 'archive':
      return w.archive(run)
    case 'remove':
      return w.remove(run)
    case 'patch':
      return w.patch(run, data.hash)
    case 'files':
      return w.browse(run, data.search)
    case 'find-lines':
      return findLines(w, run, data)
    case 'line-notes':
      return lineNotes(w, run)
    case 'change-note':
      return changeNote(w, run, data)
    case 'read':
      return w.read(run, data.name)
    case 'edit':
      return w.edit(run, data)
    case 'report':
      return w.report(run)
    default:
      throw new Error('Unknown action')
  }
}

function subscribe(w, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive' })
  res.write('data: ready\n\n')
  let timeout
  const notify = () => {
    if (timeout) return
    timeout = setTimeout(() => {
      timeout = null
      res.write('data: changed\n\n')
    }, 130)
  }
  w.listeners.add(notify)
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 15000)
  res.on('close', () => {
    w.listeners.delete(notify)
    clearInterval(heartbeat)
    clearTimeout(timeout)
  })
}

async function receive(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    ensure(
      size <=
        (req.url === '/api/flow-apply'
          ? maxDocument + 500
          : req.url === '/api/document-save'
            ? maxDocument
            : 2500000),
      'Request too large',
    )
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

export async function serve({ port = 0, workbench: w = new Workbench() } = {}) {
  const ranker = new LocalRanker(w.home)
  const token = randomBytes(32).toString('base64url')
  let address
  const server = createServer(async (req, res) => {
    const nonce = randomBytes(18).toString('base64')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; style-src 'self' 'nonce-" +
        nonce +
        "'",
    )
    try {
      const path = req.url
      if (
        req.headers.host !== address ||
        (req.headers.origin && req.headers.origin !== 'http://' + address)
      ) {
        res.writeHead(403).end()
        return
      }
      if (req.method === 'GET') {
        const page = path.split('?')[0]
        const name = page === '/' ? 'index.html' : page === '/code' ? 'code.html' : page.slice(1)
        const ext = name.split('.').pop()
        if (!Object.hasOwn(mime, ext) || !/^[\w-]+(?:\/[\w-]+)?\.[a-z0-9]+$/.test(name)) {
          res.writeHead(404).end()
          return
        }
        let file
        if (name === 'editor.mjs')
          file = await (editor ||= loadEditor().catch((e) => {
            editor = null
            throw e
          }))
        else if (/^(studio|office|publish|pdf|big)\.js$/.test(name)) file = await studioPart(name)
        else file = await readFile(new URL('../web/' + name, import.meta.url))
        if (name === 'index.html' || name === 'code.html')
          file = file.toString('utf8').replace('STYLE_NONCE', nonce)
        res.writeHead(200, { 'Content-Type': mime[ext] }).end(file)
        return
      }
      if (
        req.method !== 'POST' ||
        req.headers.authorization !== 'Bearer ' + token ||
        !path.startsWith('/api/')
      ) {
        res.writeHead(403).end('{"error":"Open the link printed by the local launcher."}')
        return
      }
      const data = await receive(req)
      if (path === '/api/events') return subscribe(w, res)
      const result = path.startsWith('/api/rank-')
        ? await ranker.request(path.slice(5), data)
        : await route(w, path.slice(5), data)
      res
        .writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        .end(JSON.stringify({ result: result ?? null }))
    } catch (e) {
      if (!res.headersSent)
        res.writeHead(e.code === 'ENOENT' ? 404 : 400, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: clean(e.message, 1800) }))
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => {
      address = '127.0.0.1:' + server.address().port
      resolve()
    })
  })
  const close = async () => {
    server.close()
    server.closeAllConnections()
    await ranker.close()
    await w.close()
  }
  return { url: 'http://' + address + '/#' + token, close, workbench: w }
}
