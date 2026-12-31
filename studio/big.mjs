// Dedicated worker. No IndexedDB, local bridge or model calls in this entry.
import { language, t, requireThat, cut, limits } from './common.mjs'
import { parseCSV, decode } from './inputs.mjs'
import { tableChanges, matchedKey, comparisonTitle } from './compare.mjs'
import { suggestMatch } from './matching.mjs'
import { differenceSheet } from './review-export.mjs'
import { csv } from './delivery.mjs'

const emit = (kind, data = {}) => self.postMessage({ kind, ...data })
let sources, result
async function open(files) {
  const tables = []
  for (const f of files) {
    emit('progress', { label: t('Reading ', '正在读取 ') + f.name })
    requireThat(
      f.size <= limits.file && /\.(?:csv|tsv)$/i.test(f.name),
      t('Use CSV or TSV up to 16 MiB each.', '每份 CSV 或 TSV 请限制在 16 MiB 内。'),
    )
    const text = decode(new Uint8Array(await f.arrayBuffer()))
    requireThat(!text.includes('\0'), t('This looks like a binary file.', '请使用 CSV 或 TSV 文本文件。'))
    const capacity = {
      rows: 350000,
      cells: 1500000,
      message: t(
        'Each file can have up to 350,000 rows, 256 columns and 1.5 million cells.',
        '每份文件上限为 35 万行、256 列和 150 万格。',
      ),
    }
    const a = parseCSV(f.name, text, /\.tsv$/i.test(f.name) ? '\t' : '', capacity)
    tables.push(a)
  }
  sources = tables
  const [a, b] = tables
  emit('setup', {
    pair: tables.map((s) => ({ ...s, rows: s.rows.slice(0, 3), n: s.rows.length })),
    rule: suggestMatch(a, b),
  })
}
function run(rule) {
  result = null
  const a = sources.find((s) => s.id === rule.before),
    b = sources.find((s) => s.id === rule.after)
  emit('progress', { label: t('Comparing records…', '正在逐行对照…') })
  const then = performance.now()
  result = tableChanges(a, b, rule)
  const ms = Math.round(performance.now() - then)
  emit('result', { counts: result.counts, ms, title: comparisonTitle(result) })
}
function page({ offset, q, tab }) {
  const found = []
  let total = 0
  const query = q.trim().toLowerCase()
  for (let i = 0; i < result.entries.length; i++) {
    const e = result.entries[i]
    if (tab === 'changes' ? e.type === 'same' : tab !== e.type) continue
    if (
      query &&
      ![e.from, e.to].some((row) => row?.cells.some((v) => String(v).toLowerCase().includes(query)))
    )
      continue
    if (total++ < offset || found.length >= 25) continue
    const item = { id: i, type: e.type, old: e.from?.line, now: e.to?.line, name: matchedKey(result, e) }
    if (e.fields?.length) {
      const [l, r] = result.rule.values[e.fields[0]]
      item.value =
        cut(result.before.headers[l], 30) + ' · ' + cut(e.from.cells[l], 64) + ' → ' + cut(e.to.cells[r], 64)
    }
    if (e.reason)
      item.value =
        e.reason === 'duplicate'
          ? t('Duplicate identifier', '编号重复')
          : t('Incomplete identifier', '编号不完整')
    found.push(item)
  }
  emit('page', { found, total })
}
function save() {
  const chunks = []
  let bytes = 0,
    since = 0
  const append = (s) => {
    const blob = new Blob([s])
    bytes += blob.size
    requireThat(
      bytes <= 100 * 1024 * 1024,
      t('The change file exceeds 100 MiB. Compare fewer columns.', '变化明细超过 100 MiB，请减少比较字段。'),
    )
    chunks.push(blob)
  }
  const title = differenceSheet({}, [], result)
  append(csv(title))
  let batch = []
  for (const e of result.entries) {
    if (e.type === 'same') continue
    batch.push(e)
    since += e.fields?.length || 1
    if (since < 1500) continue
    const sheet = differenceSheet({}, batch, result)
    const text = csv(sheet)
    append(text.slice(text.indexOf('\n') + 1))
    since = 0
    batch = []
  }
  if (batch.length) {
    const text = csv(differenceSheet({}, batch, result))
    append(text.slice(text.indexOf('\n') + 1))
  }
  emit('download', { blob: new Blob(chunks, { type: 'text/csv;charset=utf-8' }) })
}
self.onmessage = async ({ data }) => {
  try {
    switch (data.kind) {
      case 'open':
        language(data.zh)
        return await open(data.files)
      case 'run':
        return run(data.rule)
      case 'save':
        return save()
      case 'page':
        return page(data)
      case 'row':
        return emit('row', { entry: result.entries[data.id] })
    }
  } catch (e) {
    emit('error', { message: e.message, source: data.kind })
  }
}
