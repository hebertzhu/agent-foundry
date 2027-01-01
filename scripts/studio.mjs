// esbuild creates local, independent files. Classic scripts also work on file://.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const names = {
  big: 'ArcBig',
  studio: 'ArcStudio',
  office: 'ArcOffice',
  pdf: 'ArcPdf',
  publish: 'ArcPublish',
}
export async function buildPart(key, local = true) {
  if (!Object.hasOwn(names, key)) throw Error('Unknown entry')
  const result = await build({
    absWorkingDir: root,
    entryPoints: ['studio/' + key + '.mjs'],
    platform: 'browser',
    format: 'iife',
    globalName: names[key],
    bundle: true,
    write: false,
    metafile: true,
    minify: true,
    charset: 'utf8',
    target: 'es2022',
    legalComments: 'inline',
    define: { ARCBOLT_LOCAL: String(local) },
    logLevel: 'silent',
  })
  const deps = new Set()
  for (const output of Object.values(result.metafile.outputs))
    for (const input of Object.keys(output.inputs)) {
      const match = input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
      if (match) deps.add(match[0])
    }
  return { bytes: result.outputFiles[0].contents, deps, warnings: result.warnings }
}
export async function notices(packages) {
  let all = 'Arcbolt · bundled dependencies\n'
  const read = (path) => readFile(join(root, path), 'utf8')
  // JSZip's browser distribution embeds these packages directly.
  if (packages.has('node_modules/jszip')) {
    for (const dir of [
      'pako',
      'lie',
      'immediate',
      'setimmediate',
      'readable-stream',
      'core-util-is',
      'inherits',
      'isarray',
      'process-nextick-args',
      'readable-stream/node_modules/safe-buffer',
      'string_decoder',
      'util-deprecate',
    ])
      packages.add('node_modules/' + dir)
  }
  for (const dir of [...packages].sort()) {
    const pkg = JSON.parse(await read(join(dir, 'package.json')))
    all += '\n\n' + pkg.name + ' ' + pkg.version + ' · ' + pkg.license + '\n\n'
    const entries = (await readdir(join(root, dir))).filter((f) =>
      /^(licen[cs]e|notice|copying)(\..*)?$/i.test(f),
    )
    if (!entries.length) {
      if (pkg.name.startsWith('@earendil-works/pi-')) all += await read('licenses/Pi.txt')
      else if (['onnxruntime-common', 'onnxruntime-web'].includes(pkg.name))
        all += await read('licenses/ONNXRuntime.txt')
      else if (pkg.name === 'saxes') all += await read('licenses/Saxes.txt')
      else if (pkg.name === 'isarray') {
        const text = await read(join(dir, 'README.md'))
        const license = text.split('## License')[1]
        if (!license?.includes('Permission is hereby granted')) throw Error('No MIT notice for isarray')
        all += license.replaceAll('&lt;', '<').replaceAll('&gt;', '>')
      } else throw Error('Missing license for ' + pkg.name)
    }
    for (const name of entries) all += (await read(join(dir, name))) + '\n'
  }
  return all
}
export async function buildStudio(out, local = false, offline = false) {
  await mkdir(out, { recursive: true })
  const deps = new Set()
  for (const key of Object.keys(names)) {
    const r = await buildPart(key, local)
    for (const dep of r.deps) deps.add(dep)
    if (offline && key === 'big')
      await writeFile(
        join(out, 'big-inline.js'),
        'globalThis.ArcBigSource=' + JSON.stringify(new TextDecoder().decode(r.bytes)) + ';',
      )
    else await writeFile(join(out, key + '.js'), r.bytes)
  }
  return deps
}
