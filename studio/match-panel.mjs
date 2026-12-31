import { t, fmt, esc, requireThat, cut, displayName } from './common.mjs'
import { $, btn, mini, cancel, check, dialog, label, select, submit, close, icon } from './ui.mjs'
import { compareReport, outputReport } from './report.mjs'
import { workingTable } from './adjustments.mjs'
import { checkComparison, tableChanges } from './compare.mjs'
import {
  betterMatch,
  guessHeader,
  joinTable,
  mappedColumns,
  preferredPair,
  stackTables,
  suggestMatch,
  withHeader,
} from './matching.mjs'

const optionsFor = (a, used, selected) =>
  Object.fromEntries(a.headers.flatMap((v, i) => (used.has(i) && i !== selected ? [] : [[i, cut(v, 70)]])))
const heading = (k) => (k === 0 ? t('Before', '原来') : t('After', '现在'))
function previewSide(x, i) {
  const a = x.pair[i],
    base = x.originals.find((t) => t.id === a.id)
  const tabs = x.originals.filter((u) => u.kind === a.kind)
  const many = tabs.length > 2 && !x.edit
  const title = heading(i)
  const field = many
    ? select(
        'side-' + i,
        Object.fromEntries(
          tabs.filter((u) => u.id !== x.pair[1 - i].id).map((v) => [v.id, cut(displayName(v), 70)]),
        ),
        a.id,
        'aria-label="' + title + '"',
      )
    : `<b>${esc(cut(displayName(a), 62))}</b>`
  let html = `<div class="side-head"><span>${title}</span>${field}</div>`
  if (a.kind === 'text')
    return `<section>${html}<small>${fmt(a.units.length)} ${t('text units', '段正文')}</small><p>${esc(cut(a.units[0].text, 120))}</p></section>`
  if (!x.edit && !x.large && base.headerLine) {
    const lines = [
      { cells: base.headers, line: base.headerLine },
      ...base.rows.slice(0, Math.min(base.rows.length - 1, 80)),
    ]
    const names = Object.fromEntries(
      lines.map((row) => [
        row.line,
        t('Row ', '第 ') +
          row.line +
          t('', ' 行') +
          ' · ' +
          cut(row.cells.filter(Boolean).slice(0, 4).join(' / '), 54),
      ]),
    )
    html += `<label class="hdr-line"><span>${t('Header', '表头')}</span>${select('head-' + i, names, a.headerLine)}</label>`
  }
  const rows = a.rows.slice(0, 3),
    seen = a.headers
      .map((_, i) => i)
      .filter((k) => rows.some((r) => r.cells[k] !== '') || !/^(Column|列)\s*\d+$/i.test(a.headers[k]))
  return `<section>${html}<div class="few-lines" role="region" aria-label="${title}" tabindex="0"><table><thead><tr><th>#</th>${seen.map((k) => '<th>' + esc(cut(a.headers[k], 24)) + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr><th>' + r.line + '</th>' + seen.map((k) => '<td>' + esc(cut(String(r.cells[k] ?? ''), 32)) + '</td>').join('') + '</tr>').join('')}</tbody></table></div>
    <small>${fmt(a.n ?? a.rows.length)} ${t('rows', '行')} · ${fmt(a.headers.length)} ${t('columns', '列')}</small></section>`
}
function columnRow(x, group, index) {
  const { keys, values } = x.rule
  const p = x.rule[group][index]
  return `<div class="map-row">${x.pair
    .map((a, i) => {
      const used = new Set(keys.map((c) => c[i]))
      if (group === 'values') for (const q of values) used.add(q[i])
      const title =
        heading(i) + ' · ' + (group === 'keys' ? t('Match', '标识') : t('Value', '数值')) + ' ' + (index + 1)
      return select(
        group + '-' + index + '-' + i,
        optionsFor(a, used, p[i]),
        p[i],
        'aria-label="' + title + '"',
      )
    })
    .join(icon('ArrowRight', 15))}
  ${group === 'keys' && keys.length === 1 ? '<span></span>' : mini('remove-column', 'X', t('Remove field', '移除此列'), { group, index })}</div>`
}
function firstAvailable(x, group) {
  const used = group === 'keys' ? x.rule.keys : [...x.rule.keys, ...x.rule.values]
  const has = ([i, j]) => !used.some((q) => q[0] === i || q[1] === j)
  const free = x.pair.map((a, i) => a.headers.findIndex((v, k) => !used.some((p) => p[i] === k)))
  if (free.includes(-1) || (group === 'keys' && used.length >= 16)) return
  return mappedColumns(...x.pair).find(has) || free
}
function optionsPanel(x) {
  const [a, b] = x.pair
  const rule = x.rule
  const c = x.large ? null : tableChanges(a, b, rule, true).counts
  const better = !x.large && betterMatch(a, b, rule, c)
  const add = (group, txt) =>
    firstAvailable(x, group) ? btn('add-column', 'Plus', txt, { data: { group }, c: 'textual compact' }) : ''
  const countLabel = c && t(fmt(c.matched) + ' pairs found', '已匹配 ' + fmt(c.matched) + ' 对')
  const note = rule.values.length
    ? t('Compare values in ' + rule.values.length + ' fields', '另比对 ' + rule.values.length + ' 个字段的值')
    : t('Compare membership only', '只看新增和移除')
  return `<div class="match-controls">
    <div class="row between wrap"><h3>${t('How do you identify the same record?', '哪几列能认出同一条记录？')}</h3>${add('keys', t('Add identifier', '再加一列'))}</div>
    ${rule.keys.map((_, i) => columnRow(x, 'keys', i)).join('')}
    <div class="row wrap rule-options">${check('match-digits', t('Ignore leading zeros on numeric IDs', '纯数字编号忽略前导零'), rule.digits)}${check('match-fold', t('Ignore letter case in IDs', '编号不区分大小写'), rule.fold)}${check('match-trim', t('Ignore outer spaces in IDs', '忽略编号首尾空格'), rule.trim)}</div>
    ${better ? `<div class="pair-suggest">${icon('Lightbulb')}<span>${t('If 2 and 0002 mean the same ID, ignoring leading zeros finds ' + fmt(better.matched) + ' pairs.', '如果 2 与 0002 是同一编号，忽略前导零可匹配 ' + fmt(better.matched) + ' 对。')}</span>${btn('try-digits', '', t('Apply', '应用'), { c: 'textual' })}</div>` : ''}
    ${c ? `<div class="pair-score" role="status"><strong>${countLabel}</strong><span>${t('Added ', '新增 ') + fmt(c.added)}</span><span>${t('Removed ', '移除 ') + fmt(c.removed)}</span>${c.changed ? '<span>' + t('Changed ', '有变化 ') + fmt(c.changed) + '</span>' : ''}${c.uncertain ? '<em>' + t('Check ' + fmt(c.uncertain) + ' ambiguous rows', fmt(c.uncertain) + ' 行重号或空号，需核对') + '</em>' : ''}</div>` : '<p class="pair-score">' + t('Large file mode · Select identifiers, then compare all rows. This window is temporary. Save your results before closing.', '大表模式 · 确认识别列后将核对全部行。仅在当前窗口处理，请在关闭前下载结果。') + '</p>'}
    <details class="fields-fold" ${x.expanded ? 'open' : ''}><summary>${note} · ${t('Choose fields', '选择字段')}</summary>
    <p class="faint">${t('Only the paired columns below are compared. Identifier formatting is handled above.', '只对照下方配对字段的值，编号格式按上方规则处理。')}</p>
    ${rule.values.map((_, i) => columnRow(x, 'values', i)).join('')}
    <div class="row wrap">${add('values', t('Add field', '再比一列'))}${btn('reset-fields', 'RefreshCcw', t('Match by name', '按同名列匹配'), { c: 'textual compact' })}${rule.values.length ? btn('clear-fields', '', t('Membership only', '只看增减'), { c: 'textual compact' }) : ''}</div></details>
  </div>`
}
export function renderSetup(x, focus = '') {
  const [a] = x.pair
  const y = $('dialog').querySelector('.dlg-body')?.scrollTop || 0
  const hasTabs =
    !x.edit && ['table', 'text'].every((k) => x.originals.filter((v) => v.kind === k).length >= 2)
  const html = `${hasTabs ? '<div class="row wrap">' + select('pair-kind', { table: t('Compare tables', '比较表格'), text: t('Compare text', '比较正文') }, a.kind, 'aria-label="' + t('Material type', '材料类型') + '"') + '</div>' : ''}
  <div class="pair-sources">${previewSide(x, 0)}${mini('swap-pair', 'ArrowLeftRight', t('Swap sides', '交换前后顺序'), {}, 'outline')}${previewSide(x, 1)}</div>
  ${a.kind === 'table' ? optionsPanel(x) : '<p class="faint">' + t('Compare extracted text in reading order. Blank lines and formatting are ignored. Adjacent edits are shown together.', '按提取顺序对照正文，略过空行和排版。相邻编辑放在一起展示。') + '</p>'}
  ${x.edit ? '<small>' + t('New rules reset row review marks. Existing notes and tasks stay.', '更改规则后需要重新核对，已有笔记和待办会保留。') + '</small>' : ''}`
  dialog(
    t('Compare versions', '版本对照'),
    html,
    cancel() +
      submit(x.edit ? t('Update comparison', '更新对照') : t('View changes', '查看变化'), 'ArrowRight'),
    { form: 'match', c: 'match-dialog' },
  )
  const body = $('dialog').querySelector('.dlg-body')
  body.scrollTop = y
  if (focus)
    $('dialog')
      .querySelector('[name="' + focus + '"]')
      ?.focus({ preventScroll: true })
}
function autoFields(x) {
  x.rule.values = mappedColumns(...x.pair).filter(
    ([i, j]) => !x.rule.keys.some((p) => p[0] === i || p[1] === j),
  )
}
function reset(x, base, side) {
  x.pair[side] = base.kind === 'text' ? base : withHeader(base, guessHeader(base))
  x.rule = suggestMatch(...x.pair)
}
export function setupMatch(
  s,
  { sources = s.sources, edit = false, goal = s.prompt, ai = false, old = null, mode = '' } = {},
) {
  const originals = edit ? s.report.sources.map((src) => workingTable(s.report, src.id)) : sources
  const v = edit ? s.report.comparison : null
  const pair = v
    ? [v.before, v.after].map((k) => originals.find((u) => u.id === k))
    : preferredPair(originals, mode).map((a) => (a.kind === 'table' ? withHeader(a) : a))
  requireThat(pair.length === 2, t('Add two tables or two documents.', '请放入两张表或两份文档。'))
  const x = (s.pairing = {
    originals,
    edit,
    pair,
    goal,
    ai,
    old,
    rule: v ? structuredClone(v) : suggestMatch(...pair),
  })
  if (old?.comparison?.keys && x.rule.keys) {
    const oldTable = old.sources.find((v) => v.id === old.comparison.after)
    const locate = ([, j]) => pair.map((sheet) => sheet.headers.indexOf(oldTable.headers[j]))
    const keys = old.comparison.keys.map(locate)
    if (keys.every((p) => !p.includes(-1))) {
      Object.assign(x.rule, {
        keys,
        trim: !!old.comparison.trim,
        fold: old.comparison.fold,
        digits: old.comparison.digits,
      })
      autoFields(x)
    }
  }
  renderSetup(x)
}

function changeSetup(s, n) {
  const x = s.pairing
  x.expanded = $('dialog').querySelector('.fields-fold')?.open
  const [group, i, j] = n.name.split('-')
  if (n.name === 'pair-kind') {
    x.pair = preferredPair(x.originals, n.value).map((u) => (u.kind === 'table' ? withHeader(u) : u))
    x.rule = suggestMatch(...x.pair)
  } else if (group === 'side') {
    reset(
      x,
      x.originals.find((a) => a.id === n.value),
      +i,
    )
  } else if (group === 'head') {
    x.pair[i] = withHeader(
      x.originals.find((a) => a.id === x.pair[i].id),
      +n.value,
    )
    x.rule = suggestMatch(...x.pair)
  } else if (group === 'keys' || group === 'values') {
    x.rule[group][i][j] = +n.value
    if (group === 'keys') {
      x.rule.values = x.rule.values.filter(([a, b]) => !x.rule.keys.some((k) => k[0] === a || k[1] === b))
    }
  } else if (group === 'match') x.rule[i] = n.checked
  else return
  renderSetup(x, n.name)
}
function stackSetup(s) {
  const all = s.stacking
  const first = all.find((v) => v.on)
  requireThat(first, t('Select a first table.', '请至少选择一张表。'))
  const selected = all.filter((a) => a.on)
  const table = first.table
  const counts = selected.map((v) => v.table.rows.length).reduce((n, m) => n + m, 0)
  const html = `<p>${t('Append in this order. The first selected sheet defines the fields. Missing columns stay blank.', '按顺序追加。以第一张选中的表为准，按列名对齐。缺少的列留空。')}</p>
  <div class="stack-sheets">${all.map(({ table: a, on }, i) => check('stack-' + i, cut(displayName(a), 90) + ' · ' + fmt(a.rows.length), on)).join('')}</div>
  <h3>${t('Keep these columns', '保留以下字段')}</h3><div class="choose-field">${table.headers.map((h, i) => check('keep-' + i, cut(h, 70), s.stackFields?.has(h) ?? true)).join('')}</div>
  <p class="faint">${t('Adds a source name and a row number to each record.', '会在每行末尾附上来源和行号。')} ${fmt(counts)} ${t('total rows', '行合计')}</p>`
  dialog(
    t('Combine rows', '合并明细'),
    html,
    cancel() + submit(t('Create combined table', '生成合并表'), 'Layers'),
    { form: 'stack', c: 'medium' },
  )
}
function lookupSetup(s) {
  const result = s.look
  const { before, after, counts: c } = result
  dialog(
    t('Add columns by ID', '按编号补充字段'),
    `<p>${t('Keep every row from ', '保留 ')}<b>${esc(displayName(before))}</b>${t('. Add fields from ', ' 的每一行，补上 ')}<b>${esc(displayName(after))}</b>${t('.', ' 的字段。')}</p><p class="faint">${fmt(c.matched)} ${t('matched', '行匹配')} · ${fmt(c.removed)} ${t('not found', '行未找到')} · ${fmt(c.unpairedBefore)} ${t('need review', '行待核对')}</p>
  <div class="choose-field">${after.headers.map((h, i) => check('join-' + i, cut(h, 70), !result.rule.keys.some((p) => p[1] === i))).join('')}</div>
  <p class="faint">${t('No match or multiple matches leave a blank and a reason. The source row numbers are included.', '未找到或可能匹配多行时留空并标记原因，保留两边行号。')}</p>`,
    cancel() + submit(t('Create lookup table', '生成新表'), 'Table2'),
    { form: 'lookup', c: 'medium' },
  )
}
export function matchEvents(s, { finishNew, change, openReport, current }) {
  function mutate(fn, expanded) {
    const x = s.pairing
    x.expanded = expanded ?? $('dialog').querySelector('.fields-fold')?.open
    fn(x)
    renderSetup(x)
  }
  const selected = (form, prefix) =>
    [...form.querySelectorAll('input[name^="' + prefix + '-"]:checked')].map((n) =>
      Number(n.name.split('-')[1]),
    )
  return {
    actions: {
      'start-compare': () => setupMatch(s),
      'match-existing': () => setupMatch(s, { edit: true }),
      'swap-pair': () =>
        mutate((x) => {
          x.pair.reverse()
          const r = x.rule
          ;[r.before, r.after] = [r.after, r.before]
          if (r.keys) for (const p of [...r.keys, ...r.values]) p.reverse()
        }),
      'try-digits': () =>
        mutate((x) => {
          x.rule.digits = true
        }),
      'clear-fields': () =>
        mutate((x) => {
          x.rule.values = []
        }, true),
      'reset-fields': () => mutate(autoFields, true),
      'add-column': ({ group }) =>
        mutate(
          (x) => {
            const p = firstAvailable(x, group)
            if (!p) return
            x.rule[group].push([...p])
            if (group === 'keys') x.rule.values = x.rule.values.filter((v) => v[0] !== p[0] && v[1] !== p[1])
          },
          group === 'values' ? true : undefined,
        ),
      'remove-column': ({ group, index }) =>
        mutate((x) => {
          if (group === 'keys' && x.rule.keys.length === 1) return
          x.rule[group].splice(+index, 1)
        }),
      'start-stack': () => {
        s.stacking = s.sources
          .filter((u) => u.kind === 'table')
          .map((base) => ({ table: withHeader(base), on: true }))
        s.stackFields = null
        stackSetup(s)
      },
      lookup: () => {
        s.look = current()
        lookupSetup(s)
      },
    },
    forms: {
      match: async () => {
        const x = s.pairing
        const r = checkComparison(x.rule, x.pair)
        if (x.large) return x.run(r)
        if (x.edit) {
          if (JSON.stringify(r) !== JSON.stringify(s.report.comparison)) {
            s.difference = null
            change((d) => {
              if (!r.keys) d.price = null
              else if (d.price && r.before !== d.comparison.before)
                d.price = { ...d.price, old: d.price.now, now: d.price.old }
              d.comparison = r
              d.reviewed = []
            }, true)
          }
          close()
          return
        }
        const sources = x.originals.map((u) => x.pair.find((a) => a.id === u.id) || u)
        const d = compareReport(
          sources,
          r,
          x.goal,
          '',
          x.old?.price ? { ...x.old.price, old: x.old.price.now } : null,
        )
        await finishNew(d, x.ai, false, x.old)
      },
      stack: async (form) => {
        const tables = s.stacking.filter((v) => v.on).map((v) => v.table)
        const result = stackTables(tables, selected(form, 'keep'))
        return finishNew(outputReport(result))
      },
      lookup: async (form) => {
        const result = joinTable(s.look, selected(form, 'join'))
        return openReport(outputReport(result), true)
      },
    },
    onChange(n) {
      if (n.form?.dataset.submit === 'match') return changeSetup(s, n)
      if (n.form?.dataset.submit === 'stack' && n.name.startsWith('stack-')) {
        const first = s.stacking.find((u) => u.on)
        const index = +n.name.split('-')[1]
        if (!n.checked && s.stacking.filter((u) => u.on).length === 1) {
          n.checked = true
          return
        }
        s.stacking[index].on = n.checked
        s.stackFields =
          first === s.stacking.find((u) => u.on)
            ? new Set(selected(n.form, 'keep').map((i) => first.table.headers[i]))
            : null
        stackSetup(s)
      }
    },
  }
}
