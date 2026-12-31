// Shared by the workbench preview and the local model comparison.
import { t, fmt, zh } from './common.mjs'
export const money = (v, currency) =>
  new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(+v)
export function priceTitle(c) {
  const n = money(Math.abs(+c.delta), c.price.currency)
  return Number(c.delta) > 0
    ? t('Budget up ' + n, '预算增加 ' + n)
    : Number(c.delta) < 0
      ? t('Budget down ' + n, '预算减少 ' + n)
      : t('The budget is unchanged', '预算不变')
}
export function priceMethod(p) {
  const round = {
    round: t('round to nearest', '四舍五入'),
    ceil: t('round up', '向上取整'),
    floor: t('round down', '向下取整'),
  }[p.round]
  return t(
    p.quantity + ' per record · ' + p.reserve + '% extra · ' + round + ' before pricing',
    '每条 ' + p.quantity + ' 件 · 预留 ' + p.reserve + '% · 数量' + round + '后计价',
  )
}
export function matchMethod(r) {
  if (!r.rule.keys)
    return t(
      'Extracted text in reading order. Blank lines and layout ignored.',
      '按提取顺序对照正文，略去空行和版式。',
    )
  const pair = ([i, j]) =>
    r.before.headers[i] === r.after.headers[j]
      ? r.before.headers[i]
      : r.before.headers[i] + ' ↔ ' + r.after.headers[j]
  return [
    t('Match by ', '识别列 ') + r.rule.keys.map(pair).join(' + '),
    r.rule.digits ? t('Ignoring leading zeros', '纯数字编号忽略前导零') : '',
    r.rule.trim ? t('Ignoring outer spaces', '忽略编号首尾空格') : '',
    r.rule.fold ? t('Ignoring case', '编号不区分大小写') : '',
    r.rule.values.length
      ? t('Check ', '比较 ') + r.rule.values.map(pair).join(' · ')
      : t('Membership only', '仅核对增减'),
  ]
    .filter(Boolean)
    .join(' / ')
}
export function coverage(r) {
  const c = r.counts
  if (r.rule.keys)
    return t(
      fmt(c.matched) + ' paired · ' + fmt(c.same) + ' unchanged',
      fmt(c.matched) + ' 对匹配，其中 ' + fmt(c.same) + ' 对一致',
    )
  return t(fmt(c.same) + ' text units unchanged', fmt(c.same) + ' 段内容一致')
}
export function impactLines(c) {
  const m = (v) => money(v, c.price.currency),
    a = c.before,
    b = c.after
  return [
    priceMethod(c.price),
    t(
      'Quantity ' +
        fmt(a.units) +
        ' → ' +
        fmt(b.units) +
        '. Unit price ' +
        m(a.rate) +
        ' → ' +
        m(b.rate) +
        '.',
      '数量从 ' +
        fmt(a.units) +
        ' 件变为 ' +
        fmt(b.units) +
        ' 件，单价从 ' +
        m(a.rate) +
        ' 变为 ' +
        m(b.rate) +
        '。',
    ),
    t('Quantity change ', '数量变化 ') +
      fmt(c.unitDelta) +
      t(' · Unit price change ', ' · 单价变化 ') +
      m(c.priceDelta),
    priceTitle(c) + t(', from ', '，从 ') + m(a.total) + t(' to ', ' 变为 ') + m(b.total) + t('.', '。'),
    t('Volume effect ', '数量影响 ') + m(c.volume) + t(' · Price effect ', ' · 单价影响 ') + m(c.rate),
    c.excluded
      ? t(
          'Provisional. ' + c.excluded + ' source rows excluded pending review.',
          '暂估结果。已排除 ' + c.excluded + ' 行待核对记录。',
        )
      : '',
  ].filter(Boolean)
}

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
