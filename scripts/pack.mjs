// node scripts/pack.mjs [new directory] [optional official node.exe and its LICENSE]
import { build } from 'esbuild'
import { mkdir, copyFile, cp, readdir, readFile, writeFile, chmod } from 'node:fs/promises'
import { resolve, join, dirname, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = resolve(process.argv[2] || join(root, 'dist', 'Arcbolt'))
const [exe, notice] = process.argv.slice(3)
if (!!exe !== !!notice) throw Error('Provide both the official Windows Node executable and its license')
for (const dir of ['bin', 'src', 'web', 'records', 'licenses', 'docs', '.github']) {
  const name = relative(join(root, dir), out)
  if (!isAbsolute(name) && !name.startsWith('..')) throw Error('Choose an output outside the source folders')
}
await mkdir(dirname(out), { recursive: true })
await mkdir(out)
const read = (path) => readFile(join(root, path), 'utf8')
const copy = (path) => copyFile(join(root, path), join(out, path))
const manifest = JSON.parse(await read('package.json'))
for (const dir of ['bin', 'web', 'records', 'licenses'])
  await cp(join(root, dir), join(out, dir), { recursive: true })
await mkdir(join(out, 'src'))
for (const file of await readdir(join(root, 'src')))
  if (file.endsWith('.mjs') && !['editor.mjs', 'runtime.mjs'].includes(file)) await copy(join('src', file))
await copy('LICENSE')
await writeFile(join(out, 'Start.cmd'), (await read('Start.cmd')).replace(/\r?\n/g, '\r\n'))
await chmod(join(out, 'bin', 'arcbolt.mjs'), 0o755)
await writeFile(
  join(out, 'package.json'),
  JSON.stringify(
    {
      name: manifest.name,
      version: manifest.version,
      private: true,
      type: 'module',
      license: manifest.license,
      bin: manifest.bin,
      engines: manifest.engines,
      scripts: { start: manifest.scripts.start, doctor: manifest.scripts.doctor },
    },
    null,
    2,
  ) + '\n',
)
const packages = new Set()
for (const platform of ['node', 'browser']) {
  const isNode = platform === 'node'
  const result = await build({
    absWorkingDir: root,
    entryPoints: [isNode ? 'src/runtime.mjs' : 'src/editor.mjs'],
    outfile: join(out, isNode ? 'src/runtime.mjs' : 'web/editor.mjs'),
    format: 'esm',
    platform,
    bundle: true,
    metafile: true,
    minify: true,
    legalComments: 'inline',
    target: isNode ? 'node22' : 'es2022',
    ...(isNode
      ? {
          banner: {
            js: "import {createRequire as makeRequire} from 'node:module'; const require=makeRequire(import.meta.url);",
          },
        }
      : {}),
  })
  for (const output of Object.values(result.metafile.outputs))
    for (const name of Object.keys(output.inputs)) {
      const match = name.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
      if (match) packages.add(match[0])
    }
}
let licenses = 'Arcbolt ' + manifest.version + ' · bundled JavaScript\n'
for (const dir of [...packages].sort()) {
  const pkg = JSON.parse(await read(join(dir, 'package.json')))
  licenses += '\n\n' + pkg.name + ' ' + pkg.version + ' · ' + pkg.license + '\n\n'
  const entries = (await readdir(join(root, dir))).filter((f) =>
    /^(licen[cs]e|notice|copying)(\..*)?$/i.test(f),
  )
  if (!entries.length) {
    if (!pkg.name.startsWith('@earendil-works/pi-')) throw Error('Missing license for ' + pkg.name)
    licenses += await read('licenses/Pi.txt')
  }
  for (const name of entries) licenses += (await read(join(dir, name))) + '\n'
}
await writeFile(join(out, 'licenses', 'Bundled.txt'), licenses)
if (exe) {
  await mkdir(join(out, 'runtime'))
  await copyFile(exe, join(out, 'runtime', 'node.exe'))
  await copyFile(notice, join(out, 'runtime', 'LICENSE.txt'))
  console.log(
    'Included Node.js SHA-256',
    createHash('sha256')
      .update(await readFile(exe))
      .digest('hex'),
  )
}
const how = exe
  ? 'Open Start.cmd. Git is required. Node.js is included.'
  : 'Install Git and Node.js 24, then run node bin/arcbolt.mjs.'
const howZh = exe
  ? '安装 Git 后，双击 Start.cmd。已包含 Node.js。'
  : '安装 Git 和 Node.js 24，运行 node bin/arcbolt.mjs。'
const intro = `Arcbolt ${manifest.version}

${how}
Keep the terminal open and the printed link private. Press Ctrl+C to stop.
Start with "Run a guided example" for an offline exercise with no API key.
Use trusted projects and commands. Git copies are not OS sandboxes.
Help and source code https://github.com/hebertzhu/arcbolt

${howZh}
保持终端打开，不要分享本地地址，按 Ctrl+C 退出。
先点「运行免密钥示例」，离线即可体验。需要联网下载的实战题会运行上游代码。
只打开可信项目，检查命令和外部代理可以访问本机。Git 副本不提供系统级沙盒。
中文指南 https://github.com/hebertzhu/arcbolt/blob/main/README.zh-CN.md
`
await writeFile(join(out, 'START-HERE.txt'), intro)
console.log('Built', out, 'with', packages.size, 'package notices')
