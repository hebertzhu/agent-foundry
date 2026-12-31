// Optional production tool for the README and sharing page. All artwork is local.
import assert from 'node:assert/strict'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stories } from '../stories.mjs'
import runs from '../../records/replay-3.json' with { type: 'json' }
import results from '../../records/studio-3.json' with { type: 'json' }

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const QR = require('qrcode')
const jsQR = require('jsqr')
const { PNG } = require('pngjs')
const out = resolve(process.argv[2] || 'dist/art')
await mkdir(out, { recursive: true })
assert.equal((await readdir(out)).length, 0, 'Use an empty output directory')
const tests = runs.tasks.find((task) => task.id === 'indent-string').cases
const before = tests.find((c) => c.variant === 'original')
const after = tests.find((c) => c.variant === 'codex')
const weights = results.checks.penguins.bodyMassGrams

const browser = await chromium.launch({ executablePath: process.env.ARCBOLT_CHROMIUM })
const page = await browser.newPage({ deviceScaleFactor: 1, locale: 'en-US' })
const url = (file) => new URL(file, import.meta.url).href
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.on('requestfailed', (req) => errors.push([req.url(), req.failure()?.errorText]))
await page.route(/^https?:/, (route) => route.abort())

async function render(name, width, height) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((el) => el.decode()))
    await document.fonts.ready
    const qr = document.getElementById('qr')
    if (qr && (qr.width !== qr.naturalWidth || qr.width !== qr.height))
      throw Error('QR must be square and rendered at its native size')
    const title = document.querySelector('h1')
    const limit = document.querySelector('.graphic')
    if (limit && title.getBoundingClientRect().bottom > innerWidth * 0.406)
      throw Error('Poster headline is too long')
    if (document.body.scrollWidth > innerWidth + 1 || document.body.scrollHeight > innerHeight + 1)
      throw Error('Artwork overflow')
  })
  assert.deepEqual(errors, [])
  const file = join(out, name + '.jpg')
  const image = await page.screenshot({ type: 'jpeg', quality: 95, animations: 'disabled' })
  await writeFile(file, image, { flag: 'wx' })
  console.log(name, width, height)
  return file
}

async function verify(file, target) {
  // Read the actual encoded JPEG at several scales, including a phone preview.
  await page.goto(pathToFileURL(file).href)
  for (const width of [1080, 540, 360]) {
    const img = await page.evaluate(async (width) => {
      const photo = document.querySelector('img')
      await photo.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round((photo.naturalHeight * width) / photo.naturalWidth)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL().split(',')[1]
    }, width)
    const decoded = PNG.sync.read(Buffer.from(img, 'base64'))
    assert.equal(jsQR(decoded.data, decoded.width, decoded.height)?.data, target, file + ' · QR at ' + width)
  }
}

try {
  for (const zh of [false, true]) {
    const suffix = zh ? '-zh' : ''
    for (const [key, width, height] of [
      ['cover', 1920, 800],
      ['share', 1200, 630],
      ['story', 1080, 1920],
      ['portrait', 1080, 1440],
    ]) {
      await page.goto('about:blank')
      await page.setViewportSize({ width, height })
      await page.goto(url('card.html' + (zh ? '?lang=zh' : '')))
      await render(key + suffix, width, height)
    }
    await page.goto('about:blank')
    await page.setViewportSize({ width: 1080, height: 1440 })
    for (const story of stories(zh)) {
      const qr = await QR.toDataURL(story.target, { margin: 4, scale: 6, errorCorrectionLevel: 'M' })
      await page.goto(url('poster.html'))
      await page.evaluate((opts) => window.artwork(opts), { zh, story, qr, weights, before, after })
      const file = await render(story.id + suffix, 1080, 1440)
      await verify(file, story.target)
    }
  }
  console.log('Checked six QR destinations at 1080, 540 and 360 pixels.')
} finally {
  await browser.close()
}
