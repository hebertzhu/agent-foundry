import { t, requireThat, cleanFileName } from './common.mjs'
import { comparison, costs } from './compare.mjs'
import { area, btn, cancel, dialog, label, submit, toast } from './ui.mjs'
import { download } from './delivery.mjs'

// Stable field names are independent of the display locale, column order and
// currency symbol. A template is always filled from the current comparison.
export function ledger(c) {
  return [
    ['beforeUnits', t('Original units', '原数量'), String(c.before.units)],
    ['afterUnits', t('New units', '新数量'), String(c.after.units)],
    ['beforeTotal', t('Original total', '原总额'), c.before.total],
    ['afterTotal', t('New total', '新总额'), c.after.total],
    ['delta', t('Total change', '总差额'), c.delta],
    ['volume', t('Quantity effect', '数量影响'), c.volume],
    ['rate', t('Price effect', '单价影响'), c.rate],
    ['beforePrice', t('Original price', '原单价'), c.price.old],
    ['afterPrice', t('New price', '新单价'), c.price.now],
    ['unitDelta', t('Unit change', '数量变化'), String(c.unitDelta)],
    ['currency', t('Currency', '币种'), c.price.currency],
    ['excluded', t('Excluded rows', '待核对行'), String(c.excluded)],
  ]
}
export function ledgerSource(c) {
  return (
    t('Order fields', '订货字段') +
    ' (' +
    c.price.currency +
    ') · ' +
    ledger(c)
      .slice(0, 7)
      .map(([, label, value]) => label + ' = ' + value)
      .join(' · ')
  )
}
export function fillLedger(c, raw) {
  const values = new Map(ledger(c).map(([id, , v]) => [id, v]))
  let used = 0
  const text = raw.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (token, key) => {
    if (!values.has(key)) return token
    used++
    return values.get(key)
  })
  requireThat(
    !text.includes('{{') && !text.includes('}}'),
    t('Check the field names in braces.', '请检查双花括号中的字段名。'),
  )
  requireThat(used > 0 && used <= 100, t('Insert between 1 and 100 fields.', '请插入 1 到 100 个字段。'))
  requireThat(
    !c.excluded,
    t('Resolve ambiguous rows before exporting figures alone.', '有待核对的行，先解决歧义再单独交付数字。'),
  )
  return text
}
function preset(c, key) {
  const cols = ledger(c).slice(0, 7),
    vars = cols.map(([k]) => '{{' + k + '}}')
  if (key === 'excel') return cols.map(([, label]) => label).join('\t') + '\n' + vars.join('\t')
  if (key === 'line') return vars.join('|')
  return t(
    'Order {{afterUnits}} units at {{currency}} {{afterPrice}} each. Total {{currency}} {{afterTotal}}. Change from the previous order {{delta}} (quantity {{volume}}, price {{rate}}).',
    '按新清单订购 {{afterUnits}} 件，单价 {{currency}} {{afterPrice}}，总额 {{currency}} {{afterTotal}}。较上次变动 {{delta}}，其中数量影响 {{volume}}，单价影响 {{rate}}。',
  )
}

export function openLedger(doc) {
  const c = costs(comparison(doc), doc.price)
  const button = (name, key) => btn('ledger-preset', '', name, { c: 'textual compact', data: { key } })
  const set = ledger(c)
    .map(([id, name]) => btn('ledger-insert', 'Plus', name, { c: 'quiet compact', data: { key: id } }))
    .join('')
  dialog(
    t('Fill with computed figures', '用复算值填模板'),
    '<p>' +
      t(
        'Choose a layout or insert fields at the cursor. Only the marked fields update. Text you type is not checked. No model is called.',
        '选一个版式，或点字段插入光标处。仅双花括号中的内容会更新，自写文字不参与核对。全程在本机完成。',
      ) +
      '</p>' +
      '<div class="row wrap">' +
      button(t('Notice', '通知'), 'notice') +
      button(t('Paste into Excel', '粘贴到 Excel'), 'excel') +
      button(t('Pipe-separated row', '竖线分隔行'), 'line') +
      '</div>' +
      label(
        t('Template', '模板'),
        area('template', preset(c, 'notice'), 'rows="4" required maxlength="4000" autofocus'),
      ) +
      '<div class="row wrap">' +
      set +
      '</div>' +
      label(t('Result', '填入结果') + ' · ' + c.price.currency, area('filled', '', 'rows="4" readonly')) +
      '<p id="ledger-issue" role="status" class="warning" hidden></p>',
    cancel() + btn('copy-ledger', 'Copy', t('Copy', '复制')) + submit(t('Save text', '保存文本'), 'Download'),
    { form: 'ledger', c: 'medium' },
  )
  updateLedger(doc)
}
export function updateLedger(doc, op = '', k = '') {
  const form = document.querySelector('dialog form[data-submit="ledger"]')
  const area = form.elements.template,
    out = form.elements.filled
  const c = costs(comparison(doc), doc.price)
  if (op === 'insert') {
    area.setRangeText('{{' + k + '}}', area.selectionStart, area.selectionEnd, 'end')
    area.focus()
  }
  if (op === 'preset') area.value = preset(c, k)
  const issue = form.querySelector('#ledger-issue')
  try {
    out.value = fillLedger(c, area.value)
    issue.hidden = true
  } catch (e) {
    out.value = ''
    issue.hidden = false
    issue.textContent = e.message
  }
  for (const b of form.querySelectorAll('button[type=submit],[data-do=copy-ledger]')) b.disabled = !out.value
  return out
}
export async function copyLedger(doc) {
  const out = updateLedger(doc)
  if (!out.value) return
  try {
    await navigator.clipboard.writeText(out.value)
    toast(t('Copied', '已复制'))
  } catch {
    out.focus()
    out.select()
    toast(t('Text selected. Copy it with your keyboard.', '已选中文字，可按快捷键复制。'))
  }
}
export function downloadLedger(doc) {
  const out = updateLedger(doc)
  if (out.value)
    download(
      cleanFileName(doc.title) + '-figures.txt',
      new Blob([out.value], { type: 'text/plain;charset=utf-8' }),
    )
}
