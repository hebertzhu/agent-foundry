import { formatTokens } from './format.mjs'
import { icon } from './icons.mjs'
export { icon }
const language = sessionStorage.getItem('workspace-language') || localStorage.getItem('language')
export const zh = language ? language === 'zh' : /^zh/i.test(navigator.language)
export function theme(flip = false) {
  const darkKey = 'ab3-dark'
  const pref = localStorage.getItem(darkKey)
  let dark = pref == null ? matchMedia('(prefers-color-scheme: dark)').matches : pref === 'true'
  if (flip) {
    dark = !dark
    localStorage.setItem(darkKey, JSON.stringify(dark))
  }
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
theme()
export const t = (en, cn) => (zh ? cn : en)
document.documentElement.lang = t('en', 'zh-CN')
export const projectName = (p) => (p?.example ? t('Ticket desk', '退票演示') : p?.name || '')
export const repo = 'https://github.com/hebertzhu/arcbolt'
export const el = (id) => document.getElementById(id)
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const active = (s) => ['queued', 'preparing', 'running', 'waiting', 'stopping', 'checking'].includes(s)
export const names = {
  queued: t('Queued', '排队中'),
  preparing: t('Preparing', '准备副本'),
  running: t('Working', '执行中'),
  waiting: t('Permission needed', '待授权'),
  checking: t('Verifying', '验收中'),
  passed: t('Verified', '已通过'),
  failed: t('Checks failed', '未通过'),
  error: t('Error', '出错'),
  unverified: t('Needs checks', '待验收'),
  stopped: t('Stopped', '已停止'),
  stopping: t('Stopping', '停止中'),
  unchanged: t('No changes', '无改动'),
  planned: t('Plan ready', '计划就绪'),
  applied: t('Applied', '已采用'),
  interrupted: t('Interrupted', '已中断'),
  archived: t('Archived', '已归档'),
}
export const tone = (s) =>
  ['applied', 'passed', 'planned'].includes(s)
    ? 'good'
    : ['error', 'failed'].includes(s)
      ? 'bad'
      : active(s) || s === 'unverified'
        ? 'hot'
        : 'muted'
export function stateIcon(s, size = 15) {
  const name =
    {
      queued: 'clock-3',
      applied: 'git-merge',
      waiting: 'lock-keyhole',
      unverified: 'circle-alert',
      planned: 'list-checks',
      stopped: 'circle-pause',
      archived: 'archive',
    }[s] ||
    (active(s)
      ? 'loader-circle'
      : tone(s) === 'good'
        ? 'circle-check'
        : tone(s) === 'bad'
          ? 'circle-x'
          : 'circle-dot')
  return (
    `<span class="state-dot ` +
    tone(s) +
    (name === 'loader-circle' ? ' spin' : '') +
    `" aria-hidden="true">` +
    icon(name, size) +
    '</span>'
  )
}
export const badge = (status) =>
  `<span class="status ` + tone(status) + '">' + stateIcon(status) + esc(names[status]) + '</span>'
export function action(act, ico, text = '', attrs = '', style = '') {
  return (
    `<button type="button" class="btn ` +
    style +
    `" data-act="` +
    act +
    `" ` +
    attrs +
    '>' +
    (ico ? icon(ico) : '') +
    (text ? '<span>' + esc(text) + '</span>' : '') +
    '</button>'
  )
}
export const small = (act, ico, label, attrs = '', style = '') =>
  action(act, ico, '', `title="` + esc(label) + `" aria-label="` + esc(label) + `" ` + attrs, 'mini ' + style)
export const time = (ms) => {
  if (!ms || ms < 1000) return ms ? Math.max(1, ms) + ' ms' : '—'
  const seconds = Math.floor(ms / 1000)
  return seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
}
export function duration(r) {
  return time(r.elapsed + (active(r.status) && r.startedAt ? Math.max(0, Date.now() - r.startedAt) : 0))
}
export const tokens = (n) => (Number.isFinite(n) ? formatTokens(n, zh ? 'zh-CN' : 'en-US') : '—')
export const changes = (c) =>
  c
    ? `<span class="diffstat"><span class="good">+` +
      c.added +
      '<' +
      `/span><span class="bad">−` +
      c.removed +
      '</span></span>'
    : ''
export const attrs = (name, value) => 'data-' + name + '="' + esc(value) + '"'
export function set(id, html) {
  const target = el(id)
  if (!target || target._view === html) return
  const scrollers = [...target.querySelectorAll('[data-scroll]')].map((node) => [
    node.dataset.scroll,
    node.scrollTop,
    node.scrollLeft,
  ])
  const focused = target.contains(document.activeElement) ? document.activeElement : null
  const identity = focused
    ? [
        focused.dataset.act,
        focused.dataset.id,
        focused.dataset.tab,
        focused.dataset.name,
        focused.dataset.side,
      ]
    : null
  const expanded = [...target.querySelectorAll('details[open]')].map((n) => n.id).filter(Boolean)
  target.innerHTML = html
  target._view = html
  for (const id of expanded) if (el(id)) el(id).open = true
  for (const node of target.querySelectorAll('[data-scroll]')) {
    const saved = scrollers.find(([key]) => key === node.dataset.scroll)
    if (saved) node.scrollTo(saved[2], saved[1])
  }
  if (identity?.[0])
    [...target.querySelectorAll('[data-act]')]
      .find(
        (n) =>
          n.dataset.act === identity[0] &&
          n.dataset.id === identity[1] &&
          n.dataset.tab === identity[2] &&
          n.dataset.name === identity[3] &&
          n.dataset.side === identity[4],
      )
      ?.focus({ preventScroll: true })
}
export function toast(message, bad = false) {
  const node = document.createElement('div')
  node.className = 'toast' + (bad ? ' danger' : '')
  node.textContent = message
  const host = el('sheet').open ? el('sheet') : el('toasts')
  host.querySelectorAll('.toast').forEach((n) => n.remove())
  node.setAttribute('role', bad ? 'alert' : 'status')
  host.append(node)
  setTimeout(() => node.remove(), bad ? 8000 : 2300)
}
export function download(filename, data) {
  const a = document.createElement('a')
  a.download = filename
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain;charset=utf-8' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
export function options(items, value) {
  return items
    .map(
      ([id, label, disabled]) =>
        '<option value="' +
        esc(id) +
        '" ' +
        (value === id ? 'selected ' : '') +
        (disabled ? 'disabled' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('')
}
export function modal(title, body, footer = '', wide = false) {
  const d = el('sheet')
  d.className = wide ? 'wide' : ''
  d.setAttribute('aria-label', title)
  d.innerHTML =
    '<header><h2>' +
    esc(title) +
    '</h2>' +
    small('close', 'x', t('Close', '关闭')) +
    '</header><div class="body">' +
    body +
    '</div>' +
    (footer ? '<footer>' + footer + '</footer>' : '')
  if (!d.open) d.showModal()
  d.querySelector('[autofocus]')?.focus()
}
export function confirmAction(title, summary, go, danger = false) {
  modal(
    title,
    '<div class="confirm">' + esc(summary) + '</div>',
    action('close', '', t('Cancel', '取消')) +
      action('confirm', '', go, '', danger ? 'danger solid' : 'accent'),
  )
  return new Promise((resolve) => {
    const d = el('sheet')
    d.addEventListener(
      'close',
      () => {
        resolve(d.returnValue === 'yes')
        d.returnValue = ''
      },
      { once: true },
    )
    d.querySelector('[data-act="confirm"]').onclick = () => d.close('yes')
  })
}
