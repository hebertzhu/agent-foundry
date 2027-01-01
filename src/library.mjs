import { randomUUID } from 'node:crypto'
import { cleanMethod } from './methods.mjs'
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  lstatSync,
  existsSync,
  unlinkSync,
  realpathSync,
} from 'node:fs'
import { join, dirname } from 'node:path'
import { ensure, field } from './process.mjs'
import { identifier, atomic } from './store.mjs'

export const maxDocument = 24 * 1024 * 1024
export function validId(id) {
  ensure(typeof id === 'string' && identifier.test(id), 'Invalid local identifier')
  return id
}
export class Shelf {
  constructor(home, folder) {
    this.dir = join(home, folder)
    mkdirSync(this.dir, { recursive: true, mode: 0o700 })
    ensure(realpathSync.native(this.dir) === this.dir, 'Unexpected storage directory')
    this.items = new Map()
    this.bad = 0
  }
  load(fn) {
    for (const e of readdirSync(this.dir, { withFileTypes: true })) {
      const id = e.name.slice(0, -5)
      if (!e.isFile() || !e.name.endsWith('.json') || !identifier.test(id)) continue
      try {
        const value = this.read(id)
        this.items.set(id, fn(value))
      } catch {
        this.bad++
      }
    }
  }
  file(id) {
    return join(this.dir, validId(id) + '.json')
  }
  read(id) {
    const file = this.file(id)
    const info = lstatSync(file)
    ensure(info.isFile() && info.size <= maxDocument, 'Cannot read this item')
    const data = JSON.parse(readFileSync(file, 'utf8'))
    ensure(data?.id === id, 'Local item ID mismatch')
    return data
  }
  write(value, brief = value) {
    const raw = JSON.stringify(value)
    ensure(Buffer.byteLength(raw) <= maxDocument, 'This item is over 24 MiB')
    atomic(this.file(value.id), raw)
    this.items.set(value.id, brief)
  }
  delete(id) {
    ensure(this.items.has(id), 'Item not found')
    const path = this.file(id)
    if (existsSync(path)) {
      ensure(
        lstatSync(path).isFile() && realpathSync.native(dirname(path)) === this.dir,
        'Unexpected storage path',
      )
      unlinkSync(path)
    }
    this.items.delete(id)
  }
}

function metadata(d) {
  ensure(
    ['arcbolt.work/1', 'arcbolt.work/2', 'arcbolt.work/3'].includes(d?.schema) &&
      (['brief', 'actions', 'table'].includes(d.kind) ||
        (d.kind === 'compare' && d.schema !== 'arcbolt.work/1')) &&
      Array.isArray(d.sources),
    'Unknown project format',
  )
  return {
    id: validId(d.id),
    title: field(d.title, 250),
    kind: d.kind,
    updated: d.updated,
    revision: d.revision,
    attention:
      (Array.isArray(d.actions) ? d.actions.filter((a) => !a?.done).length : 0) +
      (Array.isArray(d.comments) ? d.comments.filter((c) => !c?.done).length : 0) +
      (d.previous && !d.previous.reviewed ? 1 : 0),
    files: d.sources.slice(0, 3).map((s) => field(s.name, 300)),
  }
}
export class Library extends Shelf {
  constructor(home) {
    super(home, 'documents')
    this.load(metadata)
  }
  list() {
    return [...this.items.values()].sort((a, b) => b.updated - a.updated)
  }
  save(data) {
    const id = validId(data.id)
    const current = this.items.get(id)
    ensure(
      current ? current.revision === data.revision : !existsSync(this.file(id)) && data.revision === 0,
      'A newer version exists. Save as a copy to keep your changes. / 已有新版本，请另存副本。',
    )
    const d = { ...data, updated: Date.now(), revision: data.revision + 1 }
    const item = metadata(d)
    this.write(d, item)
    return item
  }
  remove(id, revision) {
    ensure(this.items.get(id)?.revision === revision, 'Version has changed. Reopen the file.')
    this.delete(id)
  }
}
export class Methods extends Shelf {
  constructor(home) {
    super(home, 'methods')
    this.load((row) => ({ ...cleanMethod(row), id: validId(row.id), updated: row.updated }))
  }
  add(raw) {
    ensure(this.items.size < 300, 'Up to 300 saved templates. / 最多保存 300 份模板。')
    const item = { ...cleanMethod(raw), id: randomUUID(), updated: Date.now() }
    this.write(item)
    return item
  }
  list() {
    return [...this.items.values()].sort((a, b) => b.updated - a.updated)
  }
}
