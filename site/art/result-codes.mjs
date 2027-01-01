// Only the small bitmaps ship to browsers. Generation is optional, like the other posters.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { selections, comparePath, siteURL } from '../result-links.mjs'

const QR = createRequire(import.meta.url)('qrcode')
const images = {}
for (const cn of [false, true]) {
  for (const ids of selections) {
    const link = siteURL(cn, comparePath(ids))
    const { size, data } = QR.create(link, { errorCorrectionLevel: 'M' }).modules
    const bytes = Buffer.alloc(Math.ceil(data.length / 8))
    data.forEach((bit, i) => {
      if (bit) bytes[i >> 3] |= 1 << (i & 7)
    })
    images[link] = [size, bytes.toString('base64')]
  }
}
await writeFile(
  new URL('../assets/result-codes.json', import.meta.url),
  JSON.stringify(images, null, 2) + '\n',
)
console.log(Object.keys(images).length, 'comparison codes')
