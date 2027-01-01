import { ensure } from './process.mjs'

// Match every outgoing span to the saved report, then partition by document
// identity, never by display name or a model-provided label.
export function sourceGroups(work, data, sources) {
  ensure(
    data.scope && Number.isInteger(data.revision),
    'Save the work before extracting by document. / 请先保存成果。',
  )
  const stored = work.docs.read(data.scope)
  ensure(stored.revision === data.revision, 'The document has changed. / 材料已更改，请重新确认。')
  const groups = new Map()
  for (const entry of sources) {
    const file = entry.ref?.source
    const doc = stored.sources.find((src) => src.kind === 'text' && src.id === file)
    const unit = doc?.units.find((u) => u.line === entry.ref.line)
    ensure(
      unit && unit.text.includes(entry.text),
      'A passage no longer matches the original document. / 所选片段已与原始材料不符。',
    )
    if (!groups.has(file)) groups.set(file, { file, title: doc.name })
  }
  ensure(groups.size >= 1 && groups.size <= 20, 'Select 1–20 text documents. / 请选择 1 至 20 份文字材料。')
  return [...groups.values()]
}

export function sourceContext(job, node) {
  if (job.mode !== 'files') return job
  const sources = job.sources.filter((e) => e.ref?.source === node.file)
  ensure(
    node.file && sources.length && job.purpose === 'extract' && !node.deps.length,
    'Missing independent source',
  )
  return { ...job, sources, mode: 'solo', nodes: [node] }
}
