// Accept only decoded still frames. Drawing the bitmap into a new canvas removes
// EXIF before persistence. Keep the encoded image under the server's same limit.
export async function prepare(file) {
  if (!file || !/^image\/(?:jpeg|png|webp)$/.test(file.type) || !file.size || file.size > 12 * 1024 * 1024)
    throw Error('file')
  const bitmap = await createImageBitmap(file)
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 32000000) throw Error('pixels')
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    for (const limit of [1560, 1260, 960, 760, 520]) {
      const ratio = Math.min(1, limit / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(ratio * bitmap.width))
      canvas.height = Math.max(1, Math.round(ratio * bitmap.height))
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const src = canvas.toDataURL('image/webp', 0.84)
      if (src.length <= 540000 && /^data:image\/(?:webp|png);base64,/.test(src)) return src
    }
    throw Error('size')
  } finally {
    bitmap.close()
  }
}
