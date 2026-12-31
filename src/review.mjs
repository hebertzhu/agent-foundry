import { randomUUID } from 'node:crypto'
import { mapWithConcurrency } from './concurrency.mjs'
import { filesIn } from './git.mjs'
import { clean, ensure, field, integer } from './process.mjs'
import { now } from './store.mjs'

// Reuse the editor's file checks, private-path exclusions and UTF-8 size cap.
// Stop early in large repositories. Never send search hits to a model.
export async function findLines(w, run, data) {
  ensure(run.ready, 'Waiting for the checkout')
  const needle = field(data.search, 180, true)
  ensure(!/[\r\n]/.test(needle), 'Search for a single line')
  const filter = field(data.filter, 180).toLowerCase()
  const paths = (await filesIn(w.workspace(run))).filter((name) => name.toLowerCase().includes(filter))
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu')
  const hits = []
  let visited = 0,
    skipped = 0,
    chars = 0,
    limited = false
  const batch = 8
  outer: for (let i = 0; i < Math.min(paths.length, 1600); i += batch) {
    const files = await mapWithConcurrency(paths.slice(i, i + batch), batch, (name) =>
      w.read(run, name).catch(() => null),
    )
    for (const f of files) {
      visited++
      if (!f) {
        skipped++
        continue
      }
      chars += f.text.length
      const rows = f.text.split(/\r\n?|\n/)
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j]
        const m = pattern.exec(line)
        if (!m) continue
        const from = Math.max(0, m.index - 55)
        const to = m.index + m[0].length
        hits.push({
          name: f.name,
          hash: f.hash,
          line: j + 1,
          column: m.index,
          before: (from ? '…' : '') + line.slice(from, m.index),
          match: m[0],
          after: line.slice(to, to + 85) + (line.length > to + 85 ? '…' : ''),
        })
        if (hits.length >= 150) {
          limited = true
          break outer
        }
      }
      if (chars >= 24 * 1024 * 1024) break outer
    }
  }
  return { hits, visited, skipped, limited: limited || visited < paths.length, total: paths.length }
}

export async function lineNotes(w, run) {
  const notes = run.lineNotes || []
  const names = [...new Set(notes.map((n) => n.name))]
  const current = new Map(
    await mapWithConcurrency(names, 6, async (name) => [
      name,
      await w.read(run, name).then(
        (f) => f.hash,
        () => null,
      ),
    ]),
  )
  return notes.map((n) => ({
    ...n,
    stale: current.get(n.name) !== n.hash,
    missing: current.get(n.name) === null,
  }))
}

export async function changeNote(w, run, data) {
  return w.locked(run, async () => {
    const notes = (run.lineNotes ??= [])
    if (data.op === 'add') {
      ensure(notes.length < 80, 'Resolve or remove notes first (80 per candidate)')
      const text = clean(field(data.text, 1200, true), 1200)
      ensure(text.trim(), 'Enter a comment')
      const f = await w.read(run, data.name)
      ensure(f.hash === data.hash, 'File changed on disk. Reopen it.')
      const line = integer(data.line, 1, f.text.split(/\r\n?|\n/).length)
      // Store no copy of the source. Even when sharing, require explicit insertion.
      notes.push({
        id: randomUUID(),
        hash: f.hash,
        name: f.name,
        line,
        text,
        createdAt: now(),
        resolved: false,
      })
    } else {
      const i = notes.findIndex((n) => n.id === data.noteId)
      ensure(i >= 0, 'Review note no longer exists')
      if (data.op === 'remove') notes.splice(i, 1)
      else if (data.op === 'resolve') notes[i].resolved = data.resolved === true
      else throw new Error('Unknown operation')
    }
    w.persist(run)
    return lineNotes(w, run)
  })
}
