import { attachTour } from './tour.mjs'
import { language, zh, t } from '../studio/common.mjs'
import { quote, receipt } from './experience.mjs'
import { mountComparison, shareLink } from './compare.mjs'
import { issuePath, siteURL } from './result-links.mjs'
import './demo.mjs'

language(document.documentElement.lang.startsWith('zh'))
const get = (id) => document.getElementById(id)
const demoDestination = attachTour(get)
const pairs = get('pairing')
const outputs = () => {
  const opt = pairs.selectedOptions[0]
  const { first, last, rows, calls } = opt.dataset
  const states = {
    hit: t('correct', '答对'),
    failed: t('no valid plan', '无有效方案'),
    wrong: t('incorrect', '答错'),
    unknown: t('no answer', '未作答'),
    nonnumeric: t('not a number', '不是数字'),
  }
  const notes = {
    'nu-413': t(
      'Count districts above an area threshold. Filtering returned five rows.',
      '数一数面积超过指定值的行政区。按条件筛出五行，答案为 5。',
    ),
    'nu-3076': t(
      'This question used minutes and seconds. Neither proposed calculation could run.',
      '成绩用分和秒表示。两次都没能生成可执行的计算方案。',
    ),
    'nu-2573': t(
      'The right row contained a compound score. The cell was not a single integer.',
      '第 7 行找对了，杆数藏在复合记分里。把整格当成整数会读错。',
    ),
  }
  const label = [
    t('Direct · ', '直答 · ') + states[first],
    t('With Arcbolt · ', '工作台 · ') + states[last],
  ].join('  /  ')
  const body = [
    notes[opt.value],
    t('Workspace requests · ', '工作台请求次数 · ') + calls,
    rows ? t('Cited rows · ', '引用行 · ') + rows : '',
  ]
    .filter(Boolean)
    .join(' · ')
  get('raw-pair').href = get('raw-pair').dataset.base + opt.dataset.table
  get('raw-pair').querySelector('span').textContent = opt.value
  const head = document.createElement('b'),
    detail = document.createElement('p')
  head.textContent = label
  detail.textContent = body.replace(/。 · /g, '。 ').replace(/\. · /g, '. ')
  get('one-pair').replaceChildren(head, detail)
  for (const b of document.querySelectorAll('[data-pair]'))
    b.setAttribute('aria-pressed', String(b.dataset.pair === opt.value))
}
pairs.onchange = outputs
for (const b of document.querySelectorAll('[data-pair]'))
  b.onclick = () => {
    pairs.value = b.dataset.pair
    outputs()
  }
pairs.value = 'nu-413'
outputs()
const price = get('price'),
  open = get('open-example'),
  dest = open.href.split('#')[0]
function adjust(v) {
  price.value = v
  const data = quote(price.value)
  get('rate').textContent = data.value
  price.setAttribute('aria-valuetext', data.value)
  get('less').disabled = price.value === price.min
  get('more').disabled = price.value === price.max
  get('impact').innerHTML = data.summary
  get('notice').textContent = data.notice
  get('explain').innerHTML = data.details
  open.href = dest + '#price=' + price.value
  get('export-example').href = open.href + '&preview=xlsx'
}
get('less').onclick = () => adjust(price.valueAsNumber - 1)
get('more').onclick = () => adjust(price.valueAsNumber + 1)
get('restore').onclick = () => adjust(45)
price.oninput = () => adjust(price.value)
adjust(price.value)

const route = get('route'),
  order = get('order')
function compare() {
  get('comparison').innerHTML = receipt(route.value, Number(order.value))
}
route.onchange = order.onchange = compare
compare()
const tabs = Array.from(document.querySelectorAll('.switches button'))
function show(which) {
  for (const b of tabs) {
    b.setAttribute('aria-pressed', String(b === which))
    get(b.getAttribute('aria-controls')).hidden = b !== which
  }
}
for (const [idx, b] of tabs.entries()) {
  b.onclick = () => show(b)
  b.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const j =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? tabs.length - 1
          : (idx + (e.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length
    show(tabs[j])
    tabs[j].focus()
  }
}

const compareDestination = mountComparison(get)
const issue = get('issue')
const saved = new URLSearchParams(location.search).get('issue')
if (Array.from(issue.options).some((o) => o.value === saved)) issue.value = saved
const issueStatus = get('issue-message')
shareLink(get('copy-issue'), () => siteURL(zh, issuePath(issue.value)), issueStatus)
function showIssue() {
  issueStatus.textContent = ''
  for (const item of get('repair-results').children) item.hidden = item.dataset.issue !== issue.value
}
issue.onchange = showIssue
showIssue()
const locale = get('locale')
const address = locale.href
function links() {
  const id = location.hash.slice(1)
  if (id === 'tickets') get(id).scrollIntoView()
  const suffix =
    id === 'repairs' ? issuePath(issue.value) : id === 'compare' ? compareDestination() : demoDestination(id)
  locale.href = address + suffix
  if (['try', 'tickets', 'runs', 'repairs', 'compare'].includes(id)) get(id).open = true
  if (
    [
      'view-budget',
      'view-calculation',
      'view-desk',
      'view-projects',
      'view-reports',
      'view-sources',
    ].includes(id)
  ) {
    show(tabs.find((b) => b.getAttribute('aria-controls') === id))
    get(id).scrollIntoView()
  }
}
for (const control of [issue, get('study'), get('effort'), get('peer')])
  control.addEventListener('change', links)
get('demo').addEventListener('tourchange', links)
addEventListener('hashchange', links)
links()
