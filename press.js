const zh = document.documentElement.lang === 'zh-CN'
const t = (en, cn) => (zh ? cn : en)
const links = [...document.querySelectorAll('.topics a')]
const entries = [...document.querySelectorAll('article')]
const locale = document.getElementById('language')
const alternate = locale.href
const live = document.getElementById('copy-state')
let clear
function announce(text) {
  clearTimeout(clear)
  live.textContent = text
  clear = setTimeout(() => {
    live.textContent = ''
  }, 3400)
}

function choose() {
  const anchor = location.hash === '#sales' ? '#budget' : location.hash
  const article = entries.find((p) => '#' + p.id === anchor) || entries[0]
  for (const a of entries) a.hidden = a !== article
  for (const button of links) {
    if (button.hash === '#' + article.id) button.setAttribute('aria-current', 'true')
    else button.removeAttribute('aria-current')
  }
  locale.href = alternate + '#' + article.id
}
for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    choose()
  })
}
addEventListener('popstate', choose)
addEventListener('hashchange', () => {
  if (links.some((l) => l.hash === location.hash)) choose()
})
choose()

for (const article of entries) {
  const draft = article.querySelector('textarea')
  const buttons = [...article.querySelectorAll('[data-variant]')]
  const restore = article.querySelector('.restore')
  const counter = article.querySelector('.text-count')
  const copy = article.querySelector('[data-copy="caption"]')
  const attach = article.querySelector('.attach')
  const demo = article.querySelector('[data-copy="link"]').dataset.target
  const fullText = () => draft.value + (attach.checked ? '\n\n' + demo : '')
  const versions = { short: draft.defaultValue, long: draft.dataset.long }
  const saved = { ...versions }
  let current = 'short'
  const sync = () => {
    saved[current] = draft.value
    counter.textContent = Array.from(fullText()).length + t(' characters', ' 字符')
    restore.disabled = draft.value === versions[current]
    copy.disabled = !draft.value.trim()
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.variant === current))
    draft.style.height = '0px'
    draft.style.height = Math.min(400, Math.max(122, draft.scrollHeight + 2)) + 'px'
  }
  attach.addEventListener('change', sync)
  draft.addEventListener('input', sync)
  restore.addEventListener('click', () => {
    draft.value = versions[current]
    sync()
    draft.focus()
  })
  for (const button of buttons)
    button.addEventListener('click', () => {
      current = button.dataset.variant
      draft.value = saved[current]
      sync()
    })
  for (const button of article.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const link = button.dataset.copy === 'link'
      const text = link ? demo : fullText()
      try {
        await navigator.clipboard.writeText(text)
        announce(link ? t('Demo link copied', '已复制体验链接') : t('Caption copied', '已复制文案'))
      } catch {
        // A denied clipboard permission should never discard a user's edits.
        const manual = document.createElement(link ? 'input' : 'textarea')
        if (!link) manual.rows = 5
        manual.readOnly = true
        manual.className = 'manual'
        manual.setAttribute(
          'aria-label',
          link ? t('Demo link', '体验链接') : t('Caption ready to copy', '可复制的完整文案'),
        )
        manual.value = text
        button.parentElement.after(manual)
        manual.focus()
        manual.select()
        manual.addEventListener('blur', () => manual.remove(), { once: true })
        announce(t('Text selected. Use Copy on your device.', '已选中，请使用设备的复制功能。'))
      }
    })
  }
  const observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0 && entry.contentRect.width !== width) {
      width = entry.contentRect.width
      sync()
    }
  })
  let width = 0
  observer.observe(article.querySelector('.writer'))
  sync()
}
document.body.classList.add('interactive')
