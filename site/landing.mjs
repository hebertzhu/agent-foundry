import { workingTable } from '../studio/adjustments.mjs'
import { fmt, t, language, esc, zh } from '../studio/common.mjs'
import { example } from '../studio/examples.mjs'
import { analyze } from '../studio/analysis.mjs'
import { icon } from '../web/icons.mjs'
import './demo.mjs'

language(document.documentElement.lang.startsWith('zh'))
const get = (id) => document.getElementById(id)
const amount = get('station')
const open = get('open-example')
const destination = open.href
let chosen = ''
let last
function source(name) {
  chosen = name
  const rows = workingTable(last, last.views[0].source).rows.filter((r) => r.cells[0] === name)
  const n = rows.filter((r) => r.cells[2] !== '').length
  get('detail-label').textContent = t(
    `${name} · ${n} of ${rows.length} stores included`,
    `${name} · 计入 ${n} / ${rows.length} 家门店`,
  )
  get('breakdown').innerHTML = rows
    .map(
      ({ line, cells }) =>
        `<li><span>${esc(cells[1])}</span><small>${t('Row ', '第 ') + line + t('', ' 行')}</small><b>${cells[2] === '' ? t('Missing', '缺报') : fmt(Number(cells[2]))}</b></li>`,
    )
    .join('')
  for (const b of get('bars').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.label === name))
}
function recalc(useNorth = false) {
  const value = amount.value.trim().replaceAll('，', ',')
  const normal = /^(?:0|[1-9]\d{0,7}|[1-9]\d{0,2}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/
  if (value && (!normal.test(value) || Number(value.replaceAll(',', '')) >= 1e8)) {
    get('input-warning').hidden = false
    amount.setAttribute('aria-invalid', 'true')
    open.removeAttribute('href')
    return
  }
  amount.removeAttribute('aria-invalid')
  get('input-warning').hidden = true
  const money = value.replaceAll(',', '')
  last = example('revenue', money)
  const a = analyze(workingTable(last, last.views[0].source), last.views[0])
  const top = a.highest
  const names = a.groups
    .filter((g) => g.value === top.value)
    .map((g) => g.label)
    .join(t(' and ', '和'))
  get('finding').textContent =
    a.ties > 1
      ? t(names + ' tie for first', names + '并列第一')
      : t(names + ' takes the lead', names + '销售额最高')
  get('total').textContent = t(
    `${a.reasons.used} stores · ${fmt(a.total)} in sales`,
    `已计入 ${a.reasons.used} 家，合计销售额 ${fmt(a.total)} 元`,
  )
  get('bars').innerHTML = a.groups
    .map(
      (g, i) =>
        `<button type="button" data-label="${esc(g.label)}"><span>${esc(g.label)}</span><svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none"><rect x="0" y="0" width="100" height="12" class="track"/><rect x="0" y="0" width="${(100 * g.value) / top.value}" height="12" class="level${top.value === g.value ? ' high' : ''}"/></svg><strong>${fmt(g.value)}</strong>${icon('chevron-right', 15)}</button>`,
    )
    .join('')
  const region = last.sources[0].rows.at(-1).cells[0]
  source(useNorth ? region : chosen || top.label)
  open.href = destination + (money ? '#station=' + money : '')
}
get('bars').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) source(b.dataset.label)
})
amount.addEventListener('input', () => recalc(true))
get('add-sale').onclick = () => {
  amount.value = '19,800'
  recalc(true)
}
get('clear-sale').onclick = () => {
  amount.value = ''
  chosen = ''
  recalc()
}
recalc()

const selectors = [...document.querySelectorAll('.switches button')]
function select(index) {
  const target = selectors[index]
  for (const x of selectors) x.setAttribute('aria-pressed', String(x === target))
  for (const p of document.querySelectorAll('.workspace-view'))
    p.hidden = target.getAttribute('aria-controls') !== p.id
}
selectors.forEach((b, i) => {
  b.onclick = () => select(i)
  b.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowLeft' ? selectors.length - 1 : 1)) % selectors.length
    select(next)
    selectors[next].focus()
  }
})
const locale = get('locale')
const address = locale.href
function links() {
  locale.href = address + location.hash
  if (location.hash === '#tickets') get('tickets').open = true
}
addEventListener('hashchange', links)
links()
const film = matchMedia('(prefers-reduced-motion: no-preference)')
if (film.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add('arrived')
          observer.unobserve(e.target)
        }
    },
    { rootMargin: '0px 0px -3% 0px' },
  )
  for (const el of document.querySelectorAll('.reveal')) observer.observe(el)
}
