import { language, zh } from '../studio/common.mjs'
import { quote, receipt } from './experience.mjs'
import { mountComparison, shareLink } from './compare.mjs'
import { issuePath, siteURL } from './result-links.mjs'
import './demo.mjs'

language(document.documentElement.lang.startsWith('zh'))
const get = (id) => document.getElementById(id)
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
  const suffix =
    id === 'repairs' ? issuePath(issue.value) : id === 'compare' ? compareDestination() : location.hash
  locale.href = address + suffix
  if (['tickets', 'runs', 'repairs', 'compare'].includes(id)) get(id).open = true
  if (['view-budget', 'view-calculation', 'view-desk'].includes(id)) {
    show(tabs.find((b) => b.getAttribute('aria-controls') === id))
    get(id).scrollIntoView()
  }
}
for (const control of [issue, get('study'), get('effort'), get('peer')])
  control.addEventListener('change', links)
addEventListener('hashchange', links)
links()
