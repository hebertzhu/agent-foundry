import { t, esc } from './common.mjs'
import { btn, icon, dialog, external, downloads } from './ui.mjs'
import { local } from './storage.mjs'
import { workExample, kinds } from './work-examples.mjs'
import { firstTry, fixed, evaluate, source } from '../web/tickets.mjs'

const tabs = () => [
  ['channels', 'FileSpreadsheet', t('Sales', '订单核对')],
  ['minutes', 'ListChecks', t('Meeting', '会议跟进')],
  ['voices', 'MessagesSquare', t('Interviews', '访谈对照')],
  ['tickets', 'SquareTerminal', t('Code', '代码验收')],
]
const titles = () => ({
  channels: t('How much did we keep after the refund?', '去掉退款，这周实际收了多少？'),
  minutes: t('Who still needs a reminder?', '发跟进邮件，还要提醒谁？'),
  voices: t('What did both teams ask for?', '两次访谈都提到了什么？'),
  tickets: t('Why is the ticket holder still in line?', '拿到票的人，怎么还在排队？'),
})

const labelRow = (iconName, caption) => `<div class="try-file">${icon(iconName, 16)}${esc(caption)}</div>`
const ticketChecks = () => [
  t('First person gets the ticket', '队首观众拿到票'),
  t('The winner leaves the queue', '拿到票后退出队列'),
  t('An empty queue frees the seat', '无人候补时释放座位'),
]
const link = (label) => btn('try-open', '', label, { c: 'try-link', after: icon('ArrowRight', 16) })
function orderScene(m, on) {
  const [number, channel, status, value] = m.file.headers
  const table = `<table class="try-rows"><caption class="sr-only">${esc(m.file.name)}</caption>
  <thead><tr>${[number, channel, status, value].map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
  <tbody>${m.file.rows.map(({ cells }) => `<tr class="${cells[0] === '002' ? 'refunded' : ''}">${cells.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  return {
    left: table,
    caption: on
      ? t('Collected · 4 orders', '实际到账 · 4 笔订单')
      : t('Total including the refund', '订单合计 · 含已退款订单'),
    large: t('$', '¥') + m.total,
    note: on
      ? t(
          `${m.winner} brought in $${m.amount} (${m.share}).`,
          `${m.winner}实收 ${m.amount} 元，占 ${m.share}。`,
        )
      : t('Order 002 was refunded.', '订单 002 已退款，还在合计里。'),
    act: on ? t('Include refund again', '重新计入退款') : t('Remove $900 refund', '扣除 900 元退款'),
    go: on ? t('Open report', '打开完整周报') : t('Review all rows', '核对全部订单'),
  }
}
function scene(key, on) {
  const m = workExample(key, on)
  if (key === 'channels') return orderScene(m, on)
  if (key === 'minutes') {
    const left =
      labelRow('ListChecks', t('Pilot meeting', '门店试点例会')) +
      m.report.actions
        .map(
          (a) =>
            `<div class="try-task ${a.done ? 'is-done' : ''}">${icon(a.done ? 'CircleCheck' : 'CircleDashed', 17)}
      <b>${esc(a.text)}</b><span>${esc(a.owner || t('Unassigned', '待分工'))}</span><span>${esc(a.due || t('No date', '时间待定'))}</span></div>`,
        )
        .join('')
    return {
      left,
      caption: t('In the follow-up email', '跟进邮件里的未完成事项'),
      large: t(m.mail.open + ' open', m.mail.open + ' 项待办'),
      note: on
        ? t('Mina is done. The artwork still needs an owner.', '小梁已完成，设计稿还缺负责人。')
        : t('Skip people who have finished.', '完成的事项会从提醒里移除。'),
      act: on ? t('Reopen the budget', '恢复预算待办') : t('Mark budget done', '标记预算已完成'),
      go: t('Open checklist', '打开分工和邮件'),
    }
  }
  if (key === 'voices')
    return {
      left: m.quotes
        .map(
          (q, i) =>
            `<div class="try-quote">${labelRow(on ? 'CircleCheck' : 'Quote', m.report.sources[i].name + t(' · line ', ' · 第 ') + q.ref.line + t('', ' 行'))}<p>${esc(q.text)}</p></div>`,
        )
        .join(''),
      caption: t('Both interviews mention', '两份访谈都提到'),
      large: t('Row numbers', '导出的行号'),
      note: on
        ? t('Both quotes will travel with the brief.', '两条原文会随简报一起交付。')
        : t('Choose the exact quotes to share.', '保留原话，方便同事复查。'),
      act: on ? t('Remove both quotes', '取消选用') : t('Keep both quotes', '选用两条原话'),
      go: t('Compare sources', '打开访谈对照'),
    }
  const labels = ticketChecks()
  return {
    left:
      labelRow('SquareTerminal', t('Waitlist · local checks', '退票补位 · 本地验收')) +
      m.checks
        .map(
          (pass, i) =>
            `<div class="try-test ${pass ? 'pass' : 'miss'}">${icon(pass ? 'CircleCheck' : 'CircleAlert', 17)} <span>${labels[i]}</span><b>${pass ? t('Passed', '通过') : t('Failed', '未过')}</b></div>`,
        )
        .join(''),
    caption: t('Scripted fixes · No AI call', '预设代码 · 未调用模型'),
    large: t(m.checks.filter(Boolean).length + ' of 3 pass', m.checks.filter(Boolean).length + ' 项通过'),
    note: on
      ? t('Mia gets the ticket. Noah is next.', '小米拿到票，下一位是阿诺。')
      : t('Mia was in line twice and could win twice.', '小米排了两次，可能再拿一张票。'),
    act: on ? t('Undo the fix', '撤回修复') : t('Remove duplicates & test', '去重后再验收'),
    go: t('See the code', '查看示例代码'),
  }
}
function visual() {
  const paths = Array.from(
    { length: 20 },
    (_, j) =>
      `<path d="M-25 ${74 + j * 4} C90 ${98 + j * 2} 128 ${228 - j * 3} 207 ${158 - j * 2} S305 ${-44 + 4 * j} 422 ${50 + 6 * j}"/>`,
  ).join('')
  return `<svg class="try-lines" viewBox="0 0 410 250" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".8">${paths}</svg>`
}
export function previewHTML(s) {
  const { key, values } = s.tryout
  const on = !!values[key]
  const data = scene(key, on)
  return `<section class="try-display" id="try-display" role="tabpanel" aria-labelledby="try-${key}" data-state="${on ? 'after' : 'before'}" data-topic="${key}">
    <div class="try-material"><h3>${titles()[key]}</h3>${data.left}</div>
    <div class="try-response">${visual()}
    <div class="try-result">
      <small>${esc(data.caption)}</small><strong>${esc(data.large)}</strong><p>${esc(data.note)}</p>
    </div>
    <div class="try-controls">
      ${btn('try-change', on ? 'Undo2' : key === 'tickets' ? 'Play' : key === 'minutes' ? 'Check' : key === 'voices' ? 'Quote' : 'Minus', data.act, { c: on ? 'try-link' : 'try-apply' })}
      ${on ? btn('try-open', '', data.go, { c: 'try-apply', after: icon('ArrowRight', 15) }) : link(data.go)}
    </div></div>
  </section>`
}
export function tryout(s) {
  const { key } = s.tryout
  return `<section class="tryout" id="tryout">
  <div class="try-title"><h2>${t('Try an example', '动手试一试')}</h2>
   ${btn('examples', '', t('All examples', '示例库'), { c: 'textual', after: icon('ArrowRight', 14) })}</div>
  <div class="try-tabs" role="tablist" aria-label="${t('Examples', '工作示例')}">
    ${tabs()
      .map(
        ([name, ico, label]) =>
          `<button type="button" id="try-${name}" role="tab" aria-selected="${key === name}" aria-controls="try-display" tabindex="${key === name ? '0' : '-1'}" data-do="try-tab" data-key="${name}">${icon(ico, 16)}${label}</button>`,
      )
      .join('')}
  </div>
  <span role="status" id="try-announcement" class="sr-only" aria-atomic="true"></span>${previewHTML(s)}</section>`
}
export function changePreview(s, key) {
  if (!kinds.includes(key)) return
  const turning = key !== s.tryout.key
  s.tryout.key = key
  for (const b of document.querySelectorAll('.try-tabs [role=tab]')) {
    const selected = b.dataset.key === key
    b.setAttribute('aria-selected', String(selected))
    b.tabIndex = selected ? 0 : -1
    if (selected && turning) b.focus({ preventScroll: true })
  }
  document.getElementById('try-display').outerHTML = previewHTML(s)
  document.getElementById('try-announcement').textContent = [...document.querySelectorAll('.try-result > *')]
    .map((n) => n.textContent)
    .join(' · ')
}
export function keyPreview(e, s) {
  const active = e.target.closest?.('.try-tabs [role=tab]')
  if (!active || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return false
  e.preventDefault()
  const i = kinds.indexOf(active.dataset.key)
  const n =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? kinds.length - 1
        : (i + (e.key === 'ArrowRight' ? 1 : -1) + kinds.length) % kinds.length
  changePreview(s, kinds[n])
  return true
}
export function sampleCode(fix) {
  return [
    source(fix ? fixed : firstTry),
    'const checks = (' + String(evaluate) + ')(release)',
    'console.log(checks)',
    'if (!checks.every(Boolean)) process.exitCode = 1',
    '',
  ].join('\n')
}
export function openTryout(s, openReport) {
  const { key, values } = s.tryout
  if (key !== 'tickets') return openReport(workExample(key, !!values[key]).report, true)
  dialog(
    t('Ticket return · Node.js', '退票补位 · Node.js'),
    `<p>${t('Run this file with Node.js to check all three rules. These examples use fixed code, with no model or server.', '用 Node.js 运行下载的文件，即可验收三条规则。页面在本地运行预设代码，无需模型。')}</p>
    <pre class="try-source" tabindex="0">${esc(sampleCode(values.tickets))}</pre>`,
    (local
      ? btn('code', 'SquareTerminal', t('Code projects', '进入代码项目'))
      : external(downloads, t('Get desktop', '下载本机版'))) +
      btn('try-source', 'Download', t('Download .mjs', '下载 .mjs'), { c: 'primary' }),
  )
}
