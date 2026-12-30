import { original, quick, firstTry, fixed, source, evaluate } from './tickets.mjs'
import { icon } from './icons.mjs'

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
const switcher = el('locale')
const localeLink = switcher.href
function syncLink() {
  switcher.href = localeLink + location.hash
}
addEventListener('hashchange', syncLink)
syncLink()
async function records() {
  const response = await fetch(new URL('./results.json', import.meta.url))
  if (!response.ok) throw Error('Cannot read results')
  const labs = (await response.json()).filter((r) => r.firstPass)
  const buttons = document.querySelectorAll('[data-lab]')
  const render = (key) => {
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === key)))
    const r = labs[key]
    const problem =
      r.id === 'camelcase'
        ? t('Keep the capital I in 用户Id.', '让「用户Id」里的 I 保持大写。')
        : t(
            'Show hours and minutes so five minutes cannot be mistaken for five seconds.',
            '把小时和分钟一起显示，避免把五分钟误读成五秒。',
          )
    const progress = (name, score, detail) => `<div class="run"><h4>${name}</h4>
      <div class="number">${score} <span>/ ${r.passed} ${t('passed', '通过')}</span></div>
      <div class="meter" aria-hidden="true"><span style="width:${(100 * score) / r.passed}%"></span></div><small>${detail}</small></div>`
    const baseline = r.passed - r.failed
    const difference = r.firstPass - baseline
    const delta = !difference
      ? t('same number passing', '通过数不变')
      : difference < 0
        ? t(-difference + ' fewer passed', '少通过 ' + -difference + ' 项')
        : t(difference + ' more passed', '多通过 ' + difference + ' 项')
    el('relay-card').innerHTML = `<p class="case"><code>${r.repo}</code>${problem}</p>
    <div class="relay-line">
      ${progress('DeepSeek Flash', r.firstPass, t('Stopped at the request cap', '触及请求上限，留下部分修改'))}
      <div class="transfer">${i('arrow-right', 23)} ${t('Manual handoff', '手动接力')}</div>
      ${progress('Codex', r.passed, t('Same files · ' + Math.round(r.relayMs / 1000) + ' extra seconds', '沿用修改 · 接手后用时 ' + Math.round(r.relayMs / 1000) + ' 秒'))}
    </div>
    <div class="baseline">${i('git-commit-horizontal', 18)}<span>${t('Original version passed ' + baseline + ' of ' + r.passed + '. At the cap, ' + delta + '.', '原始版本通过 ' + baseline + ' / ' + r.passed + ' 项。触及上限时，' + delta + '。')}</span></div>`
  }
  buttons.forEach((b, k) => b.addEventListener('click', () => render(k)))
  render(0)
}
records().catch(() => {
  el('relay-card').textContent = t('Reload to see the handoff records.', '重新加载可查看接力记录。')
})
