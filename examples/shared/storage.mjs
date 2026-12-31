// Pages stays entirely in the current browser. Only the loopback server substitutes
// the local marker and accepts shared records. Never fall through to the other mode.
export const shared = document.documentElement.dataset.store === 'local'
const cache = new Map()
let blocked = false
export function read(name, defaultValue = null) {
  const key = 'arcbolt.works.' + name
  if (cache.has(key)) return cache.get(key)
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? defaultValue : JSON.parse(raw)
  } catch {
    blocked = true
    return defaultValue
  }
}
export function save(name, value) {
  const key = 'arcbolt.works.' + name
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    cache.delete(key)
    return true
  } catch {
    blocked = true
    cache.set(key, value)
    return false
  }
}
export function isVolatile() {
  return blocked
}

function browserDatabase() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('arcbolt.works', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('work')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
    open.onblocked = () => reject(Error('blocked'))
  })
}
function modify(db, name, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('work', 'readwrite')
    let value, problem
    const table = tx.objectStore('work')
    const previous = table.get(name)
    previous.onsuccess = () => {
      try {
        const next = fn(previous.result)
        value = next.value
        if (next.write !== undefined) table.put(next.write, name)
      } catch (err) {
        problem = err
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve(value)
    tx.onabort = () => reject(problem || Error('size'))
  })
}
export async function connect(name, domain) {
  const db = await browserDatabase().catch(() => null)
  if (!db) blocked = true
  let memory
  const update = async (key, fn) => {
    if (db) return modify(db, key, fn)
    const next = fn(memory)
    if (next.write !== undefined) memory = next.write
    return next.value
  }
  const key = shared
    ? await update('browser', (old) => {
        const value = old || crypto.randomUUID()
        return { value, write: value }
      })
    : ''
  let revision
  async function send(event) {
    if (shared) {
      const response = await fetch('./_data', {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'X-Workshop': key },
        body: JSON.stringify({ event, revision }),
        signal: AbortSignal.timeout(10000),
      })
      const data = await response.json()
      if (!response.ok) throw Error(data.error)
      revision = data.revision
      return data
    }
    const result = await update(name, (record) => {
      const previous = record?.state ?? domain.initial()
      const actor = 'visitor'
      const nextRevision = record?.revision ?? 0
      if (event && name === 'isles' && revision !== nextRevision) throw Error('stale')
      const state = event
        ? domain.apply(previous, actor, event, { id: crypto.randomUUID(), stamp: Date.now() })
        : previous
      if (event && JSON.stringify(state).length > 16000000) throw Error('size')
      const current = nextRevision + (event ? 1 : 0)
      return {
        value: { ...domain.view(state, actor), actor, revision: current },
        write: event ? { state, revision: current } : undefined,
      }
    })
    revision = result.revision
    return result
  }
  return { send }
}
