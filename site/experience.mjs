// Server and browser render the same first state. Both use Studio's matcher
// and decimal calculator. The model columns come from recorded runs.
import { t, zh, esc, fmt } from '../studio/common.mjs'
import { example } from '../studio/examples.mjs'
import { comparison, costs } from '../studio/compare.mjs'
import { icon as i } from '../web/icons.mjs'
import sample from '../records/order-brief-holdout.json' with { type: 'json' }
import recorded from '../records/4/orders.json' with { type: 'json' }

const money = (n) => (Number(n) < 0 ? '−' : '') + t('$', '¥') + fmt(Math.abs(n))
const signed = (n) => (n > 0 ? '+' : '') + money(n)
export function quote(value) {
  const doc = example('budget', '', String(value))
  const result = comparison(doc)
  const bill = costs(result, doc.price)
  const { before, after, volume, rate, delta, unitDelta } = bill
  const names = (kind) =>
    result.entries
      .filter((x) => x.type === kind)
      .map((x) => esc((x.to || x.from).cells[1]))
      .join(t(', ', '、'))
  const text =
    delta > 0
      ? t('Increase the budget by', '预算要多留')
      : delta < 0
        ? t('Save on the order', '预算可以少留')
        : t('No change', '预算不变')
  return {
    value: money(after.rate),
    notice: esc(doc.sources[2].units[0].text),
    stores: [
      [t('Added', '新增'), names('added')],
      [t('Removed', '移除'), names('removed')],
      [t('Rescheduled', '改期'), names('changed') + ' · 03/16 → 03/18'],
    ]
      .map(([k, v]) => `<li><span>${k}</span>${v}</li>`)
      .join(''),
    summary: `<div class="decision">
    <span>${text}</span><strong>${money(Math.abs(delta))}</strong>
    <p>${t('Total order', '订单总额')} <b>${money(before.total)}</b> ${i('arrow-right', 16)} <b>${money(after.total)}</b></p>
    </div>
    <div class="components">
      <div><span>${t('More sets', '数量变化')}</span>
      <strong>${signed(volume)}</strong><small>${unitDelta} × ${money(before.rate)}</small></div>
      <div><span>${t('New price', '单价变化')}</span>
      <strong>${signed(rate)}</strong><small>${after.units} × (${money(after.rate)} − ${money(before.rate)})</small></div>
    </div>`,
    details: `<p>${t('Original', '原订单')} · ${before.n} × 10 × 1.05 = 94.5 → ${before.units} ${t('sets', '套')}</p>
    <p>${t('Confirmed', '新订单')} · ${after.n} × 10 × 1.05 = 115.5 → ${after.units} ${t('sets', '套')}</p>
    <p>${t('The extra sets use the old price. The new price applies to all 116 sets.', '先用原价算多订的 21 套，再算全部 116 套的价差。')}</p>`,
  }
}

export function quotePanel(href) {
  const init = quote(45)
  return `<div class="worktop">
 <div class="request">
  <div class="briefname">${i('files', 18)} ${t('Two lists and a supplier quote', '两份名单，一张报价单')}</div>
  <div class="count"><b>9</b> ${i('arrow-right', 21)} <b>11</b> ${t('stores', '家门店')}</div>
  <p>${t('10 sets per store, plus a 5% reserve. Round the whole order to the nearest set. Previously $40 a set.', '每店 10 套，预留 5%，整单四舍五入。原价每套 40 元。')}</p>
  <div class="dial">
   <div><label for="price">${t('Change the quote per set', '试着调整每套报价')}</label><output for="price" id="rate">${init.value}</output></div>
   <div><button type="button" id="less" aria-label="${t('One dollar less', '减少一元')}">${i('minus', 17)}</button><input id="price" type="range" min="30" max="60" step="1" value="45"><button type="button" id="more" aria-label="${t('One dollar more', '增加一元')}">${i('plus', 17)}</button></div>
  </div>
  <div class="under"><details id="list"><summary>${t('See the changes', '查看名单变化')} ${i('chevron-down', 15)}</summary><ul>${init.stores}</ul><p id="notice">${init.notice}</p></details><button type="button" id="restore">${i('rotate-ccw', 14)} ${t('Reset', '恢复报价')}</button></div>
 </div>
 <div class="outcome">
  <div id="impact" aria-live="polite" aria-atomic="true">${init.summary}</div>
  <details><summary>${t('Why 116 sets?', '为什么订 116 套？')} ${i('chevron-down', 15)}</summary><div id="explain">${init.details}</div></details>
  <div class="actions">
  <a class="primary" id="open-example" href="${href}#price=45">${t('View the order', '查看门店明细')} ${i('arrow-right', 17)}</a>
  <a class="text-link" id="export-example" href="${href}#price=45&amp;preview=xlsx">${i('download', 16)} ${t('Export Excel', '导出 Excel')}</a></div>
 </div>
 </div>`
}

const modes = () => [
  ['3-deep-off', t('DeepSeek Flash · reasoning off', 'DeepSeek Flash · 关闭推理')],
  ['3-deep-high', t('DeepSeek Flash · high reasoning', 'DeepSeek Flash · 高推理')],
  ['3-codex', t('Local Codex CLI', '本机 Codex CLI')],
  ['3-sol', t('Gateway · Sol', '第三方网关 · Sol')],
  ['4-astra', t('Gateway · Astra', '第三方网关 · Astra')],
]
function answer(key, index) {
  const item = recorded.records.find(([name, which]) => name === key && which === index + 1)
  const final = item[3].findLast((x) => x[0] === 'done')
  return { ms: item[2], values: final?.[1]?.split('|') ?? [], refs: final?.[2] ?? [] }
}
const decimal = (n, unit = false) =>
  new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', {
    minimumFractionDigits: unit ? 0 : 2,
    maximumFractionDigits: unit ? 6 : 2,
  }).format(n)

export function receipt(route, index) {
  const [a, b, quantity, reserve, round, old, now] = sample.cases[index]
  const action = {
    floor: t('round down', '向下取整'),
    ceil: t('round up', '向上取整'),
    round: t('round to nearest', '四舍五入'),
  }[round]
  const computed = costs(
    { before: { kind: 'table' }, counts: { matched: 0, removed: a, added: b } },
    { old, now, quantity, reserve, round, currency: 'USD' },
  )
  const { before, after, delta, volume, rate } = computed
  const correct = [before.units, after.units, before.total, after.total, delta, volume, rate].map(String)
  const labels = [
    t('Previous units', '原数量'),
    t('New units', '新数量'),
    t('Previous spend', '原总额'),
    t('New spend', '新总额'),
    t('Change', '总差额'),
    t('Quantity effect', '数量影响'),
    t('Price effect', '价格影响'),
  ]
  const base = answer(route + '-alone', index),
    assisted = answer(route + '-assisted', index)
  const matches = (data, expected) =>
    data.values.join('|') === correct.join('|') && [...data.refs].sort().join(' ') === expected
  const ok = matches(base, 'S1'),
    verified = matches(assisted, 'S1 S2')
  const heads = [t('Direct', '直接回答'), t('With Arcbolt', '加上 Arcbolt'), t('Computed now', '现场复算')]
  const key = (j) => `<span aria-hidden="true" class="cell-key">${heads[j]}</span>`
  const cell = (col, j) => {
    const k = key(col === base ? 0 : 1)
    const v = col.values[j]
    if (v == null) return `<td class="missing">${k}—</td>`
    const same = v === correct[j]
    return `<td class="${same ? 'equal' : 'diff'}">${k}<span class="sr">${same ? t('Match', '一致') : t('Differs', '不符')} </span>${same ? '' : i('circle-alert', 14)}${esc(Number.isFinite(Number(v)) ? decimal(Number(v), j < 2) : v)}</td>`
  }
  const matchLabel = (x) => (x ? t('Passed', '通过') : t('Needs review', '需核对'))
  const rows = labels
    .map(
      (label, j) =>
        `<tr><th scope="row">${label}</th>${cell(base, j)}${cell(assisted, j)}<td>${key(2)}${decimal(correct[j], j < 2)}</td></tr>`,
    )
    .join('')
  const conclusion = !verified
    ? t('Review both runs.', '两份结果都需要核对。')
    : ok
      ? t('Both deliveries passed.', '两种做法都通过。')
      : !base.values.length
        ? t(
            'No usable numeric row in the direct run. The assisted run passed.',
            '直问未留下可评分的数字行。加入本机复算后通过。',
          )
        : t(
            'The direct run missed a check. The assisted run passed.',
            '直问没有全部答对。加入本机复算后通过。',
          )
  return `<div class="case-summary"><h4>${conclusion}</h4><p>${t(
    `${fmt(a)} to ${fmt(b)} stores · ${quantity} each · ${reserve}% extra · ${action} · USD ${old} to ${now}`,
    `${fmt(a)} → ${fmt(b)} 家店 · 每店 ${quantity} 件 · 预留 ${reserve}% · ${action} · 单价 ${old} → ${now} 美元`,
  )}</p></div>
 <div class="data-scroll" role="region" aria-label="${t('Order checks', '订单验算明细')}" tabindex="0"><table>
 <thead><tr><th scope="col">${t('Field', '核对项')}</th><th scope="col">${t('Direct', '直接回答')}</th><th scope="col">${t('With Arcbolt', '加上 Arcbolt')}</th><th scope="col">${t('Computed now', '现场复算')}</th></tr></thead>
 <tbody>${rows}</tbody>
 <tfoot><tr><th scope="row">${t('Delivery', '交付判定')}</th><td>${key(0)}${matchLabel(ok)}</td><td>${key(1)}${matchLabel(verified)}</td><td>${key(2)}${t('Reference', '参考值')}</td></tr></tfoot></table></div>
 <p class="meta">${t('Direct run', '直问')} ${base.ms.toLocaleString('en-US')} ms · ${t('Assisted run', '辅助')} ${assisted.ms.toLocaleString('en-US')} ms · ${t('Includes formatting and source checks. A dash means no numeric row was retained.', '还检查格式与引用。横线表示没有留下可评分的数字行。')}</p>`
}

export function replayPanel(link) {
  const opts = modes()
    .map(([id, name]) => `<option value="${id}">${name}</option>`)
    .join('')
  const cases = sample.cases
    .map(
      ([a, b], j) =>
        `<option value="${j}"${j === 1 ? ' selected' : ''}>${t('Order ', '订单 ')}${String(j + 1).padStart(2, '0')} · ${fmt(a)} → ${fmt(b)}</option>`,
    )
    .join('')
  return `<div class="receipt">
 <div class="receipt-head"><p>${t('Choose a past run to see what changed when the same model received a local calculation and output rules. Your browser checks all seven fields again.', '选择一笔实测订单。对照同一个模型只拿到原始参数，以及额外拿到复算摘要和格式要求时的表现。浏览器会现场重算七个字段。')}</p><div class="case-options"><label>${t('Connection', '实测连接')}<select id="route">${opts}</select></label><label>${t('Test order', '样例订单')}<select id="order">${cases}</select></label></div></div>
 <div id="comparison" aria-live="polite">${receipt('3-deep-off', 1)}</div>
 <a class="text-link" href="${link}">${t('Inspect all records', '查看逐题记录')} ${i('arrow-up-right', 16)}</a>
 </div>`
}
