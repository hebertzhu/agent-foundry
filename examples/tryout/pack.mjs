// Run from the source checkout with Node.js 22.19+ after installing the root dependencies.
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { exercise, folders } from './materials.mjs'

const [file = 'dist/Arcbolt-tryout.zip', scorecard] = process.argv.slice(2)
const entries = {}
const read = (name) => readFile(new URL(name, import.meta.url))
for (const zh of [true, false])
  for (const [index, folder] of folders.entries())
    for (const group of [0, 1])
      for (const round of [0, 1]) {
        const place = [zh ? 'zh' : 'en', folder, group ? 'B' : 'A', round ? '2-update' : '1-first'].join('/')
        for (const [name, content] of Object.entries(exercise(zh, index, group, round))) {
          const sheet = name.endsWith('.csv')
          const body = sheet ? '\uFEFF' + content.replaceAll('\n', '\r\n') + '\r\n' : content + '\n'
          entries[place + '/' + name] = strToU8(body)
        }
      }

for (const file of ['START-HERE.md', 'REVIEW.md']) entries[file] = await read(file)
entries.LICENSE = await read('../../LICENSE')
if (scorecard) {
  const bytes = await readFile(scorecard)
  // Refuse an accidentally filled or personally identifiable participant copy.
  const blank = '534b5a5b4d5a2dfa1d22ec27cb849c50ea51929983217f35a623c55477f2263f'
  if (createHash('sha256').update(bytes).digest('hex') !== blank)
    throw Error('Use the blank scorecard from the Arcbolt 5.0.0 tryout archive.')
  entries['Arcbolt-scorecard.xlsx'] = bytes
}
const output = resolve(file)
await mkdir(dirname(output), { recursive: true })
await writeFile(output, zipSync(entries, { level: 7, mtime: new Date(2027, 0, 1) }), { flag: 'wx' })
console.log(Object.keys(entries).length, 'files in', output)
