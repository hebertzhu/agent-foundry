import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = fileURLToPath(new URL('.', import.meta.url))
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json',
  png: 'image/png',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
  webp: 'image/webp',
  glb: 'model/gltf-binary',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
  sol: 'text/plain; charset=utf-8',
}

export async function serve({ port = 0, folder = join(here, 'dist'), local = true, database } = {}) {
  const host = '127.0.0.1'
  const state = local ? (await import('./backend.mjs')).openStore(database) : null
  let origin
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Cache-Control', 'no-store')
    const stop = (status, text) => {
      res.statusCode = status
      res.end(text)
    }
    if (
      !origin ||
      req.headers.host !== origin.slice(7) ||
      !req.url.startsWith('/') ||
      req.url.startsWith('//')
    )
      return stop(403, 'Local origin only')
    try {
      const pathname = new URL(req.url, origin).pathname
      if (!/^[a-zA-Z0-9_.\/-]+$/.test(pathname) || pathname.split('/').some((s) => s.startsWith('.')))
        return stop(404, 'Unknown resource')
      const route = /^\/(isles|supply)\/_data$/.exec(pathname)
      if (route && state) return await state.handle(route[1], req, res, origin)
      if (!['GET', 'HEAD'].includes(req.method)) return stop(405, 'Unsupported method')
      if (/^\/(?:isles|radio|supply|ember|stamp)$/.test(pathname)) {
        res.writeHead(307, { Location: pathname + '/' + new URL(req.url, origin).search })
        res.end()
        return
      }
      const asset = pathname.endsWith('/') ? pathname + 'index.html' : pathname
      const type = types[asset.split('.').at(-1)]
      if (typeof type !== 'string') return stop(404, 'Unknown resource')
      let data = await readFile(join(folder, asset))
      if (state && type.startsWith('text/html'))
        data = data.toString('utf8').replace('data-store="private"', 'data-store="local"')
      res.setHeader('Content-Type', type)
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch (err) {
      stop(err.code === 'ENOENT' ? 404 : 400, 'Unable to read resource')
    }
  })
  server.once('close', () => state?.close())
  await new Promise((done, reject) => server.once('error', reject).listen(port, host, done))
  origin = 'http://' + host + ':' + server.address().port
  return {
    url: origin + '/',
    close: () =>
      new Promise((done) => {
        server.close(done)
        server.closeAllConnections()
      }),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const svc = await serve({ port: Number(process.env.ARCBOLT_EXAMPLES_PORT ?? 46940) }).catch((err) => {
    if (err.code === 'EADDRINUSE') return serve()
    throw err
  })
  console.log('Arcbolt 作品集 · ' + svc.url + '\nCtrl+C 退出 / Stop')
  process.once('SIGINT', () => svc.close())
}
