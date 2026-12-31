import { t, requireThat } from './common.mjs'
import { readSnapshot, serialize, summarize } from './report.mjs'

export const local = ARCBOLT_LOCAL
let key = ''
if (local) {
  const fragment = location.hash.slice(1)
  if (fragment && /^[\w-]{40,64}$/.test(fragment)) sessionStorage.setItem('session', fragment)
  if (fragment) history.replaceState(null, '', location.pathname + location.search)
  key = sessionStorage.getItem('session') || ''
}
export async function api(method, data = {}, stream = false) {
  requireThat(
    local && key,
    t('Open the private link printed when you started Arcbolt.', '请使用启动窗口打印的本机完整地址。'),
  )
  const res = await fetch('/api/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify(data),
    redirect: 'error',
  })
  if (stream && res.ok) return res
  const out = await res.json()
  if (!res.ok || out.error) throw Error(out.error || res.statusText)
  return out.result
}
let debounce
export async function subscribe(update) {
  if (!local || !key) return
  let backoff = 900
  while (true) {
    try {
      const response = await api('events', {}, true)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      backoff = 900
      let buffer = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const split = buffer.split('\n\n')
        buffer = split.pop()
        if (split.some((line) => line.startsWith('data:'))) {
          clearTimeout(debounce)
          debounce = setTimeout(() => update().catch(() => {}), 120)
        }
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, backoff))
    backoff = Math.min(30000, backoff * 1.6)
  }
}
const memory = new Map()
let pending
function db() {
  if (!pending)
    pending = new Promise((resolve, reject) => {
      const req = indexedDB.open('arcbolt-studio', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('projects', { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  return pending
}
async function transact(fn) {
  const database = await db()
  return new Promise((resolve, reject) => {
    const tx = database.transaction('projects', 'readwrite')
    const s = tx.objectStore('projects')
    let result, error
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(error || tx.error || Error('Save interrupted'))
    fn(
      s,
      (r) => {
        result = r
      },
      (err) => {
        error = err
        tx.abort()
      },
    )
  })
}
const conflict = () =>
  Error(t('A new version exists. Save a copy to preserve both.', '已有其他版本。请另存副本以保留两份成果。'))
export const storage = {
  volatile: false,
  async overview() {
    if (local) return api('overview')
    if (!this.volatile)
      try {
        const documents = await transact((s, out) => {
          s.getAll().onsuccess = (e) =>
            out(e.target.result.map((item) => item.meta).sort((a, b) => b.updated - a.updated))
        })
        return { documents, workflows: [], profiles: [], runs: [] }
      } catch {
        this.volatile = true
      }
    return {
      documents: [...memory.values()].map(summarize).sort((a, b) => b.updated - a.updated),
      workflows: [],
      profiles: [],
      runs: [],
    }
  },
  async save(report) {
    const raw = serialize(report)
    if (local) return api('document-save', report)
    const item = { ...JSON.parse(raw), revision: report.revision + 1, updated: Date.now() }
    const meta = summarize(item)
    if (this.volatile) {
      memory.set(item.id, item)
      return meta
    }
    return transact((s, out, fail) => {
      s.get(item.id).onsuccess = (e) => {
        if ((e.target.result?.meta.revision || 0) !== report.revision) return fail(conflict())
        s.put({ id: item.id, meta, item })
        out(meta)
      }
    })
  },
  async open(id) {
    const result = local
      ? await api('document', { id })
      : this.volatile
        ? memory.get(id)
        : await transact((s, out) => {
            s.get(id).onsuccess = (e) => out(e.target.result?.item)
          })
    return readSnapshot(result, false)
  },
  async remove(id, revision) {
    if (local) return api('document-remove', { id, revision })
    if (this.volatile) return memory.delete(id)
    return transact((s, out, fail) => {
      s.get(id).onsuccess = (e) => {
        if (e.target.result?.meta.revision !== revision) return fail(conflict())
        s.delete(id)
        out(true)
      }
    })
  },
}
