import { $, tr as t, esc, icon, listen } from '../shared/ui.mjs'
import { read, save } from '../shared/storage.mjs'
import { prepare } from './photo.mjs'

const key = 'isles.draft'
const blank = () => ({ kind: 'photo', title: '', body: '', tags: '', image: '', alt: '' })
export function hasDraft() {
  return !!read(key)
}
function loadDraft(type) {
  const last = read(key)
  const form = blank()
  if (!last) {
    form.kind = type
    return form
  }
  for (const k of ['title', 'body', 'tags', 'alt']) if (typeof last[k] === 'string') form[k] = last[k]
  if (
    typeof last.image === 'string' &&
    /^data:image\/(?:webp|png);base64,/.test(last.image) &&
    last.image.length <= 540000
  )
    form.image = last.image
  if (last.kind === 'note') form.kind = 'note'
  return form
}
const len = (s) => [...s.trim()].length
export function compose(host, preferred, onSubmit, onSaved) {
  let draft = loadDraft(preferred),
    fileVersion = 0,
    working = false,
    sending = false
  host.innerHTML = `<section class="compose">
 <h2 id="detail-title">${t('写一封岛屿来信', 'Post from the island')}</h2>
 <div class="tabs"><button data-do="type" data-kind="photo">${t('图文', 'Photo')}</button><button data-do="type" data-kind="note">${t('短帖', 'Note')}</button></div>
 <form id="write">
 <div id="with-photo">
 <label class="upload" for="file"><input class="sr" id="file" type="file" accept="image/webp,image/png,image/jpeg"><img hidden id="preview" alt=""><span>${icon('plus', 18)}<b>${t('选择图片', 'Choose photo')}</b></span><small>PNG / JPEG / WebP · ≤ 12 MB</small></label>
 <label>${t('图片描述', 'Image description')}<input id="alt" value="${esc(draft.alt)}" placeholder="${t('让看不见照片的人也能了解画面', 'Describe the scene for someone who cannot see it')}"></label>
 <label>${t('标题', 'Title')}<input id="title" value="${esc(draft.title)}" placeholder="${t('给这一刻起个名字', 'Name this moment')}"></label>
 </div>
 <label>${t('正文', 'Text')}<textarea id="body" rows="4" placeholder="${t('今天想寄出什么消息？', 'What would you like to share?')}">${esc(draft.body)}</textarea></label>
 <div id="remaining"></div>
 <label>${t('话题', 'Tags')}<input id="tags" value="${esc(draft.tags)}" placeholder="${t('用空格分隔，最多五个', 'Up to five, separated by spaces')}"></label>
 <div class="write-info"><span id="draft"></span><button type="button" data-do="discard">${t('清空草稿', 'Discard draft')}</button></div>
 <div id="discard" hidden><p>${t('清除这份草稿和图片？', 'Delete this draft and its photo?')}</p><button type="button" data-do="keep">${t('保留', 'Keep')}</button><button type="button" class="danger" data-do="erase">${t('确认清空', 'Delete')}</button></div>
 <p id="write-error" role="alert"></p>
 <button type="submit" class="primary">${t('发布', 'Publish')}</button>
 </form></section>`
  const form = $('#write', host),
    error = $('#write-error', host)
  const photo = () => draft.kind === 'photo'
  function update() {
    const max = photo() ? 1000 : 280
    const n = len(draft.body)
    $('#remaining', host).textContent = n + ' / ' + max
    $('#remaining', host).classList.toggle('danger', n > max)
    $('#with-photo', host).hidden = !photo()
    for (const b of host.querySelectorAll('[data-kind]'))
      b.setAttribute('aria-pressed', String(b.dataset.kind === draft.kind))
    const preview = $('#preview', host)
    preview.hidden = !draft.image
    if (draft.image && preview.getAttribute('src') !== draft.image) preview.src = draft.image
    if (!draft.image) preview.removeAttribute('src')
    form.querySelector('[type=submit]').disabled = working || sending
  }
  function persist() {
    const filled = ['body', 'image', 'alt', 'tags', 'title'].some((k) => draft[k])
    const saved = save(key, filled ? draft : null)
    $('#draft', host).textContent = filled
      ? saved
        ? t('草稿已存在本浏览器', 'Saved in this browser')
        : t('存储空间不足，仅保留在当前页面', 'Not persisted. Keep this tab open.')
      : ''
    onSaved()
    update()
  }
  form.oninput = (e) => {
    if (!['body', 'title', 'tags', 'alt'].includes(e.target.id)) return
    draft[e.target.id] = e.target.value
    error.textContent = ''
    persist()
  }
  $('#file', host).onchange = async (e) => {
    const version = ++fileVersion
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    working = true
    update()
    error.textContent = ''
    try {
      const image = await prepare(file)
      if (version !== fileVersion || !host.isConnected) return
      draft.image = image
      persist()
    } catch {
      if (version === fileVersion)
        error.textContent = t(
          '无法读取图片。换一张小于 12 MB、3200 万像素以内的 PNG、JPEG 或 WebP。',
          'Choose a valid PNG, JPEG or WebP up to 12 MB and 32 megapixels.',
        )
    } finally {
      if (version === fileVersion && host.isConnected) {
        working = false
        update()
      }
    }
  }
  listen(host, (op, button) => {
    if (sending) return
    if (op === 'type') {
      draft.kind = button.dataset.kind
      error.textContent = ''
      persist()
    }
    if (op === 'discard' || op === 'keep') $('#discard', host).hidden = op !== 'discard'
    if (op === 'erase') {
      fileVersion++
      working = false
      draft = { ...blank(), kind: draft.kind }
      for (const k of ['body', 'title', 'alt', 'tags']) $('#' + k, host).value = ''
      error.textContent = ''
      $('#discard', host).hidden = true
      persist()
    }
  })
  function invalid(msg, id) {
    error.textContent = msg
    $('#' + id, host).focus()
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (working || sending) return
    const tags = [...new Set(draft.tags.split(/[\s,，、#]+/).filter(Boolean))]
    if (photo()) {
      if (!draft.image) return invalid(t('请先选择图片。', 'Add a photo first.'), 'file')
      if (!len(draft.alt) || len(draft.alt) > 160)
        return invalid(t('图片描述需要 1 至 160 个字。', 'Add a description in 1–160 characters.'), 'alt')
      if (!len(draft.title) || len(draft.title) > 60)
        return invalid(t('标题需要 1 至 60 个字。', 'Add a title in 1–60 characters.'), 'title')
    } else if (!len(draft.body)) return invalid(t('短帖不能为空。', 'Write a note first.'), 'body')
    if (len(draft.body) > (photo() ? 1000 : 280))
      return invalid(t('正文超出字数限制。', 'Shorten the text.'), 'body')
    if (tags.length > 5 || tags.some((k) => len(k) > 24))
      return invalid(
        t('话题最多五个，每个不超过 24 字。', 'Up to five tags of at most 24 characters each.'),
        'tags',
      )
    sending = true
    update()
    form.inert = true
    try {
      await onSubmit({
        type: 'create',
        kind: draft.kind,
        body: draft.body,
        tags,
        ...(photo() ? { title: draft.title, alt: draft.alt, image: draft.image } : {}),
      })
      save(key, null)
      onSaved()
    } catch (e) {
      error.textContent = e.message
    } finally {
      sending = false
      form.inert = false
      if (host.isConnected) update()
    }
  }
  update()
  if (hasDraft()) $('#draft', host).textContent = t('已恢复上次草稿', 'Draft restored')
}
