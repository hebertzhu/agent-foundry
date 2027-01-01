import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { atomic } from './store.mjs'

// One writer per ARCBOLT_HOME. The queue supplies opaque identifiers only.
export function pauseJournal(home) {
  const file = join(home, 'request-pauses.json')
  return {
    read() {
      const stat = statSync(file, { throwIfNoEntry: false })
      if (!stat) return
      if (!stat.isFile() || stat.size > 1048576) throw Error('Invalid pause file')
      return JSON.parse(readFileSync(file, 'utf8'))
    },
    write(record) {
      atomic(file, JSON.stringify(record))
    },
  }
}
