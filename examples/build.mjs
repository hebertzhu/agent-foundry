import { build } from 'esbuild'
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const out = join(root, 'dist')
const read = (path) => readFile(join(root, path), 'utf8')
const titles = {
  radio: 'VELA 01 · 可拆解的便携收音机',
  isles: '岛屿来信 · 旅行图文与短帖',
  ember: '烬海 · 迎战深海巨兽',
  supply: '岸线 · 野外装备商店',
  stamp: '印记 · 以太坊文件存证',
  gallery: 'Arcbolt · 作品集',
}
const lock = JSON.parse(await read('package-lock.json'))
const pkgs = new Set()

async function notices() {
  let text = 'Arcbolt examples · License notices\n\n' + (await read('../LICENSE'))
  for (const file of ['Inter', 'PlexMono']) text += '\n\n' + (await read('../licenses/' + file + '.txt'))
  for (const dir of [...pkgs].sort()) {
    const { name, version, license } = JSON.parse(await read(dir + '/package.json'))
    const link = lock.packages[dir]?.resolved
    if (!link?.startsWith('https://registry.npmjs.org/')) throw Error('Missing source archive for ' + name)
    const files = (await readdir(join(root, dir))).filter((k) =>
      /^(LICEN[SC]E|COPYING|NOTICE)(\..*)?$/i.test(k),
    )
    if (!files.length) throw Error('Missing notice for ' + dir)
    text += '\n\n' + name + '@' + version + ' · ' + license + '\nSource archive · ' + link + '\n\n'
    for (const file of files) text += (await read(dir + '/' + file)) + '\n'
  }
  if (pkgs.has('node_modules/three')) {
    const mit = await read('node_modules/three/LICENSE')
    text +=
      '\nmeshoptimizer 1.3 decoder\nCopyright (C) 2016-2026, by Arseny Kapoulkine\n\n' +
      mit.slice(mit.indexOf('Permission is hereby'))
  }
  await writeFile(join(out, 'LICENSES.txt'), text)
}

function markup(name) {
  const base = name === 'gallery' ? './' : '../'
  const wasm = name === 'radio' ? " 'wasm-unsafe-eval'" : ''
  const api = ['isles', 'supply', 'radio'].includes(name) ? "'self'" : "'none'"
  const policy = `default-src 'none'; script-src 'self'${wasm}; connect-src ${api}; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'`
  return `<!doctype html>
<html lang="zh-CN" data-store="private">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>${titles[name]}</title>
<link rel="icon" href="${base}mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}base.css">
<link rel="stylesheet" href="./style.css">
<script type="module" src="./index.js"></script>
</head>
<body><div id="app"></div><noscript>请启用 JavaScript 以使用这件作品。 Please enable JavaScript to try the app.</noscript></body>
</html>
`
}

const selected = process.argv.slice(2)
const list = selected.length ? selected : Object.keys(titles)
await mkdir(out, { recursive: true })
for (const file of ['Inter.woff2', 'PlexMono.woff2', 'mark.svg']) {
  await copyFile(join(root, '../web', file), join(out, file))
}
await copyFile(join(root, 'shared/base.css'), join(out, 'base.css'))
for (const key of list) {
  if (!Object.hasOwn(titles, key)) throw Error('Unknown example')
  const dir = key === 'gallery' ? out : join(out, key)
  await mkdir(dir, { recursive: true })
  const folder = join(root, key)
  if ((await readdir(folder)).includes('assets'))
    await cp(join(folder, 'assets'), join(dir, 'assets'), { recursive: true })
  await writeFile(join(dir, 'index.html'), markup(key))
  await copyFile(join(folder, 'style.css'), join(dir, 'style.css'))
  const constants = {}
  if (key === 'stamp') {
    const { compile } = await import('./stamp/compile.mjs')
    constants.PROOF_BOOK = JSON.stringify(await compile())
    await copyFile(join(folder, 'ProofBook.sol'), join(dir, 'ProofBook.sol'))
  }
  const result = await build({
    define: constants,
    absWorkingDir: root,
    entryPoints: [key + '/index.mjs'],
    outdir: dir,
    chunkNames: 'engine-[hash]',
    format: 'esm',
    splitting: true,
    bundle: true,
    minify: true,
    platform: 'browser',
    target: 'es2022',
    legalComments: 'inline',
    metafile: true,
    charset: 'utf8',
  })
  for (const output of Object.values(result.metafile.outputs)) {
    for (const file of Object.keys(output.inputs)) {
      const pkg = file.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
      if (pkg) pkgs.add(pkg[0])
    }
  }
}
await notices()
console.log('Built ' + list.join(', '))
