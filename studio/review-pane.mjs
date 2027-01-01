import { openLedger, updateLedger, copyLedger, downloadLedger } from './ledger.mjs'
import { local } from './storage.mjs'
import { t, fmt, esc, cut, displayName, locationLabel, requireThat, zh } from './common.mjs'
import {
  $,
  icon,
  btn,
  mini,
  check,
  label,
  area,
  field,
  select,
  cancel,
  submit,
  formValues,
  close,
  dialog,
} from './ui.mjs'
import {
  comparison,
  comparisonTitle,
  costs,
  rowId,
  operations,
  matchedKey,
  checkedPrice,
} from './compare.mjs'
import {
  priceMethod,
  priceTitle,
  money,
  emailCopy,
  differenceSheet,
  matchMethod,
  exportSpecial,
} from './review-export.mjs'
import { csv, download } from './delivery.mjs'
import { cleanFileName } from './common.mjs'
import { actionFrom, noteFrom } from './organize.mjs'
import { workingTable } from './adjustments.mjs'
import { viewDelta } from './versions.mjs'
import { renderValue } from './analysis.mjs'

const howMany = (source) => fmt((source.rows || source.units).length)
const action = (k, ic, name, data = {}) => btn(k, ic, name, { c: 'textual compact', data })
const typeIcon = {
  added: 'Plus',
  removed: 'Minus',
  changed: 'ArrowLeftRight',
  uncertain: 'CircleAlert',
  same: 'Check',
}
function tag(type) {
  return `<span class="delta-tag tag-${type}">${icon(typeIcon[type], 14)}${operations()[type]}</span>`
}
function moneyBlock(c) {
  const m = (v) => money(v, c.price.currency)
  const row = (name, before, now) =>
    `<div><span>${name}</span><span>${esc(before)}</span>${icon('ArrowRight', 14)}<strong>${esc(now)}</strong></div>`
  return `<section class="price-block">
  <div><small>${c.excluded ? t('Estimate · unresolved rows excluded', '暂估 · 不含待核对记录') : t('Budget impact', '预算变化')}</small><h3>${esc(priceTitle(c))}</h3>
    <p>${esc(priceMethod(c.price))}</p>
    <div class="row wrap">${action('price', 'Calculator', t('Edit inputs', '调整计算'))}${action('price-explain', 'Info', t('See calculation', '怎么算的'))}${action('ledger', 'Copy', t('Fill template text', '用复算值填模板'))}</div>
  </div>
  <div class="price-ledger">
    ${row(t('Quantity', '数量'), fmt(c.before.units), fmt(c.after.units))}
    ${row(t('Price', '单价'), m(c.before.rate), m(c.after.rate))}
    ${row(t('Total', '总额'), m(c.before.total), m(c.after.total))}
  </div>
  </section>`
}
function brief(r, e) {
  if (e.reason)
    return e.reason === 'duplicate'
      ? t('Duplicate identifier. Add another field.', '编号重复，可再加一列区分')
      : t('Identifier incomplete', '标识列有空值')
  if (!r.rule.keys)
    return e.type === 'changed'
      ? cut(e.from.text, 85) + ' → ' + cut(e.to.text, 85)
      : cut((e.to || e.from).text, 170)
  if (e.fields?.length) {
    const [i, j] = r.rule.values[e.fields[0]]
    const value = (v) => cut(String(v ?? ''), 48) || t('(empty)', '（空）')
    return (
      cut(r.before.headers[i], 30) +
      ' · ' +
      value(e.from.cells[i]) +
      ' → ' +
      value(e.to.cells[j]) +
      (e.fields.length > 1
        ? t(' + ' + (e.fields.length - 1) + ' more', ' 等 ' + e.fields.length + ' 项')
        : '')
    )
  }
  const a = matchedKey(r, e, 0),
    b = matchedKey(r, e, 1)
  if (a && b && a !== b) return a + ' → ' + b
  const s = e.to ? r.after : r.before
  const indexes = new Set(r.rule.keys.map((p) => p[e.to ? 1 : 0]))
  const row = e.to || e.from
  const i = row.cells.findIndex((v, k) => !indexes.has(k) && v !== '')
  if (i >= 0 && row.cells[i] !== 1) return cut(s.headers[i], 26) + ' · ' + cut(String(row.cells[i]), 78)
  return e.type === 'added'
    ? t('Only in the new version', '仅在新版')
    : e.type === 'removed'
      ? t('Only in the original', '仅在原版')
      : t('Matches', '一致')
}
export function initialReview(d) {
  const r = comparison(d)
  return {
    type: r.counts.same === r.entries.length ? 'same' : 'differences',
    offset: 0,
    q: '',
    selected: '',
    pending: false,
  }
}
function pstate(s) {
  return (s.difference ??= initialReview(s.report))
}
const pageSize = 32
function reviewList(s) {
  const state = pstate(s),
    r = comparison(s.report),
    done = new Set(s.report.reviewed)
  const q = state.q.toLowerCase().trim()
  const entries = r.entries.filter((e) => {
    if (state.type === 'differences' ? e.type === 'same' : e.type !== state.type) return false
    if (state.pending && done.has(rowId(e))) return false
    if (!q) return true
    return [e.from, e.to].some(
      (row) => row && (row.cells || [row.text]).some((v) => String(v).toLowerCase().includes(q)),
    )
  })
  state.filtered = entries
  state.offset = Math.max(0, Math.min(state.offset, Math.floor((entries.length - 1) / pageSize) * pageSize))
  const start = state.offset,
    end = Math.min(entries.length, start + pageSize)
  const line = (src, row) => (row ? locationLabel(src, row.line) : '—')
  const button = (e, index) => {
    const id = rowId(e),
      seen = done.has(id)
    const a = line(r.before, e.from),
      b = line(r.after, e.to)
    const title = r.rule.keys ? matchedKey(r, e, undefined, 72) : e.to ? b : a
    return `<button type="button" class="review-line ${seen ? 'reviewed' : ''}" data-do="inspect-diff" data-pos="${index + start}" data-diff="${id}">
      ${tag(e.type)}<b>${esc(title)}</b><span class="diff-brief">${esc(brief(r, e))}</span><small>${esc(a)} ${icon('ArrowRight', 13)} ${esc(b)}</small>
      ${seen ? '<span class="seen-tick" aria-label="' + t('Reviewed', '已核对') + '">' + icon('CircleCheck', 17) + '</span>' : icon('ChevronRight', 15)}
    </button>`
  }
  return `<div class="review-lines">${entries.slice(start, end).map(button).join('') || '<p class="empty">' + (q ? t('No records match your search.', '没有匹配的记录。') : state.pending ? t('All items in this view have been reviewed.', '这里的记录已全部核对。') : t('No items in this view.', '这里还没有记录。')) + '</p>'}</div>
    <div class="review-pager"><span aria-live="polite">${entries.length ? fmt(start + 1) + '–' + fmt(end) + t(' of ', ' / ') + fmt(entries.length) : ''}</span>
    ${entries.length > pageSize ? btn('diff-page', 'ChevronLeft', t('Previous', '上一页'), { data: { by: -1 }, c: 'quiet compact', disabled: start === 0 }) + btn('diff-page', 'ChevronRight', t('Next', '下一页'), { data: { by: 1 }, c: 'quiet compact', disabled: end >= entries.length }) : ''}</div>`
}
export function changesView(s) {
  const d = s.report
  if (!d.comparison) return ''
  const r = comparison(d),
    c = r.counts,
    price = costs(r, d.price),
    state = pstate(s)
  const desc = [r.before, r.after]
    .map(
      (src) =>
        `<span title="${esc(displayName(src))}">${esc(cut(displayName(src), 45))} <b>${howMany(src)}</b></span>`,
    )
    .join(icon('ArrowRight', 14))
  const labels = { differences: t('All changes', '全部变化'), ...operations() }
  const tabs = Object.keys(labels)
    .map((key) => {
      const n = key === 'differences' ? r.entries.length - c.same : c[key]
      if (!n && key !== state.type) return ''
      return btn('diff-tab', '', labels[key] + ' ' + fmt(n), {
        data: { key },
        c: 'diff-tab' + (key === state.type ? ' selected' : ''),
        extra: 'aria-pressed="' + (key === state.type) + '" ',
      })
    })
    .join('')
  const table = !!r.rule.keys
  return `<section class="review-paper">
    <div class="match-title"><div class="row wrap source-pair">${desc}</div>${action('match-existing', 'SlidersHorizontal', t('Edit rules', '调整规则'))}</div>
    <h2>${esc(comparisonTitle(r))}</h2>
    <p class="rule-hint">${esc(cut(matchMethod(r), 240))}</p>
    ${price ? moneyBlock(price) : ''}
    <div class="row wrap review-actions">
    ${table ? (price ? action('out-budget', 'FileSpreadsheet', t('Budget & updated list', '预算与最新清单')) : action('price', 'Calculator', t('Calculate budget', '算预算'))) + action('lookup', 'TableProperties', t('Bring in columns', '补充字段')) : ''}
    ${table && c.added + c.removed + c.changed ? action('use-workbook', 'FileUp', t('Fill template', '填入模板')) : ''}${action('email-copy', 'Mail', t('Draft email', '起草邮件'))}${action('delta-csv', 'Download', t('All changes · CSV', '全部变化 · CSV'))}
    </div>
    <div class="review-filters"><div class="tabs-diff">${tabs}</div></div>
    <div class="review-search"><label>${icon('Search', 15)}${field('diff-search', state.q, 'type="search" maxlength="160" aria-label="' + t('Find a record', '查找记录') + '" placeholder="' + (table ? t('Search both tables', '搜索两张表的内容') : t('Search both texts', '搜索两份正文')) + '"')}</label>
    ${check('not-reviewed', t('Unreviewed only', '只看未核对'), state.pending)}
    ${d.reviewed.length ? '<small>' + fmt(d.reviewed.length) + t(' reviewed', ' 条已核对') + '</small>' : ''}
    </div>
    <div id="compare-rows">${reviewList(s)}</div>
  </section>`
}

function detail(s, pos) {
  const state = pstate(s),
    r = comparison(s.report)
  const e = state.filtered?.[pos]
  if (!e) return close()
  const key = rowId(e),
    done = s.report.reviewed.includes(key)
  const marked = (i, k) => e.fields?.some((index) => r.rule.values[index][i] === k)
  const columns = (row, src, i) =>
    row.cells.map(
      (v, k) =>
        `<div class="${marked(i, k) ? 'highlight' : ''}"><dt>${esc(src.headers[k])}</dt><dd>${esc(String(v)) || '<span class="faint">' + t('Blank', '空白') + '</span>'}</dd></div>`,
    )
  const part = (row, src, i) => {
    const heading = i ? t('Now', '现在') : t('Before', '原来')
    if (!row)
      return `<section><small>${heading}</small><b>${esc(displayName(src))}</b><p class="empty">${e.reason ? t('No reliable one-to-one match', '无法唯一配对') : t('No corresponding entry', '没有对应项')}</p></section>`
    const content = row.cells
      ? '<dl>' + columns(row, src, i).join('') + '</dl>'
      : '<p class="pre">' + esc(row.text) + '</p>'
    const data = {
      src: src.id,
      line: row.line,
      col: row.cells ? (e.fields?.length ? r.rule.values[e.fields[0]][i] : r.rule.keys[0][i]) : 0,
    }
    return `<section><small>${heading} · ${esc(locationLabel(src, row.line))}</small><b>${esc(displayName(src))}</b>${content}<div class="row wrap">${action('source', 'Eye', t('View source', '查看原文'), data)}${row.cells ? action('review-fix', 'Pencil', t('Correct a value', '修正数据'), data) : ''}</div></section>`
  }
  const reason = e.reason
    ? '<p class="hint">' +
      esc(brief(r, e)) +
      ' · ' +
      t('The rows stay separate until the ID is unique.', '在编号唯一之前，原表和新表分别保留每一行。') +
      '</p>'
    : ''
  const step = (i, labelText, ico) =>
    btn('inspect-diff', ico, labelText, {
      c: 'quiet',
      hidden: true,
      data: { pos: pos + i },
      disabled: !state.filtered[pos + i],
    })
  const note =
    !r.rule.keys && e.type === 'changed'
      ? '<small>' +
        t(
          'Adjacent edits are paired by position. Check whether they refer to the same subject.',
          '相邻修改按位置并排显示，是否对应同一件事请核对原文。',
        ) +
        '</small>'
      : ''
  const top = `<div class="row wrap between">${tag(e.type)}<div class="row">${step(-1, t('Previous', '上一条'), 'ChevronLeft')}${fmt(pos + 1)} / ${fmt(state.filtered.length)}${step(1, t('Next', '下一条'), 'ChevronRight')}</div></div>`
  state.selected = key
  state.position = pos
  dialog(
    r.rule.keys ? matchedKey(r, e, undefined, 100) : t('Compare text', '对照正文'),
    top +
      reason +
      note +
      '<div class="diff-detail">' +
      part(e.from, r.before, 0) +
      part(e.to, r.after, 1) +
      '</div>' +
      (local
        ? action('ask-change', 'Sparkles', t('Ask about this change', '请 AI 解读这处变化'), { key })
        : ''),
    action('review-note', 'NotebookPen', t('Keep note', '保存笔记')) +
      action('review-task', 'ListChecks', t('Assign task', '设为待办')) +
      btn(
        'mark-reviewed',
        done ? 'RotateCcw' : 'Check',
        done ? t('Reopen', '重新核对') : t('Mark reviewed', '标记已核对'),
        { c: done ? 'outline' : 'primary' },
      ),
    { c: 'match-dialog' },
  )
}
function priceDialog(s) {
  const c = s.report.price || {
    quantity: 1,
    reserve: 0,
    old: '',
    now: '',
    round: 'round',
    currency: zh ? 'CNY' : 'USD',
  }
  const names = {
    USD: 'USD · $',
    CNY: 'CNY · ¥',
    EUR: 'EUR · €',
    GBP: 'GBP · £',
    JPY: 'JPY',
    HKD: 'HKD',
    CAD: 'CAD',
    AUD: 'AUD',
    INR: 'INR',
  }
  const amount = (name, desc) =>
    label(
      desc,
      field(
        name,
        c[name],
        'type="number" inputmode="decimal" required step="0.0001" min="0" max="1000000000"',
      ),
    )
  const html = `<p>${t('Count each unique record once. Duplicate and missing IDs are excluded on both sides.', '每条唯一记录计一次，排除两边编号重复或缺失的记录。')}</p>
    <div class="pair">${label(t('Units per record', '每条记录需要几件'), field('quantity', c.quantity, 'type="number" required min="1" max="100000" step="1"'))}
    ${label(t('Extra allowance (%)', '预留比例（%）'), field('reserve', c.reserve, 'type="number" required min="0" max="1000" step="0.0001"'))}</div>
    <div class="pair">${amount('old', t('Original unit price', '原单价'))}${amount('now', t('New unit price', '新单价'))}</div>
    <div class="pair">${label(t('Currency', '币种'), select('currency', names, c.currency))}${label(t('Round quantity', '数量取整'), select('round', { round: t('Nearest', '四舍五入'), ceil: t('Up', '向上取整'), floor: t('Down', '向下取整') }, c.round))}</div>
    <div id="estimate-price" class="pair-score" role="status"></div>`
  dialog(
    t('Calculate budget', '计算预算'),
    html,
    (s.report.price ? action('drop-price', 'Trash2', t('Remove calculation', '移除计算')) : '') +
      cancel() +
      submit(t('Apply', '应用'), 'Check'),
    { form: 'price' },
  )
  previewPrice(s, $('dialog').querySelector('form'))
}
function previewPrice(s, form) {
  const box = $('estimate-price')
  if (!box) return
  try {
    const v = costs(comparison(s.report), formValues(form))
    box.textContent =
      fmt(v.before.units) +
      ' → ' +
      fmt(v.after.units) +
      t(' units · ', ' 件 · ') +
      priceTitle(v) +
      (v.excluded ? ' · ' + t('Excluded ', '已排除 ') + fmt(v.excluded) : '')
  } catch {
    box.textContent = t('Enter both unit prices to see the impact.', '输入两边单价后可预览变化。')
  }
}
function showCost(s) {
  const r = comparison(s.report),
    c = costs(r, s.report.price),
    p = c.price
  const eq = ([
    name,
    x,
  ]) => `<section><h3>${name}</h3><p>(${fmt(x.n)} × ${p.quantity}) × (1 + ${p.reserve}%) → <b>${fmt(x.units)}</b></p>
    <p>${fmt(x.units)} × ${money(x.rate, p.currency)} = <b>${money(x.total, p.currency)}</b></p></section>`
  dialog(
    priceTitle(c),
    `<p>${priceMethod(p)}</p>
    <div class="diff-detail">${[
      [t('Before', '原预算'), c.before],
      [t('Now', '新预算'), c.after],
    ]
      .map(eq)
      .join('')}</div>
    <p>${t('Quantity change at the old rate', '数量变化，按原价计算')}　<b>${money(c.volume, p.currency)}</b></p>
    <p>${t('Price change at the new volume', '单价变化，按新数量计算')}　<b>${money(c.rate, p.currency)}</b></p>
    ${c.excluded ? '<p class="hint">' + t('Rows excluded pending review', '已排除的待核对行') + ' · ' + fmt(c.excluded) + '</p>' : ''}`,
    action('price', 'Calculator', t('Edit inputs', '调整计算')) +
      btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
    { c: 'medium' },
  )
}
function asEmail(s) {
  const content = emailCopy(s.report)
  dialog(
    t('Email draft', '邮件草稿'),
    label(t('Subject', '主题'), field('subject', content.subject, 'required maxlength="400"')) +
      label(
        t('Message', '正文'),
        area('message', content.lines.join('\n\n'), 'rows="13" maxlength="30000" required'),
      ) +
      '<small>' +
      t(
        'Generated from this comparison. Edits here apply only to this download. Nothing will be sent.',
        '根据本次对照起草。这里的修改只用于本次下载，不会发送邮件。',
      ) +
      '</small>',
    cancel() + submit(t('Save as Word', '保存为 Word'), 'Download'),
    { form: 'email', c: 'medium' },
  )
}
export function dataView(s) {
  if (!s.report.outputTable) return ''
  const a = workingTable(s.report, s.report.outputTable)
  const start = Math.min(s.outputStart || 0, Math.max(0, a.rows.length - 1)),
    n = a.rows.length
  const row = (list, tag) =>
    '<tr>' + list.map((x) => '<' + tag + '>' + esc(cut(String(x), 250)) + '</' + tag + '>').join('') + '</tr>'
  return `<section class="result-table"><div class="row wrap between"><h2>${fmt(n)} ${t('rows', '行')} · ${fmt(a.headers.length)} ${t('columns', '列')}</h2>
   <div class="row wrap">${action('use-workbook', 'FileUp', t('Fill template', '填入模板'))}${action('data-csv', 'Download', t('Save result · CSV', '结果表 · CSV'))}</div></div>
   <div class="few-lines" role="region" tabindex="0" aria-label="${t('Result table', '结果表')}"><table><thead>${row(a.headers, 'th')}</thead><tbody>${a.rows
     .slice(start, start + 20)
     .map((r) => row(r.cells, 'td'))
     .join('')}</tbody></table></div>
   <div class="review-pager">${fmt(start + 1)}–${fmt(Math.min(n, start + 20))} / ${fmt(n)} ${btn('data-page', 'ChevronLeft', t('Back', '上一页'), { c: 'quiet compact', data: { by: -20 }, disabled: !start })}${btn('data-page', 'ChevronRight', t('Next', '下一页'), { c: 'quiet compact', data: { by: 20 }, disabled: start + 20 >= n })}</div>
  </section>`
}

export function versionBanner(s) {
  const d = s.report,
    v = d.previous
  if (!v) return ''
  const info = v.stats
    .map((a) => {
      const b = s.stats.get(a.view)
      const delta = viewDelta(a, b)
      const item = `<p>${esc(a.headline)} ${icon('ArrowRight', 13)} ${esc(b?.headline || t('Analysis removed', '分析已移除'))}</p>`
      if (!b) return item
      const format = (g, stat) =>
        g ? renderValue(g.value, stat.perc, stat.decimals) + ' (' + fmt(g.n) + ')' : '—'
      const changes = delta.changes
        .slice(0, 80)
        .map(
          (row) =>
            `<tr><td>${esc(row.label)}</td><td>${format(row.before, a)}</td><td>${format(row.after, b)}</td></tr>`,
        )
        .join('')
      const status =
        delta.total || delta.used || delta.changes.length
          ? t('Figures changed', '分组或数值有变')
          : delta.incomplete
            ? t('Partial comparison', '仅比较部分分组')
            : t('Same figures', '数值一致')
      return `<details ${!v.reviewed && (delta.total || delta.used || delta.changes.length) && v.stats.length === 1 ? 'open' : ''}><summary>${esc(a.label)} · ${status} · ${renderValue(a.total, a.perc, a.decimals)} → ${renderValue(b.total, b.perc, b.decimals)}</summary>
      ${item}<small>${t('Included rows', '计入行数')} ${fmt(a.used)} → ${fmt(b.reasons.used)}</small>
      ${changes ? `<div class="few-lines"><table><thead><tr><th>${t('Group', '分组')}</th><th>${t('Before (rows)', '原值（行）')}</th><th>${t('After (rows)', '新值（行）')}</th></tr></thead><tbody>${changes}</tbody></table></div>` : ''}
      ${delta.incomplete || delta.changes.length > 80 ? '<small>' + t('First 80 differences shown. Old data covers ', '最多显示前 80 项差异，原版已保留 ') + fmt(a.groups.length) + ' / ' + fmt(a.n) + t(' groups. Check the original.', ' 个分组，请对照原版。') + '</small>' : ''}
    </details>`
    })
    .join('')
  const back =
    v.id && s.info.documents.some((x) => x.id === v.id)
      ? action('open', 'History', t('Previous version', '打开原版'), { id: v.id })
      : ''
  const pending = v.reviewed
    ? t('Update reviewed', '已复核本次更新')
    : t('Check the updated version', '更新后，请复核结论')
  return `<section class="previous-box ${v.reviewed ? 'complete' : ''}"><h3>${icon(v.reviewed ? 'CircleCheck' : 'History')}${pending}</h3>
   <p>${esc(v.title)} · ${esc(new Date(v.updated).toLocaleDateString(zh ? 'zh-CN' : 'en-US'))}</p>
   ${info}
   ${v.notes || v.tasks || v.edits ? `<small>${t('Left with the previous version', '保留在原版')} · ${fmt(v.notes)} ${t('notes and drafts', '条说明及草稿')} · ${fmt(v.tasks)} ${t('tasks', '项待办')} · ${fmt(v.edits)} ${t('corrections', '处手动修正')}</small>` : ''}
   <div class="row wrap">${back}${action('accept-update', v.reviewed ? 'RotateCcw' : 'Check', v.reviewed ? t('Reopen', '重新复核') : t('Mark reviewed', '标记已复核'))}</div></section>`
}
export function reviewEvents(s, { draw, change, editCell, editItem }) {
  function paint() {
    const out = $('compare-rows')
    if (out) out.innerHTML = reviewList(s)
  }
  function record(task) {
    const state = pstate(s),
      e = state.filtered[state.position],
      r = comparison(s.report)
    const src = e.to ? r.after : r.before
    const ref = { source: src.id, line: (e.to || e.from).line }
    const text = [operations()[e.type], r.rule.keys ? matchedKey(r, e) : '', brief(r, e)]
      .filter(Boolean)
      .join(' · ')
    const value = task ? actionFrom(t('Check ', '核对 ') + text, ref) : noteFrom({ text, ref })
    editItem(s, null, task ? 'task' : 'note', value)
  }
  const actions = {
    'accept-update': () => change((d) => (d.previous.reviewed = !d.previous.reviewed)),
    'diff-tab': ({ key }) => {
      const state = pstate(s)
      state.type = key
      state.offset = 0
      draw(true)
      document.querySelector('[data-do="diff-tab"].selected')?.focus({ preventScroll: true })
    },
    'diff-page': ({ by }) => {
      pstate(s).offset += Number(by) * pageSize
      paint()
      $('compare-rows').scrollIntoView({ block: 'nearest' })
    },
    'inspect-diff': ({ pos }) => detail(s, +pos),
    'review-note': () => record(false),
    'review-task': () => record(true),
    'review-fix': (data) => editCell(s, data),
    'mark-reviewed': () => {
      const state = pstate(s),
        key = state.selected,
        was = s.report.reviewed.includes(key),
        index = state.position
      requireThat(
        was || s.report.reviewed.length < 5000,
        t('Review up to 5,000 records per comparison.', '每份对照最多记录 5,000 个核对标记。'),
      )
      change((d) => (d.reviewed = was ? d.reviewed.filter((v) => v !== key) : [...d.reviewed, key]))
      close()
      const element =
        document.querySelector('[data-diff="' + key + '"]') ||
        document.querySelector('[data-pos="' + index + '"]')
      element?.focus({ preventScroll: true })
    },
    price: () => priceDialog(s),
    ledger: () => openLedger(s.report),
    'ledger-preset': ({ key }) => {
      updateLedger(s.report, 'preset', key)
    },
    'ledger-insert': ({ key }) => {
      updateLedger(s.report, 'insert', key)
    },
    'copy-ledger': () => copyLedger(s.report),
    'price-explain': () => showCost(s),
    'drop-price': () => {
      change((d) => {
        d.price = null
        d.drafts.forEach((v) => (v.stale = true))
        if (d.previous) d.previous.reviewed = false
      })
      close()
    },
    'email-copy': () => asEmail(s),
    'out-budget': () =>
      dialog(
        t('Budget & updated list', '预算与最新清单'),
        '<p>' +
          t(
            'This Excel file includes your calculation, all columns of the updated list, row numbers and up to 25 removed IDs. Added and changed rows are highlighted. Unresolved records are listed separately.',
            'Excel 含计算方法、最新清单所有列、行号和最多 25 个移除编号。新增与变化行会高亮，待核对记录另列。',
          ) +
          '</p>',
        cancel() + submit(t('Download Excel', '下载 Excel'), 'Download'),
        { form: 'budget' },
      ),
    'delta-csv': () =>
      dialog(
        t('All changes · CSV', '全部变化 · CSV'),
        '<p>' +
          t(
            'Includes all changes, not just the filter. The file contains identifiers, positions, changed values or text, and review marks. Each changed field gets a row.',
            '包含所有变化，不受当前筛选影响。文件含编号、位置、前后值或正文和核对标记。每个变动字段一行。',
          ) +
          '</p>',
        cancel() + submit(t('Download CSV', '下载 CSV'), 'Download'),
        { form: 'delta-csv' },
      ),
    'data-csv': () => {
      const a = workingTable(s.report, s.report.outputTable)
      download(
        cleanFileName(s.report.title) + '.csv',
        new Blob([csv({ header: a.headers, rows: a.rows.map((r) => r.cells) })], {
          type: 'text/csv;charset=utf-8',
        }),
      )
    },
    'data-page': ({ by }) => {
      s.outputStart = (s.outputStart || 0) + Number(by)
      draw(true)
    },
  }
  return {
    actions,
    forms: {
      ledger: () => downloadLedger(s.report),
      price: (form) => {
        const value = checkedPrice(formValues(form))
        costs(comparison(s.report), value)
        change((d) => {
          d.price = value
          d.drafts.forEach((v) => (v.stale = true))
          if (d.previous) d.previous.reviewed = false
        })
        close()
      },
      email: async (form) => {
        const data = formValues(form)
        requireThat(
          data.subject.trim() && data.message.trim(),
          t('Complete both fields.', '请填写主题和正文。'),
        )
        await exportSpecial(s.report, 'email', download, {
          subject: data.subject,
          lines: data.message.split(/\n\n+/),
        })
        close()
      },
      budget: async () => {
        await exportSpecial(s.report, 'budget', download)
        close()
      },
      'delta-csv': () => {
        download(
          cleanFileName(s.report.title) + '-changes.csv',
          new Blob([csv(differenceSheet(s.report))], { type: 'text/csv;charset=utf-8' }),
        )
        close()
      },
    },
    onInput: (n) => {
      if (n.form?.dataset.submit === 'ledger' && n.name === 'template') updateLedger(s.report)
      if (n.form?.dataset.submit === 'price') previewPrice(s, n.form)
      if (n.name === 'diff-search' || n.name === 'not-reviewed') {
        const v = pstate(s)
        if (n.name === 'diff-search') v.q = n.value
        else v.pending = n.checked
        v.offset = 0
        paint()
      }
    },
  }
}
