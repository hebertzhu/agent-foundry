import { tidy, esc, cut, t, requireThat } from './common.mjs'
import { blank } from './analysis.mjs'
import { btn, label, field, check, area } from './ui.mjs'

function rawGroups(table, view) {
  const keys = new Set()
  for (const r of table.rows) {
    const v = tidy(r.cells[view.key])
    if (!blank(v)) keys.add(v)
    if (keys.size > 300 || v.length > 300) return null
  }
  for (const [k] of view.mapping?.pairs || []) keys.add(k)
  return keys.size <= 300 ? [...keys] : null
}
export function groupControls(table, v) {
  if (v.key < 0 || v.period !== 'raw') return ''
  const keys = rawGroups(table, v)
  if (!keys?.length)
    return (
      '<small class="muted">' +
      t(
        'Custom groups work with 1–300 distinct short labels.',
        '选择含 1 到 300 个不同短标签的分组列后，可自定义分类。',
      ) +
      '</small>'
    )
  const lookup = new Map(v.mapping?.pairs || [])
  const labels = [...new Set(lookup.values())].map((v) => '<option value="' + esc(v) + '"></option>').join('')
  return `<details class="mapping" ${v.mapping ? 'open' : ''}>
    <summary>${t('Combine categories', '合并或重命名分组')} · ${keys.length}</summary>
    ${label(t('New group name', '新分组名称'), field('group-name', v.mapping?.name || '', 'maxlength="100" placeholder="' + t('e.g. Priority', '例如，紧急程度') + '"'))}
    <div class="group-rows">
    ${keys.map((k, i) => `<label title="${esc(k)}"><span>${esc(cut(k, 72))}</span>${field('category-' + i, lookup.get(k) || '', 'data-valuekey="' + esc(k) + '" list="categories" maxlength="300" placeholder="' + t('Keep original', '保留原值') + '"')}</label>`).join('')}
    </div><datalist id="categories">${labels}</datalist>
    ${check('require-group', t('Require a category for every non-empty value', '每个非空原值都要指定分类'), v.mapping?.strict ?? true)}
    <div class="row wrap between">${btn('reset-groups', 'RotateCcw', t('Clear assignments', '清除分类'), { c: 'textual' })}${btn('paste-groups', 'Clipboard', t('Paste two columns', '粘贴两列对照表'), { c: 'textual' })}</div>
    <div id="group-paste" hidden>
      ${label(t('Original value and category, tab-separated (no header)', '粘贴原值和新分类两列，不含表头，用制表符分隔'), area('group-text', '', 'rows="4" maxlength="100000"'))}
      ${btn('apply-group-paste', 'Check', t('Fill matching rows', '填入对应行'))}
    </div></details>`
}
export function readGroups(form) {
  const name = tidy(form.elements['group-name']?.value)
  const pairs = [...form.querySelectorAll('[data-valuekey]')]
    .filter((n) => tidy(n.value))
    .map((n) => [n.dataset.valuekey, tidy(n.value)])
  if (!name && !pairs.length) return null
  return { name, pairs, strict: form.elements['require-group'].checked }
}
export function fillGroups(form, clear = false) {
  const boxes = new Map([...form.querySelectorAll('[data-valuekey]')].map((n) => [n.dataset.valuekey, n]))
  if (clear) {
    form.elements['group-name'].value = ''
    for (const b of boxes.values()) b.value = ''
    form.elements['group-text'].value = ''
    return
  }
  const entries = form.elements['group-text'].value.split(/\r?\n/).filter((v) => v.trim())
  requireThat(entries.length > 0, t('Paste rows first.', '请先粘贴数据。'))
  const changes = new Map()
  for (const line of entries) {
    const [k, v, ...extra] = line.split('\t').map(tidy)
    requireThat(
      boxes.has(k) && v && v.length <= 300 && !extra.length && !changes.has(k),
      t('Unknown, repeated or invalid row · ', '未匹配、重复或无效的行 · ') + cut(line, 80),
    )
    changes.set(k, v)
  }
  for (const [k, v] of changes) boxes.get(k).value = v
  form.querySelector('#group-paste').hidden = true
}
