import { createHash, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Worker } from 'node:worker_threads'
import { ensure } from './process.mjs'

// This feature accepts neither model URLs nor scripts. Only the three pinned
// data files are fetched. The archive of an ordinary work item cannot enable it.
const base =
  'https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2/resolve/233902d25c440f23af6f7d6e94d2946bac0bee0a/'
const files = [
  ['tokenizer.json', 711396, 'd241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66'],
  ['tokenizer_config.json', 1330, 'a5c2e5a7b1a29a0702cd28c08a399b5ecc110c263009d17f7e3b415f25905fd8'],
  ['model_quint8_avx2.onnx', 23200716, 'c80a8b34256ea453093d612e3ac48d3d965a0c0a48c7906709af8b8e28461bf9'],
]
const failed = 'Local ranking unavailable. Term search is still available. / 本机排序不可用，可继续按词查找。'
const invalid = 'Unexpected model file. / 模型文件校验失败。'
const status = async (path) =>
  lstat(path).catch((e) => {
    if (e.code === 'ENOENT') return null
    throw e
  })
function verify(bytes, [, size, hash]) {
  ensure(bytes.length === size && createHash('sha256').update(bytes).digest('hex') === hash, invalid)
  return bytes
}
async function download(spec, signal) {
  const [name, size] = spec
  const path = (name.endsWith('.onnx') ? 'onnx/' : '') + name + '?download=true'
  const response = await fetch(base + path, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  ensure(response.ok && new URL(response.url).protocol === 'https:', failed)
  let length = 0
  const parts = []
  for await (const value of response.body) {
    length += value.byteLength
    ensure(length <= size, invalid)
    parts.push(value)
  }
  return verify(Buffer.concat(parts), spec)
}
export async function readLocalModel(dir) {
  const assets = []
  for (const spec of files) {
    const path = join(dir, spec[0])
    const info = await status(path)
    ensure(info?.isFile() && info.size === spec[1], invalid)
    assets.push(verify(await readFile(path), spec))
  }
  return assets
}
function cases(rows) {
  ensure(Array.isArray(rows) && rows.length >= 1 && rows.length <= 20, failed)
  return rows.map(({ question, entries }) => {
    ensure(typeof question === 'string' && question.length > 0 && question.length <= 900, failed)
    ensure(Array.isArray(entries) && entries.length >= 2 && entries.length <= 6, failed)
    return {
      question,
      entries: entries.map(({ text, score }, slot) => {
        ensure(
          typeof text === 'string' &&
            text.length > 0 &&
            text.length <= 540 &&
            Number.isFinite(score) &&
            score >= 0,
          failed,
        )
        return { text, score, slot }
      }),
    }
  })
}
export class LocalRanker {
  constructor(home) {
    this.dir = join(home, 'minilm-l6-v2-233902d')
  }
  async folder(create = false) {
    if (create) await mkdir(this.dir, { recursive: true, mode: 0o700 })
    const info = await status(this.dir)
    if (!info) return false
    ensure(info.isDirectory() && (await realpath(this.dir)) === this.dir, invalid)
    return true
  }
  async info() {
    const where = this.dir
    let installed = false,
      damaged = false
    if (await this.folder()) {
      const stats = await Promise.all(files.map(([name]) => status(join(this.dir, name))))
      if (stats.some(Boolean)) {
        try {
          await readLocalModel(this.dir)
          installed = true
        } catch {
          damaged = true
        }
      }
    }
    return { installed, damaged, where }
  }
  async install(signal) {
    if ((await this.info()).installed) return this.info()
    const assets = []
    for (const spec of files) assets.push(await download(spec, signal))
    signal.throwIfAborted()
    await this.folder(true)
    for (const [i, [name]] of files.entries()) {
      const file = join(this.dir, name)
      const old = await status(file)
      ensure(!old || old.isFile(), invalid)
      const temp = join(this.dir, '.' + randomUUID() + '.tmp')
      try {
        await writeFile(temp, assets[i], { flag: 'wx', mode: 0o600 })
        await rename(temp, file)
      } finally {
        await unlink(temp).catch(() => {})
      }
    }
    return this.info()
  }
  async remove() {
    await this.dispose()
    if (await this.folder())
      for (const [name] of files) {
        const file = join(this.dir, name),
          info = await status(file)
        if (info?.isFile()) await unlink(file)
      }
    return this.info()
  }
  async dispose() {
    clearTimeout(this.idle)
    const worker = this.worker
    this.worker = null
    await worker?.terminate()
  }
  async run(input, signal) {
    const rows = cases(input)
    ensure(await this.folder(), failed)
    signal.throwIfAborted()
    clearTimeout(this.idle)
    if (!this.worker) {
      const worker = new Worker(new URL('./rank-worker.mjs', import.meta.url), {
        workerData: this.dir,
        execArgv: [],
      })
      this.worker = worker
      worker.on('error', () => {
        if (this.worker === worker) this.worker = null
      })
      worker.on('exit', () => {
        if (this.worker === worker) this.worker = null
      })
    }
    const worker = this.worker
    const answer = await new Promise((resolve, reject) => {
      const finish = (value) => {
        worker.off('message', finish)
        worker.off('error', fail)
        worker.off('exit', fail)
        signal.removeEventListener('abort', fail)
        if (Array.isArray(value)) resolve(value)
        else reject(Error(failed))
      }
      const fail = () => finish(null)
      worker.once('message', finish)
      worker.once('error', fail)
      worker.once('exit', fail)
      signal.addEventListener('abort', fail, { once: true })
      worker.postMessage(rows)
    })
    this.idle = setTimeout(() => this.dispose().catch(() => {}), 90000)
    this.idle.unref()
    return answer
  }
  async request(action, payload) {
    if (action === 'rank-stop') {
      this.pending?.abort()
      return
    }
    ensure(!this.pending, 'Wait for the current operation. / 请等待当前操作完成。')
    const control = (this.pending = new AbortController())
    const signal = AbortSignal.any([
      control.signal,
      AbortSignal.timeout(action === 'rank-install' ? 180000 : 45000),
    ])
    try {
      if (action === 'rank-info') return await this.info()
      if (action === 'rank-install') return await this.install(signal)
      if (action === 'rank-remove') return await this.remove()
      if (action === 'rank-local') return await this.run(payload.rows, signal)
      throw Error(failed)
    } catch (e) {
      await this.dispose()
      if (e.message === invalid) throw e
      throw Error(signal.aborted ? 'Stopped or timed out. / 已停止或超时。' : failed)
    } finally {
      this.pending = null
    }
  }
  async close() {
    this.pending?.abort()
    await this.dispose()
  }
}
