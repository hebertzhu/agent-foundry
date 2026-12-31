import { original, quick, firstTry, fixed, source, evaluate } from '../web/tickets.mjs'
import { icon } from '../web/icons.mjs'

const zh = document.documentElement.lang === 'zh-CN'
const t = (en, cn) => (zh ? cn : en)
const el = (id) => document.getElementById(id)
const i = icon
const names = { Lin: t('Lin', '小林'), Mia: t('Mia', '小米'), Noah: t('Noah', '阿诺') }
const empty = t('Available', '空座')
const start = ['Mia', 'Mia', 'Noah']
const description = [
  t('Next fan gets the seat', '第一位候补拿到票'),
  t('Nobody can queue twice', '一个人只能排一次'),
  t('No waitlist? Release the seat', '无人候补时释放座位'),
]
const answers = [
  t('A · Free up the seat', '方案 A · 直接放票'),
  t('B · Take the first in line', '方案 B · 顺序补位'),
]
const label = [
  t('One seat, three rules', '一张票，三条规则'),
  t('Pick a version to inspect', '点一份方案看哪里错了'),
  t('B now passes all three checks', '方案 B 修好了'),
  t('Mia gets the ticket!', '小米拿到票了！'),
]
const ctas = [
  t('Compare two solutions', '对比两份方案'),
  t('Fix the duplicate in B', '修复 B 的重复候补'),
  t('Apply B to the ticket', '采用 B，交出这张票'),
  t('Undo the change', '撤回这次改动'),
]
let step = 0
let preview = 1
const run = (fn) => fn('Lin', start.slice())
const list = (result) =>
  description
    .map(
      (text, j) =>
        `<li class="${result ? (result[j] ? 'good' : 'bad') : ''}">${i(result ? (result[j] ? 'circle-check' : 'circle-x') : 'circle-dot', 16)}<span>${text}</span></li>`,
    )
    .join('')
function compare() {
  return [quick, firstTry]
    .map((fn, j) => {
      const passed = evaluate(fn).filter(Boolean).length
      const msg =
        j === 0
          ? t('The ticket is vacant. Nobody moves up.', '座位空了，候补的人没拿到票。')
          : t('Mia gets the seat but stays in line.', '小米拿到了票，却还在排队。')
      return `<button type="button" data-preview="${j}" aria-pressed="${j === preview}">
      <b>${answers[j]} <em class="bad">${i('circle-x', 15)} ${t(3 - passed + ' failed', 3 - passed + ' 项没过')}</em></b><span>${msg}</span></button>`
    })
    .join('')
}
function show() {
  const fn = step === 0 ? original : step === 1 ? [quick, firstTry][preview] : fixed
  const result = run(fn)
  el('owner').textContent = names[result.holder] || empty
  el('queue').innerHTML = result.queue
    .map((id, k) => `<b class="${step === 1 && preview === 1 && k === 0 ? 'bad' : ''}">${names[id]}</b>`)
    .join(i('chevron-right', 14))
  const initial = t('Before return', '退票前')
  const repaired = t('B · Fixed preview', '方案 B · 修复预览')
  const status = [
    initial,
    answers[preview] + t(' · Preview', ' · 预览'),
    repaired,
    t('Applied in this example', '已在示例中采用'),
  ][step]
  el('pass').dataset.state = step
  el('scene').innerHTML = i(step === 3 ? 'ticket-check' : 'eye', 15) + status
  const body =
    step === 1
      ? `<div class="compare">${compare()}</div>`
      : step === 3
        ? `<p class="complete">${t('Mia left the waitlist. Noah is next. In the local app, applying a verified solution writes the changes to your project.', '小米退出了候补队列，阿诺成为下一位。在本地工作台里，采用会把验收通过的改动写回你的项目。')}</p>`
        : `<ul class="checklist">${list(step === 2 ? evaluate(fn) : null)}</ul>`
  el('demo-state').innerHTML = `<h3>${label[step]}</h3>${body}`
  el('code').textContent = '// ' + status + '\n' + source(fn) + '\n' + String(evaluate)
  el('next').innerHTML = ctas[step] + i(step === 3 ? 'undo-2' : step === 2 ? 'git-merge' : 'arrow-right', 17)
  el('next').classList.toggle('subtle', step === 3)
  el('restart').hidden = step === 0 || step === 3
  el('download-now').hidden = step !== 3
  el('steps')
    .querySelectorAll('span')
    .forEach((part, k) => {
      part.className = k === Math.max(0, step - 1) ? 'on' : k < step - 1 ? 'done' : ''
    })
}
el('demo-state').addEventListener('click', (e) => {
  const item = e.target.closest('[data-preview]')
  if (!item) return
  preview = Number(item.dataset.preview)
  show()
  document.querySelector('[data-preview="' + preview + '"]').focus({ preventScroll: true })
})
el('next').addEventListener('click', () => {
  step = (step + 1) % 4
  preview = 1
  show()
})
el('restart').addEventListener('click', () => {
  step = 0
  show()
  el('next').focus({ preventScroll: true })
})
show()
