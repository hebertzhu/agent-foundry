import { readFile, writeFile, mkdir, copyFile, cp, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, join, relative, isAbsolute } from 'node:path'
import { build } from 'esbuild'
import { buildStudio, notices } from '../scripts/studio.mjs'
import { render } from './page.mjs'
import { press } from './press.mjs'
import { socialArchive } from './art/archive.mjs'
import { stories } from './stories.mjs'
import { watch, videos } from './watch.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const offline = process.argv[2] === '--offline'
const out = resolve(process.argv[offline ? 3 : 2] || join(root, 'dist', offline ? 'Arcbolt-demo' : 'site'))
const rel = relative(root, out)
if (!rel || (!isAbsolute(rel) && !/^(?:dist|\.git|\.\.)(?:[\\/]|$)/.test(rel)))
  throw Error('Choose a separate build directory')
const copy = (from, to = from) => copyFile(join(root, from), join(out, to))
const text = (name) => readFile(join(root, name), 'utf8')
const app = join(out, 'app')
const records = JSON.parse(await text('records/summary.json'))
const lab = join(root, 'examples', 'dist')
const hasLab = !offline && (await stat(join(lab, 'index.html')).catch(() => null))?.isFile()
const deps = await buildStudio(app, false, offline)
const entry = await build({
  absWorkingDir: root,
  entryPoints: ['site/landing.mjs'],
  bundle: true,
  platform: 'browser',
  legalComments: 'inline',
  minify: true,
  format: 'iife',
  target: 'es2022',
  metafile: true,
  charset: 'utf8',
  outfile: join(out, 'landing.js'),
  define: { ARCBOLT_LOCAL: 'false' },
})
for (const output of Object.values(entry.metafile.outputs))
  for (const input of Object.keys(output.inputs)) {
    const dep = input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
    if (dep) deps.add(dep[0])
  }
await mkdir(join(out, 'assets'), { recursive: true })
await cp(join(root, 'licenses'), join(out, 'licenses'), { recursive: true })
await writeFile(join(out, 'licenses/Bundled.txt'), await notices(deps))
await copy('LICENSE')
async function style(source, file) {
  const css = await text(source)
  const content = offline
    ? '@import url(' +
      (file.startsWith('app/') ? '../' : '') +
      'fonts.css);\n' +
      css.replace(/@font-face\s*\{[^}]+\}/g, '')
    : css
  await writeFile(join(out, file), content)
}
if (offline) {
  let fonts = ''
  for (const [family, name] of [
    ['Inter', 'Inter'],
    ['Noto', 'NotoSC'],
    ['Plex', 'PlexMono'],
  ]) {
    const b64 = (await readFile(join(root, 'web', name + '.woff2'))).toString('base64')
    fonts +=
      '@font-face{font-family:' +
      family +
      ';src:url(data:font/woff2;base64,' +
      b64 +
      ');font-display:swap;' +
      (family !== 'Plex' ? 'font-weight:100 900;' : '') +
      (family === 'Noto' ? 'unicode-range:U+2E80-9FFF,U+FF00-FFEF;' : '') +
      '}\n'
  }
  await writeFile(join(out, 'fonts.css'), fonts)
}
await style('site/site.css', 'site.css')
await copy('site/home.css', 'home.css')
for (const file of ['Inter.woff2', 'NotoSC.woff2', 'PlexMono.woff2', 'mark.svg']) {
  if (offline && file.endsWith('.woff2')) continue
  await copy('web/' + file, 'assets/' + file)
  if (file !== 'PlexMono.woff2') await copy('web/' + file, 'app/' + file)
}
await style('web/studio.css', 'app/studio.css')
const guard = offline
  ? "default-src 'self' file:; worker-src 'self' blob:; img-src 'self' file: blob: data:; style-src 'self' file:; font-src 'self' file: data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  : "default-src 'self'; img-src 'self' blob: data:; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
const html = (await text('web/index.html')).replace(
  '<title>Arcbolt</title>',
  `<title>Arcbolt · Workspace</title><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${guard}">`,
)
await writeFile(join(app, 'index.html'), offline ? html.replace(/<link rel="preload"[^>]+>/g, '') : html)
for (const name of [
  'folio-wide.webp',
  'folio-square.webp',
  'folio-cover.webp',
  ...['desk', 'calculation', 'budget', 'projects', 'reports', 'sources'].flatMap((key) => [
    key + '.webp',
    key + '-zh.webp',
  ]),
  ...(offline ? [] : ['share.jpg', 'share-zh.jpg']),
]) {
  await copy('site/assets/' + name, 'assets/' + name)
}
await copy('examples/ue/sunrail.webp', 'assets/sunrail.webp')
if (offline) {
  await writeFile(join(out, 'Arcbolt.html'), render(true, true))
  await writeFile(join(out, 'Arcbolt-en.html'), render(false, true))
  await writeFile(
    join(out, 'START-HERE.txt'),
    '\uFEFF先解压，打开 Arcbolt.html，或直接打开 app/index.html。文件在浏览器内处理。建议导出交接文件，再关闭窗口。\r\nExtract the folder. Open Arcbolt-en.html or go straight to app/index.html. Export a handoff file before closing your browser. AI agents and Git need the local version.\r\n',
  )
} else {
  if (hasLab) await cp(lab, join(out, 'lab'), { recursive: true })
  else console.log('Showcase not built. Run npm --prefix examples run build to include it.')
  await mkdir(join(out, 'media'), { recursive: true })
  await copy('site/press.js', 'press.js')
  await copy('site/press.css', 'press.css')
  for (const zh of [false, true]) {
    const dir = join(out, zh ? 'zh' : '', 'press')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'index.html'), press(zh, Boolean(process.env.ARCBOLT_MEDIA_DIR)))
    for (const key of ['cover', 'portrait', 'story', ...stories(zh).map((s) => s.id)]) {
      const name = key + (zh ? '-zh' : '') + '.jpg'
      await copy((key === 'cover' ? '.github/' : 'site/assets/') + name, 'assets/' + name)
    }
  }
  await writeFile(join(out, 'media', 'Arcbolt-social.zip'), await socialArchive(out))
  await copy('site/viewer.js', 'viewer.js')
  await copy('site/watch.css', 'watch.css')
  for (const video of videos) {
    const name = 'Arcbolt-' + video.id + '.mp4'
    const poster = 'assets/poster-' + video.id + '.jpg'
    await copy('site/' + poster, poster)
    const media = process.env.ARCBOLT_MEDIA_DIR
    if (media) await copyFile(join(resolve(media), name), join(out, 'media', name))
    const dir = join(out, video.page)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'index.html'), watch(video, Boolean(media)))
  }
  await mkdir(join(out, 'zh'), { recursive: true })
  for (const zh of [false, true])
    await writeFile(join(out, zh ? 'zh' : '', 'index.html'), render(zh, false, hasLab))
  await writeFile(join(out, '.nojekyll'), '')
  await writeFile(join(out, 'results.json'), JSON.stringify(records))
}
console.log('Arcbolt', offline ? 'offline' : 'web', 'build', out)
