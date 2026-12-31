import { $, $$, tr as t, en, icon, esc, language, relative, listen } from '../shared/ui.mjs'
import { read, save, connect, shared, isVolatile } from '../shared/storage.mjs'
import * as domain from './state.mjs'
import { stream } from './model.mjs'
import { compose, hasDraft } from './write.mjs'

document.title = t('岛屿来信 · 旅行图文与短帖', 'Isle Post · Travel prints & notes')
const tabs = {
  photo: t('图文', 'Photos'),
  note: t('短帖', 'Notes'),
  following: t('关注', 'Following'),
  saved: t('收藏', 'Saved'),
  mine: t('我的', 'My posts'),
}
const key = 'isles.options'
const previous = read(key) ?? {}
const options = {
  tab: Object.hasOwn(tabs, previous.tab) ? previous.tab : 'photo',
  order: previous.order === 'popular' ? 'popular' : 'latest',
  query: typeof previous.query === 'string' ? previous.query.slice(0, 90) : '',
}
const root = $('#app')
const action = (name, title, id = '', style = '', more = '') =>
  `<button data-do="${name}" data-id="${esc(id)}" class="${style}" ${more}>${title}</button>`
const optionsList = Object.entries(tabs)
  .map(([k, v]) => action('tab', v, k))
  .join('')
root.innerHTML = `<header><div>
 <a href="${relative('../') + '#isles'}" class="brand" aria-label="${t('回到作品集', 'All works')}"><svg viewBox="0 0 44 34" width="44" height="34" aria-hidden="true"><rect x="1" y="3" rx="5" width="42" height="29" fill="currentColor"/><path d="M4 8 22 21 40 8" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="34" cy="7" r="6" fill="#ff7944"/></svg>${t('岛屿来信', 'Isle Post')}</a>
 <label class="search">${icon('search', 19)}<input type="search" id="query" aria-label="${t('搜索', 'Search')}" placeholder="${t('搜地点、话题或作者', 'Places, tags or people')}" maxlength="90" value="${esc(options.query)}"></label>
 <div class="tools">${language()}${action('compose', icon('plus', 18) + '<span id="write-label"></span>', '', 'primary')}</div>
 </div></header>
 <main>
 <div class="filters"><nav aria-label="${t('浏览', 'Browse')}">${optionsList}</nav>
 <div class="controls">${action('reload', icon('reset', 18), '', 'refresh', 'aria-label="' + t('刷新', 'Refresh') + '"')}
 <select id="order" aria-label="${t('排序', 'Sort')}"><option value="latest">${t('最新', 'Newest')}</option><option value="popular">${t('最热', 'Popular')}</option></select></div></div>
 <div class="explain"><span id="mode"></span><a href="${relative('../') + '#isles'}">${t('作品集', 'All works')} ${icon('diagonal', 13)}</a></div>
 <p id="result" class="sr" role="status"></p>
 <div id="posts"></div>
 <button id="more" data-do="more" hidden>${t('再看一些', 'Load more')}</button>
 </main>
 <div id="toaster" role="status" hidden></div>
 <dialog aria-labelledby="detail-title"></dialog>`
const dialog = $('dialog'),
  posts = $('#posts'),
  toaster = $('#toaster')
let data = { ...domain.initial(), actor: 'visitor' },
  pageSize = 20,
  items = [],
  busy = false,
  timer,
  reloadId = 0,
  restore = null,
  opened = '',
  deleting = false
const session = await connect('isles', domain)
const notes = new Map()
const optionsChanged = () => save(key, options)
const display = (p) => (en && p.english ? { ...p, ...p.english } : p)
const authorName = (k) =>
  k === data.actor ? t('我', 'Me') : domain.authors[k]?.[+en] || t('旅人 ', 'Traveler ') + k.slice(-5)
const byId = (id) => data.posts.find((p) => p.id === id)
const member = () => data.people[data.actor] ?? { likes: [], saves: [], follows: [] }
function author(id) {
  const number = [...id].reduce((v, c) => c.codePointAt(0) + v, 0) % 6
  return `<span class="person"><span class="avatar tone-${number}" aria-hidden="true">${esc(authorName(id).slice(0, 1))}</span>${esc(authorName(id))}</span>`
}
function date(stamp) {
  return new Date(stamp).toLocaleDateString(en ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
function tags(p) {
  return `<div class="tags">${p.tags.map((v) => action('tag', '#' + esc(v), v)).join('')}</div>`
}
function reactions(p, full = false) {
  const mine = member()
  const react = (op, type, name, n, active) =>
    action(
      op,
      icon(type, 19, active) + (n !== '' ? '<span>' + n + '</span>' : ''),
      p.id,
      'reaction ' + op,
      `aria-label="${name}" aria-pressed="${active}"`,
    )
  return `<div class="reactions">
 ${react('like', 'heart', t('喜欢', 'Like'), p.hearts, mine.likes.includes(p.id))}
 ${full ? react('save', 'save', t('收藏', 'Save'), '', mine.saves.includes(p.id)) : ''}
 ${full ? action('reply', icon('bubble', 19) + '<span>' + p.replies.length + '</span>', p.id, 'reaction', 'aria-label="' + t('回复', 'Reply') + '"') : ''}
 </div>`
}
function follow(p) {
  if (p.author === data.actor) return action('remove', t('删除', 'Delete'), p.id, 'danger')
  const yes = member().follows.includes(p.author)
  return action(
    'follow',
    yes ? t('已关注', 'Following') : t('关注作者', 'Follow'),
    p.author,
    'follow',
    `aria-pressed="${yes}"`,
  )
}

function item(p) {
  const save = member().saves.includes(p.id)
  if (p.kind === 'note')
    return `<article class="note" data-post="${p.id}">
 <div class="note-head">${author(p.author)}<time>${date(p.stamp)}</time></div>
 <h2>${action('open', esc(p.body), p.id, 'note-text')}</h2>${tags(p)}
 <div class="byline">${follow(p)}${reactions(p, true)}</div></article>`
  return `<article data-post="${p.id}" class="picture">
 <div class="cover">
 ${action('open', `<img src="${esc(p.image)}" alt="${esc(p.alt)}">`, p.id, 'expand')}
 ${action('save', icon('save', 18, save), p.id, 'bookmark', `aria-label="${t('收藏', 'Save')} ${esc(p.title)}" aria-pressed="${save}"`)}
 </div>
 <h2>${action('open', esc(p.title), p.id, 'title')}</h2>
 <div class="byline">${author(p.author)}${reactions(p)}</div></article>`
}
const nothing = {
  photo: t('没有匹配的图文。', 'No photos match.'),
  note: t('没有匹配的短帖。', 'No notes match.'),
  saved: t('喜欢的图文和短帖可以收藏在这里。', 'Save a post to keep it here.'),
  following: t('打开一篇来信，关注喜欢的作者。', 'Open a post to follow its author.'),
  mine: t('你还没有发布来信。', 'Write your first post.'),
}
function feedback(text) {
  const el = dialog.open ? $('#error', dialog) : toaster
  if (!el) return
  clearTimeout(timer)
  el.textContent = text
  el.hidden = false
  timer = setTimeout(() => {
    el.hidden = true
  }, 4100)
}
function status() {
  $('#write-label').textContent = hasDraft() ? t('继续写', 'Resume') : t('发布', 'Post')
  $('#mode').textContent =
    (isVolatile()
      ? t('临时浏览', 'Temporary session')
      : shared
        ? t('本机共享', 'Local group')
        : t('仅此浏览器', 'This browser only')) +
    t(' · 示例作者、帖子和互动数为虚构内容', ' · Sample posts, authors and counts are fictional')
}
const sizeItems = new ResizeObserver((changes) => {
  for (const { target, contentRect } of changes) {
    if (!target.isConnected || !contentRect.height) continue
    target.style.gridRowEnd = 'span ' + Math.ceil(contentRect.height + 25)
  }
})
function results() {
  const query = options.query.trim().normalize('NFKC').toLowerCase().replace(/^#+/, '')
  const all = stream(data, data.actor, { ...options, query: '' }).map(display)
  items = query
    ? all.filter((p) =>
        [p.title, p.body, authorName(p.author), ...p.tags].some((v) =>
          v.normalize('NFKC').toLowerCase().includes(query),
        ),
      )
    : all
}
function draw() {
  const before = document.activeElement?.closest('article')
  const op = document.activeElement?.dataset.do
  results()
  for (const el of $$('[data-do=tab]')) el.setAttribute('aria-pressed', String(el.dataset.id === options.tab))
  $('#result').textContent = t('共 ' + items.length + ' 篇', items.length + ' posts')
  sizeItems.disconnect()
  posts.className =
    options.tab === 'note' || (items.length && items.every((p) => p.kind === 'note')) ? 'timeline' : 'masonry'
  posts.innerHTML = items.slice(0, pageSize).map(item).join('')
  if (!items.length) {
    posts.className = 'empty'
    posts.innerHTML = `<p>${options.query ? t('没有符合条件的来信。', 'Nothing found.') : nothing[options.tab]}</p>${action('clear', t('看看图文', 'Discover photos'), '', 'primary')}`
  } else if (posts.className === 'masonry') {
    for (const article of $$('article', posts)) sizeItems.observe(article)
  }
  $('#more').hidden = items.length <= pageSize
  if (before && op)
    $(`article[data-post="${before.dataset.post}"] [data-do="${op}"]`, posts)?.focus({ preventScroll: true })
  status()
}
function reset() {
  optionsChanged()
  pageSize = 20
  draw()
}
function go(tab, query = '') {
  options.tab = tab
  options.query = query
  $('#query').value = query
  reset()
  window.scrollTo(0, 0)
}
function close() {
  const id = opened
  opened = ''
  deleting = false
  dialog.close()
  dialog.replaceChildren()
  const after = id ? $(`article[data-post="${id}"] [data-do=open]`) : null
  const target = restore?.isConnected ? restore : (after ?? $('[data-do=compose]'))
  target.focus({ preventScroll: true })
  restore = null
}
function open(content, kind) {
  const showing = dialog.open
  const top = dialog.scrollTop
  const prev = document.activeElement
  if (!showing) restore = prev
  dialog.className = kind
  dialog.innerHTML =
    action('close', icon('close', 20), '', 'close', 'aria-label="' + t('关闭', 'Close') + '"') +
    content +
    '<p id="error" role="status" hidden></p>'
  if (!dialog.open) dialog.showModal()
  if (!showing) {
    dialog.scrollTop = 0
    $('.close', dialog).focus({ preventScroll: true })
  } else {
    dialog.scrollTop = top
    const next = prev?.dataset.do
    const node = next ? $$('[data-do]', dialog).find((el) => el.dataset.do === next) : null
    ;(node ?? $('.close', dialog)).focus({ preventScroll: true })
  }
}
function detail(id) {
  const original = byId(id)
  if (!original) {
    if (dialog.open) close()
    return
  }
  const p = display(original)
  const photo = p.kind === 'photo'
  opened = p.id
  const replies = p.replies
    .map(
      (r) =>
        `<div class="response">${author(r.author)}<p>${esc(r.body)}</p><time>${date(r.stamp)}</time></div>`,
    )
    .join('')
  open(
    `<article class="inside">
 ${photo ? `<div class="enlarge"><img src="${esc(p.image)}" alt="${esc(p.alt)}"></div>` : ''}
 <div class="read"><div class="meta">${author(p.author)}${follow(p)}</div>
 <div class="confirm" ${deleting ? '' : 'hidden'}><p>${t('确认删除这篇来信及全部回复？', 'Delete this post and its replies?')}</p>
 ${action('keep', t('保留', 'Keep'))}${action('delete', t('删除', 'Delete'), p.id, 'danger')}</div>
 <h2 id="detail-title" class="${photo ? '' : 'sr'}">${photo ? esc(p.title) : t('短帖', 'Note')}</h2>
 <p class="body">${esc(p.body)}</p>${tags(p)}
 <time>${date(p.stamp)}</time>
 ${reactions(p, true)}
 <div class="discussion">${replies}</div>
 <form id="comment"><input name="comment" value="${esc(notes.get(id) || '')}" aria-label="${t('回复', 'Reply')}" placeholder="${t('写下你的回复…', 'Join the conversation…')}"><button type="submit">${t('发送', 'Send')}</button></form>
 </div></article>`,
    photo ? 'post' : 'short',
  )
  $('#comment input').oninput = (e) => notes.set(id, e.target.value)
  $('#comment').onsubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    const text = $('#comment input').value.trim()
    if (!text || [...text].length > 280) return feedback(t('回复限 1 至 280 个字。', 'Use 1–280 characters.'))
    try {
      await submit({ type: 'reply', id, body: text })
      notes.delete(id)
      detail(id)
      $('.response:last-child')?.scrollIntoView({ block: 'nearest' })
      $('#comment input').focus()
    } catch (e) {
      feedback(e.message)
    }
  }
}

async function load() {
  const id = ++reloadId
  const live = await session.send()
  if (id !== reloadId) return
  data = live
  draw()
  if (opened) detail(opened)
}
async function submit(event) {
  if (busy) throw Error(t('有一项更改正在保存。', 'Saving changes.'))
  reloadId++
  busy = true
  try {
    data = await session.send(event)
    draw()
  } catch (e) {
    if (e.message === 'stale') {
      try {
        await load()
      } catch {}
      throw Error(
        t('有新内容，已刷新。请核对后再点一次。', 'New activity. Check the refreshed post and try again.'),
      )
    }
    if (e.message === 'size')
      throw Error(t('存储已满。请清理你自己的旧帖。', 'Storage full. Remove an old post first.'))
    throw Error(t('没有保存成功。请刷新后检查。', 'Could not save. Refresh to check your post.'))
  } finally {
    busy = false
  }
}
listen(root, async (op, button) => {
  if (busy) return
  const { id } = button.dataset
  try {
    switch (op) {
      case 'tab':
        go(id)
        return
      case 'clear':
        go('photo')
        return
      case 'more':
        pageSize += 20
        draw()
        return
      case 'reload':
        await load()
        feedback(t('已刷新。', 'Up to date.'))
        return
      case 'tag':
        if (dialog.open) close()
        go(options.tab, '#' + id)
        return
      case 'compose':
        open('<div class="editor"></div>', 'editor-dialog')
        compose(
          $('.editor', dialog),
          options.tab === 'note' ? 'note' : 'photo',
          async (event) => {
            await submit(event)
            close()
            go('mine')
            feedback(
              shared
                ? t('已发布到本机共享社区。', 'Posted to this local group.')
                : t('已发布，仅此浏览器可见。', 'Posted in this browser.'),
            )
          },
          status,
        )
        return
      case 'close':
        close()
        return
      case 'open':
        detail(id)
        return
      case 'reply':
        if (!opened) detail(id)
        $('#comment input')?.focus()
        return
      case 'remove':
        if (!opened) detail(id)
        if (byId(opened)?.author !== data.actor) return
        deleting = true
        detail(opened)
        $('[data-do=keep]', dialog).focus()
        return
      case 'keep':
        deleting = false
        detail(opened)
        return
      case 'delete':
        if (!deleting || id !== opened) return
        await submit({ type: 'remove', id })
        notes.delete(id)
        close()
        feedback(t('已删除这篇来信。', 'Post deleted.'))
        return
      case 'like':
      case 'save':
      case 'follow':
        await submit({ type: op, id })
        if (opened) detail(opened)
        return
    }
  } catch (e) {
    feedback(e.message)
  }
})
$('#query').oninput = (e) => {
  options.query = e.target.value
  reset()
}
$('#order').value = options.order
$('#order').onchange = (e) => {
  options.order = e.target.value
  reset()
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (!busy) close()
})
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog || busy) return
  const { top, bottom, left, right } = dialog.getBoundingClientRect()
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) close()
})
try {
  await load()
} catch {
  draw()
  feedback(t('无法读取已保存的内容，请稍后刷新。', 'Saved posts unavailable. Try refreshing.'))
}
