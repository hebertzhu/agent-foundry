import { getDocumentProxy, extractText } from 'unpdf'
export async function pages(bytes, t) {
  const pdf = await getDocumentProxy(bytes, {
    isEvalSupported: false,
    useWorkerFetch: false,
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    verbosity: 0,
  })
  try {
    if (pdf.numPages > 250)
      throw Error(t('Split the PDF into 250-page sections.', '请将 PDF 拆分为不超过 250 页的小文件。'))
    const pages = []
    let count = 0
    for (let i = 1; i <= pdf.numPages; i += 10) {
      const ids = Array.from({ length: Math.min(10, pdf.numPages + 1 - i) }, (_, k) => i + k)
      const part = await extractText(pdf, { pages: ids, mergePages: false })
      pages.push(...part.text)
      count += part.text.join('').length
      if (count > 2000000) throw Error(t('This PDF contains too much text.', '此 PDF 的文字超出可处理范围。'))
    }
    return { pages, partial: pages.some((s) => !s.trim()) }
  } finally {
    await pdf.loadingTask.destroy()
  }
}
