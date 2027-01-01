import { t, fmt } from './common.mjs'
import { parseCSV, makeText } from './inputs.mjs'
import { draft, calculate } from './report.mjs'
import { followUp } from './meeting.mjs'
import { newTopic, exactMatches } from './findings.mjs'
import { firstTry, fixed, evaluate } from '../web/tickets.mjs'

export const kinds = ['channels', 'minutes', 'voices', 'tickets']
const fictional = () => t('Sample for practice.', '仅供练习的示例。')

// Produce each preview from the same document and computations that open in the editor.
export function amounts(input) {
  const values = String(input ?? '').split(',')
  return values.length === 5 && values.every((value) => /^[1-9]\d{0,5}$/.test(value)) ? values : null
}
export function channels(exclude = true, input = '') {
  const file = parseCSV(
    t('orders.csv', '本周订单.csv'),
    t(
      'Order ID,Channel,Status,Revenue\n001,Store,Paid,220\n002,Online,Refunded,900\n003,Online,Paid,330\n004,Store,Paid,120\n005,Online,Paid,70',
      '订单号,渠道,状态,实收\n001,门店,已支付,220\n002,线上,退款,900\n003,线上,已支付,330\n004,门店,已支付,120\n005,线上,已支付,70',
    ),
  )
  const given = amounts(input)
  if (given) file.rows.forEach((row, index) => (row.cells[3] = given[index]))
  file.warnings = [fictional()]
  const goal = exclude
    ? t(
        'Exclude refunded orders. Show revenue, order count and share of revenue by channel.',
        '排除退款订单，按渠道统计实收和订单数，最高的渠道占多少？',
      )
    : t(
        'Show revenue, order count and share of revenue by channel.',
        '按渠道统计实收和订单数，最高的渠道占多少？',
      )
  const report = draft(
    [file],
    goal,
    'table',
    exclude
      ? t('Weekly sales by channel', '本周实收 · 渠道周报')
      : t('Order totals including refunds', '订单总额 · 含已退款订单'),
  )
  const values = calculate(report)
  const metric = (op) => values.get(report.views.find((v) => v.op === op).id)
  const main = metric('sum'),
    share = metric('share')
  const top = main.groups[0]
  return {
    report,
    file,
    total: fmt(main.total),
    gross: fmt(file.rows.reduce((sum, r) => sum + Number(r.cells[3]), 0)),
    byChannel: main.groups.map((g) => ({
      label: g.label,
      amount: fmt(g.value),
      share: share.groups.find((part) => part.key === g.key).value,
    })),
    winner: top.label,
    amount: fmt(top.value),
    share: fmt(share.groups.find((e) => e.key === top.key).value * 100) + '%',
  }
}
export function minutes(done = false) {
  const file = makeText(
    t('Launch notes.txt', '试点例会.txt'),
    t(
      'Pilot meeting\nDecision: Move the pilot to January 15.\nAction: @Mina update the budget by January 6.\nAction: @Noah email the partners by January 9.\nAction: confirm the artwork.',
      '门店试点例会\n决定：试点推迟到 1 月 15 日。\n小梁负责在 1 月 6 日前更新预算。\n小乔负责给合作方发邮件，截止 1 月 9 日。\n设计稿需要确认，负责人未定。',
    ),
    'line',
    [fictional()],
  )
  const report = draft(
    [file],
    t('Organize tasks, owners and dates. Draft a follow-up email.', '整理负责人和截止日期，写一封跟进邮件。'),
    'actions',
    t('Pilot follow-up', '门店试点 · 会议跟进'),
  )
  report.actions[0].done = done
  return { report, mail: followUp(report) }
}
export function voices(kept = false) {
  const texts = [
    [
      t('Store interview.txt', '门店访谈.txt'),
      t(
        'We lose row numbers when we export.\nClosing the register takes twenty minutes.',
        '导出后行号就不见了。\n每天闭店后要花二十分钟对账。',
      ),
    ],
    [
      t('Team interview.txt', '运营访谈.txt'),
      t(
        'Can you keep the row numbers in the exported file?\nThe spreadsheet is too large.',
        '能不能把行号保留到导出文件？\n这张表太大，打开很慢。',
      ),
    ],
  ]
  const files = texts.map(([name, text]) => makeText(name, text, 'line', [fictional()]))
  const report = draft(
    files,
    t(
      'Compare these interviews and cite the original words about exports.',
      '两份访谈都提到了哪些导出问题？保留原文和出处。',
    ),
    'brief',
    t('Interview notes · Export', '用户访谈 · 导出体验'),
  )
  const word = t('row numbers', '行号')
  const issue = newTopic(t('What gets lost during export?', '导出时丢了什么？'), word)
  const quotes = files.map((doc) => exactMatches(doc, word, 1)[0])
  if (kept) issue.kept = quotes
  report.board = { items: [issue], auto: false, limited: false }
  return { report, quotes }
}
export function tickets(repaired = false) {
  const version = repaired ? fixed : firstTry
  return { checks: evaluate(version), ...version('Lin', ['Mia', 'Mia', 'Noah']) }
}
export function workExample(key, updated = true, input = '') {
  if (!kinds.includes(key)) return
  return { channels, minutes, voices, tickets }[key](updated, input)
}
