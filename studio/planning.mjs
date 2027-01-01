import { lookupScope } from './table-answer.mjs'
import { calculationScope } from './calculation.mjs'
import { scopeForChanges } from './comparison-scope.mjs'
import { workingTable } from './adjustments.mjs'
import { t, id, fmt, tidy, displayName, refLabel, requireThat, ranked, esc } from './common.mjs'
import { describe, analyze, ops, periods, tests } from './analysis.mjs'
import { materialIndex } from './organize.mjs'
import { btn } from './ui.mjs'

export const aims = () => ({
  brief: t('Answer with citations', '引用材料回答'),
  extract: t('Fill a table from original text', '从原文提取字段填表'),
  calculate: t('Calculate from source numbers', '用材料里的数字列式计算'),
  lookup: t('Ask about selected rows', '查表回答问题'),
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
    extract: t(
      'Find the requested fields in the current text. Leave unresolved values blank.',
      '按字段逐项查找，以最新确认的信息为准，未明确的值留空。',
    ),
    calculate: t(
      'What is the change from the earlier amount to the latest amount?',
      '最新金额比上次变化了多少？',
    ),
    lookup: t('How many rows match the criteria?', '符合条件的记录有几条？'),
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
  if (!d.sources.some((x) => x.kind === 'text')) delete all.extract
  if (!d.sources.length) delete all.calculate
  if (!d.sources.some((x) => x.kind === 'table')) {
    delete all.analysis
    delete all.lookup
  }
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
  if (!q && d.board && ['brief', 'extract'].includes(purpose)) {
    const entries = materialIndex(d, s.stats, '', 60)
    const kept = d.board.items.reduce((n, item) => n + item.kept.length, 0)
    return { entries, total: Math.max(kept, entries.length), board: true, kept }
  }
  const raw = textParts(d, q)
  if (purpose === 'calculate') return calculationScope(d, raw, q)
  if (purpose === 'extract')
    return { ...raw, entries: raw.entries.map((item, i) => ({ ...item, key: 'S' + (i + 1) })) }
  if (purpose === 'brief' && d.comparison) return scopeForChanges(s, q, raw)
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
function describeEntry(e) {
  if (!e.view && !e.table) return ''
  try {
    const x = JSON.parse(e.text)
    if (e.table && Array.isArray(x)) {
      if (x.every((c) => typeof c === 'string')) return x.join('  ·  ')
      const names = {
        date: t('date', '日期'),
        number: t('number', '数值'),
        text: t('text', '文本'),
        empty: t('empty', '空列'),
      }
      return x.map((c) => c.name + ' (' + (names[c.type] || c.type) + ')').join(' · ')
    }
    if (!x.display) return ''
    if (x.group != null) return x.group + ' · ' + x.display + ' · ' + fmt(x.n) + t(' rows', ' 条')
    if (!x.counts) return ''
    const labels = {
      used: t('Used', '计入'),
      filtered: t('Filtered out', '已筛除'),
      missing: t('Missing', '缺少数值'),
      invalid: t('Invalid', '无法解析'),
      undated: t('No date', '日期缺失'),
    }
    const counts = Object.entries(x.counts)
      .filter(([k, n]) => n || k === 'used')
      .map(([k, n]) => (labels[k] || k) + ' ' + fmt(n))
      .join(' · ')
    const coverage =
      x.totalGroups > x.shown
        ? t(' · Showing ', ' · 已列出 ') + x.shown + '/' + x.totalGroups + t(' groups', ' 组')
        : ''
    return (
      t('Overall ', '总体 ') +
      x.display +
      ' · ' +
      fmt(x.rowsRead) +
      t(' rows', ' 条记录') +
      ' · ' +
      counts +
      coverage
    )
  } catch {
    return ''
  }
}
export function excerpt(e, checkable = false, selected = true) {
  const shown = describeEntry(e)
  const title = esc(e.key) + ' · ' + esc(e.where)
  const hint =
    checkable && e.hint ? ' · ' + esc(e.hint) + t(' (local name only)', '（文件名仅本机显示）') : ''
  const content = '<small>' + title + hint + '</small><p class="pre">' + esc(shown || e.text) + '</p>'
  const body = checkable
    ? '<label><input class="ref-toggle" type="checkbox" name="send-' +
      esc(e.key) +
      '"' +
      (selected ? ' checked' : '') +
      '><div>' +
      content +
      '</div></label>'
    : content
  const raw = shown
    ? '<details><summary>' +
      t('Exact data', '查看准确数据') +
      '</summary><pre>' +
      esc(e.text) +
      '</pre></details>'
    : ''
  return '<div class="source-excerpt">' + body + raw + '</div>'
}
export function scopeHTML(s, purpose, q = '') {
  if (purpose === 'lookup') return lookupScope(s, excerpt)
  const { entries, total, omitted, board, kept } = scopeOptions(s, purpose, q)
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
  const active = new Set(s.report.views.map((v) => v.source))
  const changes = purpose === 'brief' && s.report.comparison
  const selected = (e) =>
    e.select ??
    (board && !kept ? false : !sheet || active.has(e.table) || (entries.length === 1 && !active.size))
  const instructions = board
    ? (kept
        ? t('Using your selected quotes.', '使用你已选用的引文。')
        : t(
            'No quotes selected. Review the matches below before sending.',
            '尚未选用原文，请逐条检查下方候选。',
          )) +
      t(
        ' Source names are included. Searching replaces this selection with matches from all text.',
        '会带上文件名。输入搜索词会改为从全部正文取材。',
      )
    : purpose === 'calculate'
      ? t(
          'The model selects numbers and operations. This device computes the result. Review the text, column headings and rows below. Up to 500 numbers. Use a dot for decimals and a comma for thousands.',
          '模型选数字和运算方式，本机负责计算。请核对下方正文、列名和行，合计最多 500 个数字。使用小数点和千位逗号。',
        ) +
        (omitted
          ? t(
              ' Oversized rows or tables with very wide headings were left out.',
              ' 超长行或表头过宽的表格已略过。',
            )
          : '')
      : purpose === 'extract'
        ? t(
            'Only text passages are available here. Check the source names and selected text.',
            '仅提供正文片段。请检查文件名和选中的原文。',
          )
        : changes
          ? t(
              'Only the local summary starts selected. Check any individual excerpts to include. Row details cover selected columns only.',
              '默认只选中本机复算摘要。需要附上原文时逐项勾选，单行明细只列出参与对照的字段。',
            )
          : sheet
            ? t(
                'Only send column names and inferred types. File names stay here. The model suggests settings. Arcbolt calculates values locally.',
                '仅发送表头和推测的数据类型，不发送文件名与明细。模型建议分组和筛选，数字由本机计算。',
              )
            : t('Review source names and the exact excerpts below.', '请检查原文件名和下面的具体片段。')
  const canSearch =
    purpose === 'calculate' || changes || (!sheet && s.report.sources.some((x) => x.kind === 'text'))
  return `<p class="muted">${instructions}</p>
    ${canSearch ? '<div class="row wrap filter-scope"><input name="scope-query" type="search" value="' + esc(q) + '" maxlength="120" aria-label="' + t('Filter original excerpts', '过滤原文片段') + '" placeholder="' + t('Find relevant original passages', '检索材料原文') + '">' + btn('filter-scope', 'Search', t('Find', '查找'), { c: 'quiet' }) + '</div>' : ''}
    <div class="row between"><strong>${t('Evidence to send', '将发送的材料')}</strong>${btn('toggle-refs', '', t('Select all / clear', '全选或清空'), { c: 'textual' })}</div>
    ${total > entries.length || (q && entries.length === 60) ? '<p class="warning">' + t('Only the previewed excerpts are included. Additional passages or groups are omitted.', '仅包含下方预览，部分原文或分组未列入。') + '</p>' : ''}
    ${sheet && entries.length > 1 ? '<p class="hint">' + t('Only sheets used by your analyses start selected. Check any others you need.', '默认仅勾选当前分析用到的表，其他表可按需选择。') + '</p>' : ''}
    <div class="refs">${entries.map((e) => excerpt(e, true, selected(e))).join('') || '<p>' + t('Nothing matched. Try a different search.', '没有匹配的材料，请换个关键词。') + '</p>'}</div>`
}
export function previewSettings(report, result) {
  const planned = []
  for (const proposed of result.views) {
    const src = workingTable(report, proposed.table)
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
      ...(op === 'ratio' ? { denominator: col(proposed.denominator) } : {}),
      filters: proposed.filters.map((f) => ({ col: col(f.column), test: f.test, value: f.value })),
    }
    const stat = analyze(src, v)
    requireThat(
      !stat.issues.unmatched,
      t(
        'The suggested exclusion did not match any rows. Review it first. ',
        '建议排除的条件没有命中任何行，请先复核。',
      ) + stat.filters,
    )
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
    const orders = {
      desc: t('Largest first', '从高到低'),
      asc: t('Smallest first', '从低到高'),
      order: t('Source order', '按原表顺序'),
      name: t('By label', '按分组名称'),
    }
    const charts = {
      trend: t('Line chart', '折线图'),
      pie: t('Pie chart', '饼图'),
      bar: t('Bar chart', '条形图'),
    }
    return n.result.views
      .map((v) => {
        const by = [v.key, v.secondary].filter(Boolean).join(' / ')
        const when = v.period !== 'raw' ? periods()[v.period] : ''
        const group = by ? [by, when].filter(Boolean).join(' · ') : t('All rows', '所有行')
        const measure =
          v.op === 'count'
            ? ops().count
            : [v.metric, v.denominator && '÷ ' + v.denominator, ops()[v.op]].filter(Boolean).join(' ')
        const filters = v.filters
          .map((f) => [f.column, tests()[f.test], f.value].filter(Boolean).join(' '))
          .join(t(' and ', '，'))
        const order = v.sort === 'name' && when ? t('Chronological', '按时间顺序') : orders[v.sort]
        return `<div class="plan-output"><strong>${esc(v.title || measure)}</strong>
      <p>${esc([charts[v.chart], group, measure, order].filter(Boolean).join(' · '))}</p>
      ${filters ? '<small>' + esc(filters) + '</small>' : ''}</div>`
      })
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
