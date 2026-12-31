import { t, id, fmt, tidy, displayName, refLabel, requireThat, ranked, esc } from './common.mjs'
import { describe, analyze } from './analysis.mjs'
import { materialIndex } from './organize.mjs'
import { btn } from './ui.mjs'

export const aims = () => ({
  brief: t('Answer with citations', '引用材料回答'),
  analysis: t('Plan spreadsheet analyses', '按需求做统计'),
  actions: t('Extract editable tasks', '提取可编辑待办'),
  write: t('Write from a request', '按要求起草'),
})
export function suggestedGoal(purpose) {
  return {
    brief: t(
      'Summarize the main points. Cite the sources and flag gaps.',
      '提炼关键结论，引用原文并标出信息缺口。',
    ),
    analysis: t('Choose a useful grouping and summarize the main metric.', '选择合适的分组，汇总主要指标。'),
    actions: t(
      'Identify the action items. Leave unspecified owners and dates blank.',
      '提取明确的行动项，未定负责人或日期留空。',
    ),
    write: t('Draft a short update for my team.', '给团队写一份简洁的进展说明。'),
  }[purpose]
}
export function availableAims(s) {
  const d = s.report
  const all = aims()
  if (!d.sources.some((x) => x.kind === 'table')) delete all.analysis
  if (!d.sources.some((x) => x.kind === 'text') && !d.notes.length && !d.actions.length) delete all.actions
  if (!d.sources.length && !d.notes.length && !d.actions.length) delete all.brief
  return all
}
function sheets(report) {
  return report.sources
    .filter((x) => x.kind === 'table')
    .map((src, i) => {
      const fields = describe(src).map((c) => ({
        name: c.name,
        type: c.empty ? 'empty' : c.date ? 'date' : c.number ? 'number' : 'text',
      }))
      return {
        key: 'S' + (i + 1),
        where: t('Worksheet ', '工作表 ') + (i + 1),
        hint: displayName(src),
        table: src.id,
        text: JSON.stringify(fields),
      }
    })
}
function textParts(report, q) {
  const all = []
  for (const src of report.sources.filter((x) => x.kind === 'text')) {
    for (const unit of src.units) {
      const ref = { source: src.id, line: unit.line }
      const chunks = unit.text.match(/[\s\S]{1,750}/gu) || []
      for (const [i, text] of chunks.entries()) {
        const where =
          refLabel(report.sources, ref) +
          (chunks.length > 1 ? ' (' + (i + 1) + '/' + chunks.length + ')' : '')
        if (text.trim()) all.push({ ref, where, text })
      }
    }
  }
  const ordered = q ? ranked(all, q, (x) => x.text, 60, false) : all
  return { entries: ordered.slice(0, 60), total: q ? ordered.length : all.length }
}
export function scopeOptions(s, purpose, q = '') {
  const d = s.report
  if (purpose === 'write') return { total: 0, entries: [] }
  if (purpose === 'analysis') {
    const entries = sheets(d)
    return { entries, total: entries.length }
  }
  const raw = textParts(d, q)
  let entries = raw.entries,
    total = raw.total
  if (!q && purpose === 'brief' && (d.views.length || d.notes.some((n) => n.tag !== 'quote') || !raw.total)) {
    entries = materialIndex(d, s.stats, '', 60)
    total = Math.max(
      entries.length,
      d.views.reduce((n, v) => n + 1 + s.stats.get(v.id).groups.length, 0) +
        d.notes.length +
        d.actions.length +
        raw.total,
    )
  } else if (!raw.total && !q) {
    entries = materialIndex(d, new Map(), '', 60)
    total = d.notes.length + d.actions.length
  }
  return { total, entries: entries.map((entry, i) => ({ ...entry, key: 'S' + (i + 1) })) }
}
export function scopeHTML(s, purpose, q = '') {
  const { entries, total } = scopeOptions(s, purpose, q)
  s.toSend = entries
  if (purpose === 'write')
    return (
      '<p class="hint">' +
      t(
        'No files or excerpts are attached. This draft has no source checks.',
        '仅根据你填写的要求起草，不附带文件或原文，无资料引用。',
      ) +
      '</p>'
    )
  const sheet = purpose === 'analysis'
  const instructions = sheet
    ? t(
        'Only send column names and inferred types. File names stay here. The model suggests settings. Arcbolt calculates values locally.',
        '仅发送表头和推测的数据类型，不发送文件名与明细。模型建议分组和筛选，数字由本机计算。',
      )
    : t('Review source names and the exact excerpts below.', '请检查原文件名和下面的具体片段。')
  const canSearch = !sheet && s.report.sources.some((x) => x.kind === 'text')
  return `<p class="muted">${instructions}</p>
    ${canSearch ? '<div class="row wrap filter-scope"><input name="scope-query" type="search" value="' + esc(q) + '" maxlength="120" aria-label="' + t('Filter original excerpts', '过滤原文片段') + '" placeholder="' + t('Find relevant original passages', '检索材料原文') + '">' + btn('filter-scope', 'Search', t('Find', '查找'), { c: 'quiet' }) + '</div>' : ''}
    <div class="row between"><strong>${t('Evidence to send', '将发送的材料')}</strong>${btn('toggle-refs', '', t('Select all / clear', '全选或清空'), { c: 'textual' })}</div>
    ${total > entries.length || (q && entries.length === 60) ? '<p class="warning">' + t('Only the previewed excerpts are included. Additional passages or groups are omitted.', '仅包含下方预览，部分原文或分组未列入。') + '</p>' : ''}
    <div class="refs">${entries.map((e) => `<label><input class="ref-toggle" type="checkbox" name="send-${e.key}" checked><div><small>${e.key} · ${esc(e.where)} ${esc(e.hint)}</small><p>${esc(e.text)}</p></div></label>`).join('') || '<p>' + t('Nothing matched. Try a different search.', '没有匹配的材料，请换个关键词。') + '</p>'}</div>`
}
export function previewSettings(report, result) {
  const planned = []
  for (const proposed of result.views) {
    const src = report.sources.find((s) => s.id === proposed.table)
    requireThat(src?.kind === 'table', t('Worksheet missing.', '工作表不可用。'))
    const col = (name) => {
      if (name === null) return -1
      const i = src.headers.indexOf(name)
      requireThat(i >= 0, t('Column has changed · ', '表头已变化 · ') + name)
      return i
    }
    const { title, op, period, chart, sort } = proposed
    const v = {
      id: id(),
      source: src.id,
      title,
      op,
      period,
      chart,
      sort,
      key: col(proposed.key),
      secondary: col(proposed.secondary),
      metric: op === 'count' ? 0 : col(proposed.metric),
      filters: proposed.filters.map((f) => ({ col: col(f.column), test: f.test, value: f.value })),
    }
    const stat = analyze(src, v)
    planned.push({ v, stat })
  }
  return planned
}
export function plannedHTML(job, n, doc) {
  if (n.result?.views) {
    if (doc && n === job.nodes.at(-1) && job.state === 'review') {
      try {
        return previewSettings(doc, n.result)
          .map(
            ({ stat }) =>
              '<div class="callout"><strong>' +
              esc(stat.headline) +
              '</strong><p>' +
              esc(stat.method) +
              '</p><small>' +
              fmt(stat.reasons.used) +
              t(' rows counted locally', ' 行由本机计算') +
              '</small></div>',
          )
          .join('')
      } catch (e) {
        return '<p class="warning">' + esc(e.message) + '</p>'
      }
    }
    return n.result.views
      .map(
        (v) =>
          '<p>' +
          esc(
            [
              v.sheet,
              v.title,
              v.key,
              v.secondary,
              v.metric,
              v.op,
              v.period,
              v.sort,
              ...v.filters.map((f) => [f.column, f.test, f.value].join(' ')),
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          '</p>',
      )
      .join('')
  }
  if (n.result?.items) {
    return (
      n.result.items
        .map(
          (v) =>
            '<p>' +
            esc(v.text) +
            '</p><div class="row wrap">' +
            btn('ref-detail', 'Quote', v.ref, { c: 'meta', data: { key: v.ref } }) +
            '<small>' +
            esc(
              [v.owner || t('Owner pending', '负责人待定'), v.due || t('Due date pending', '时间待定')].join(
                ' · ',
              ),
            ) +
            '</small></div>',
        )
        .join('') || '<p>' + t('No definite assignments found.', '没有发现明确的待办。') + '</p>'
    )
  }
  return ''
}
export function newTasks(report, flow) {
  const seen = new Set(report.actions.map((a) => tidy(a.text)))
  return flow.nodes.at(-1).result.items.flatMap((i) => {
    if (seen.has(tidy(i.text))) return []
    seen.add(tidy(i.text))
    let ref = flow.sources.find((e) => e.key === i.ref)?.ref || null
    if (
      ref &&
      !report.sources.some((s) => s.id === ref.source && (s.units || s.rows).some((r) => r.line === ref.line))
    )
      ref = null
    return [{ text: i.text, owner: i.owner, due: i.due, done: false, ref, id: id(), origin: 'ai' }]
  })
}
