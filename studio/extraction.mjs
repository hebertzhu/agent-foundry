import { t, esc, cleanFileName, requireThat } from './common.mjs'
import { area, btn, label, check } from './ui.mjs'
import { loadFeature } from './inputs.mjs'
import { download } from './delivery.mjs'

export function fieldPicker() {
  return (
    '<div id="extract-picker" hidden>' +
    label(
      t('Fields to find, one per line', '要找的字段，每行一个'),
      area(
        'fields',
        '',
        'rows="4" maxlength="1200" required disabled placeholder="' +
          t('Order number&#10;Delivery date&#10;Confirmed price', '订单号&#10;到货日期&#10;确认单价') +
          '"',
      ),
      t(
        'List up to 12 fields. The model points to a passage. Arcbolt copies only text it can locate once in that passage. Unresolved values stay blank.',
        '最多 12 项。模型指出出处，工作台从对应片段中取回能唯一定位的原文。找不到或有歧义的值留空。',
      ),
    ) +
    '</div>'
  )
}
export function fieldSummary(fields) {
  if (!fields?.length) return ''
  const labels = Array.isArray(fields)
    ? fields.map((r) => r.label)
    : fields.split(/\r?\n/).filter((s) => s.trim())
  return '<p>' + t('Requested fields · ', '提取字段 · ') + esc(labels.join(' / ')) + '</p>'
}
function stateText(row) {
  if (row.comparison === 'same')
    return row.state === 'found'
      ? t('Same value and source in both readings', '两次取值和位置一致')
      : t('Both readings left blank', '两次均留空')
  if (row.comparison === 'different' && row.state === 'found')
    return t('Different readings, check source', '两次有分歧，请复核出处')
  if (row.comparison === 'revised' && row.state === 'found')
    return t('Revisited, check source', '已重新提取，请复核出处')
  const state = {
    found: t('Located in cited text', '已在所引片段定位'),
    blank: t('No explicit value returned', '未提供明确值'),
    omitted: t('The model skipped this field', '模型漏掉了这个字段'),
    absent: t('Quoted value not found as written', '未找到完全一致的原文'),
    duplicate: t('Several answers for this field', '模型给出了多个值'),
    ambiguous: t('Multiple matches in that passage', '同一片段中出现多次'),
    source: t('Missing or unknown citation', '出处缺失或不在选中范围'),
    partial: t('Only part of a number, date or code', '可能截断了数字、日期或编号'),
  }
  if (row.retained && row.state === 'blank') return t('Left blank as in the first pass', '沿用首稿留空')
  if (row.byLabel && !row.retained) return t('Located by the adjacent field name', '已按相邻字段名定位')
  return row.retained ? t('Kept from the first pass', '沿用首稿原文') : state[row.state]
}
export function passage(row, sources) {
  const src = sources.find((s) => s.key === row.ref)
  if (!src) return ''
  const start = row.start,
    end = start + row.value.length
  const around = (a, b) => esc(src.text.slice(a, b))
  return (
    '<blockquote class="extract-proof">' +
    (start > 56 ? '…' : '') +
    around(Math.max(0, start - 56), start) +
    '<mark>' +
    around(start, end) +
    '</mark>' +
    around(end, end + 56) +
    (end + 56 < src.text.length ? '…' : '') +
    '</blockquote>' +
    '<div class="row wrap">' +
    btn('ref-detail', 'Quote', row.ref, { c: 'meta', data: { key: row.ref }, size: 13 }) +
    '<small>' +
    esc(src.where) +
    '</small></div>'
  )
}
function compareField(job, row) {
  if (!row.comparison || row.comparison === 'same') return ''
  const originals = job.nodes
    .slice(0, 2)
    .map((n) =>
      passage(
        n.result.extraction.find((x) => x.id === row.id),
        job.sources,
      ),
    )
    .join('')
  const pair = job.nodes
    .slice(0, 2)
    .map((n, i) => {
      const r = n.result.extraction.find((x) => x.id === row.id)
      const name = i === 0 ? t('First read', '独立提取') : t('Premise check', '前提核对')
      return (
        '<p><strong>' +
        name +
        '</strong> · ' +
        (r.state === 'found' ? esc(r.value) + ' · ' + esc(r.ref) : stateText(r)) +
        '</p>'
      )
    })
    .join('')
  return (
    '<div class="callout"><strong>' +
    (row.comparison === 'different'
      ? t('Check the two readings', '请核对两次不同的结果')
      : t('Earlier readings', '前两次结果')) +
    '</strong>' +
    pair +
    (originals
      ? '<details><summary>' +
        t('Show original passages', '展开原文对照') +
        '</summary>' +
        originals +
        '</details>'
      : '') +
    '</div>'
  )
}
export function extractionView(job, node) {
  const rows = node.result.extraction,
    found = rows.filter((r) => r.state === 'found')
  const final = node === job.nodes.at(-1)
  const allow = final && (job.state === 'review' || (job.state === 'closed' && job.resolution === 'accepted'))
  const cards = rows
    .map(
      (row) =>
        '<div class="plan-output extracted-field"><small>' +
        esc(row.label) +
        '</small>' +
        compareField(job, row) +
        (row.state === 'found'
          ? '<strong class="pre">' +
            esc(row.value) +
            '</strong><small>' +
            stateText(row) +
            '</small>' +
            passage(row, job.sources)
          : '<p class="warning">' + t('Blank · ', '留空 · ') + stateText(row) + '</p>') +
        '</div>',
    )
    .join('')
  return (
    '<p><strong>' +
    found.length +
    ' / ' +
    rows.length +
    t(' values located', ' 项定位到原文') +
    '</strong></p>' +
    cards +
    (allow
      ? '<div class="row wrap">' +
        btn('save-fields', 'Download', t('Save fields as Excel', '导出字段表'), { c: 'quiet' }) +
        '<small>' +
        t(
          'Includes field values and source locations. Other source text stays out.',
          '含字段值和来源位置，不附其余原文。',
        ) +
        '</small></div>'
      : '')
  )
}
export function reviewBlanks(last) {
  const different = last.result.extraction.some((r) => r.comparison && r.comparison !== 'same')
  return (
    '<div class="callout" id="figure-check"><strong>' +
    t('Some fields need review', '还有字段需要核对') +
    '</strong><p>' +
    (different
      ? t(
          'Compare the highlighted alternatives with the original text. A matching quote can still answer a different question.',
          '请对照原文检查分歧和留空项。即便文字完全一致，也可能答非所问。',
        )
      : t(
          'Missing or uncertain values remain blank. Run the final step again, or confirm a partial export.',
          '未确认的值保留为空。你可以重做最后一步，也可以确认后导出不完整的表格。',
        )) +
    '</p>' +
    (last.revisionIssue
      ? '<p>' + t('Revision failed. The first pass was kept.', '修订未完成，已保留第一稿。') + '</p>'
      : '') +
    btn('fix-figures', 'RefreshCcw', t('Review another attempt', '准备重新提取'), { c: 'textual' }) +
    check(
      'checkedFigures',
      different
        ? t('I reviewed the differences and any blanks', '已核对分歧与空白项，保留本版')
        : t('I reviewed the blanks and want to keep this result', '已核对空白项，仍保留这一版'),
      false,
    ) +
    '</div>'
  )
}

export async function saveFields(job, reviewed) {
  const last = job?.nodes?.at(-1)?.result
  requireThat(
    last?.extraction && (job.state === 'review' || (job.state === 'closed' && job.resolution === 'accepted')),
    t('Open a finished extraction.', '请先打开已完成的字段提取。'),
  )
  requireThat(
    !last.notes?.length || reviewed || job.figuresReviewed,
    t('Check all highlighted fields first.', '请先核对已提示的字段。'),
  )
  const data = last.extraction.map((r) => {
    const source = job.sources.find((s) => s.key === r.ref)
    const value = source?.text.slice(r.start, r.start + r.value?.length)
    requireThat(
      r.state !== 'found' || (source && value === r.value),
      t('The evidence changed. Reopen this task.', '依据已变化，请重新打开任务。'),
    )
    return [r.label, value || '', stateText(r), source?.key || '', source?.where || '']
  })
  const file = {
    language: t('en', 'zh'),
    sheets: [
      {
        name: t('Fields', '原文字段'),
        header: [
          t('Field', '字段'),
          t('Source value', '原文值'),
          t('Check', '定位结果'),
          t('ID', '片段'),
          t('Location', '出处'),
        ],
        rows: data,
        widths: [26, 45, 29, 13, 40],
      },
    ],
  }
  await loadFeature('publish')
  const out = await globalThis.ArcPublish.create('xlsx', file)
  download(cleanFileName(job.title.slice(0, 60)) + '-fields.xlsx', out)
}
