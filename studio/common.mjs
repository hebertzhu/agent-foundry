import { normalizeSearchText, scoreQueryMatch, insertRankedSearchResult } from './ranking.mjs'

export let zh = false
export function language(cn) {
  zh = Boolean(cn)
  if (typeof document !== 'undefined') document.documentElement.lang = zh ? 'zh-CN' : 'en'
}
export const t = (en, cn) => (zh ? cn : en)
export const id = () => crypto.randomUUID()
export function requireThat(ok, message) {
  if (!ok) throw new Error(message)
}
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const cut = (s, n = 96) => (s.length > n ? [...s].slice(0, n - 1).join('') + '…' : s)
export const tidy = (s) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
export const size = (s) => new TextEncoder().encode(s).byteLength
export const fmt = (n, digits = 2) =>
  n == null ? '—' : new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', { maximumFractionDigits: digits }).format(n)
export const integer = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi
export function ranked(items, query, toString, limit = 40, fuzzy = true) {
  const value = normalizeSearchText(query).slice(0, 200)
  if (!value) return items.slice(0, limit)
  const results = []
  const words = value.split(' ')
  for (const item of items) {
    const label = toString(item)
    const normalized = normalizeSearchText(label)
    let total = 0
    for (const word of words) {
      const score = scoreQueryMatch({
        value: normalized,
        query: word,
        exactBase: 0,
        prefixBase: 10,
        boundaryBase: 30,
        includesBase: 80,
        fuzzyBase: fuzzy ? 300 : undefined,
      })
      if (score === null) {
        total = null
        break
      }
      total += score
    }
    if (total !== null) insertRankedSearchResult(results, { item, score: total, tieBreaker: label }, limit)
  }
  return results.map((r) => r.item)
}
export const limits = Object.freeze({
  sources: 20,
  file: 16 * 1024 * 1024,
  archive: 48 * 1024 * 1024,
  rows: 50000,
  cols: 256,
  cells: 400000,
  chars: 2000000,
  records: 50000,
  export: 24 * 1024 * 1024,
  field: 30000,
})
export function locationLabel(source, line) {
  const key =
    {
      row: t('Row', '行'),
      line: t('Line', '行'),
      page: t('Page', '页'),
      paragraph: t('Paragraph', '段'),
      slide: t('Slide', '张'),
    }[source.unit] || t('Line', '行')
  return zh ? '第 ' + line + ' ' + key : key + ' ' + line
}
export function rangeInfo(src) {
  if (!src?.range) return ''
  const { from, to } = src.range
  return (
    t('Selection only · rows ', '仅选区 · 第 ') +
    fmt(from) +
    '–' +
    fmt(to) +
    t(' · ', ' 行 · ') +
    fmt(src.rows.length) +
    t(' nonempty rows', ' 条非空记录')
  )
}
export const displayName = (src) => src.name + (src.tab ? ' · ' + src.tab : '')
export const titleFor = (kind) =>
  ({
    compare: t('Compare versions', '版本对照'),
    table: t('Data report', '数据报告'),
    actions: t('Action list', '行动清单'),
    brief: t('Source brief', '资料简报'),
  })[kind] || 'Arcbolt'
export const timestamp = (n) =>
  new Date(n).toLocaleString(zh ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
export const refLabel = (sources, ref) => {
  if (!ref) return t('Added by you', '手动补充')
  const s = sources.find((x) => x.id === ref.source)
  return s ? displayName(s) + ' · ' + locationLabel(s, ref.line) : t('Source unavailable', '来源不可用')
}
export function original(sources, ref) {
  const s = sources.find((x) => x.id === ref?.source)
  if (!s) return ''
  if (s.kind === 'text') return s.units.find((x) => x.line === ref.line)?.text || ''
  const row = s.rows.find((x) => x.line === ref.line)
  return row ? s.headers.map((h, i) => h + ' = ' + (row.cells[i] ?? '')).join(' · ') : ''
}
export const cleanFileName = (v) =>
  (
    tidy(v)
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/[. ]+$/, '')
      .slice(0, 80) || 'Arcbolt'
  ).replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i, 'Arcbolt-$&')
