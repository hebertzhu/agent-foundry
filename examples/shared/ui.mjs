export const $ = (selector, root = document) => root.querySelector(selector)
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
export const esc = (s = '') =>
  String(s).replace(
    /[<>&"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const qs = new URL(location.href).searchParams
export const en = qs.get('lang') === 'en'
export const tr = (zh, english) => (en ? english : zh)
export const relative = (to) => to + (en ? '?lang=en' : '')
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
document.documentElement.lang = tr('zh-CN', 'en')
export function language() {
  const url = new URL(location.href)
  url.searchParams.set('lang', tr('en', 'zh'))
  return `<a class="language" hreflang="${tr('en', 'zh')}" aria-label="${tr('English version', '切换至中文')}" href="${esc(url.search + url.hash)}">${tr('EN', '中文')}</a>`
}
const icons = {
  back: 'M20 12H4m7 7-7-7 7-7',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  diagonal: 'M5 19 19 5M6 5h13v13',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'm4 13 5 5L20 6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  reset: 'M4 10a8 8 0 1 1 2 7M4 4v6h6',
  layers: 'm12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  inspect: 'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6m-3-3v6',
  previous: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  save: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  heart: 'M12 21C8 17 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-6 9-10 13Z',
  bag: 'M4 8h16l1 13H3L4 8Zm4 1V6a4 4 0 1 1 8 0v3',
  bubble: 'M5 18a9 9 0 1 1 4 2l-6 1 2-3Z',
  search: 'M21 21l-5-5M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Z',
}
export function icon(key, size = 20, fill = false) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
}
export function listen(root, fn) {
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-do]')
    if (target && !target.disabled) fn(target.dataset.do, target, event)
  })
}
