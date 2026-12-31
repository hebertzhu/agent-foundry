import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import * as isles from './isles/state.mjs'
import * as supply from './supply/state.mjs'

const domains = { isles, supply }
const payloadLimit = 650000

// One local machine. An opaque browser key identifies the test participant.
// The public actor ID is separate. No login, real name, address or payment.
export function openStore(dir = process.env.ARCBOLT_EXAMPLES_HOME || join(homedir(), '.arcbolt-examples')) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(dir, 'lab.sqlite'))
  db.exec(
    'PRAGMA busy_timeout = 2000; PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS workspace (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL)',
  )
  const get = db.prepare('SELECT revision,body FROM workspace WHERE id=?')
  const put = db.prepare(
    'INSERT INTO workspace VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body',
  )

  function transaction(id, actor, request) {
    const { initial, view, apply } = domains[id]
    db.exec('BEGIN IMMEDIATE')
    try {
      const record = get.get(id)
      let revision = record?.revision ?? 0
      let state = record ? JSON.parse(record.body) : initial()
      if (request.event) {
        if (id === 'isles' && request.revision !== revision) throw Error('Stale')
        const next = apply(state, actor, request.event, { id: randomUUID(), stamp: Date.now() })
        const body = JSON.stringify(next)
        if (Buffer.byteLength(body) > 16000000) throw Error('Full')
        put.run(id, ++revision, body)
        state = next
      }
      const result = { ...view(state, actor), actor, revision }
      db.exec('COMMIT')
      return result
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  async function handle(id, req, res, origin) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    const reply = (code, obj) => {
      res.statusCode = code
      res.end(JSON.stringify(obj))
    }
    const key = req.headers['x-workshop']
    if (
      req.method !== 'POST' ||
      req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json' ||
      !Object.hasOwn(domains, id) ||
      typeof key !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)
    ) {
      reply(403, { error: 'local' })
      return
    }
    let size = 0
    const chunks = []
    try {
      for await (const chunk of req) {
        size += chunk.length
        if (size > payloadLimit) {
          reply(413, { error: 'size' })
          return
        }
        chunks.push(chunk)
      }
      const request = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (request === null || typeof request !== 'object' || Array.isArray(request))
        throw Error('Invalid request')
      const actor =
        'u' +
        createHash('sha256')
          .update(id + '|' + key)
          .digest('hex')
          .slice(0, 20)
      reply(200, transaction(id, actor, request))
    } catch (e) {
      if (e.message === 'Stale') return reply(409, { error: 'stale' })
      if (e.message === 'Full') return reply(413, { error: 'size' })
      reply(400, { error: 'rejected' })
    }
  }
  return { handle, close: () => db.close() }
}
