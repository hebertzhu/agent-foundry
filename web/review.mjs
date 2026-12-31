import { t, esc, el, icon, attrs, active, action, small, modal, toast } from './ui.mjs'

const jump = (n) => [attrs('name', n.name), attrs('line', n.line), attrs('hash', n.hash)].join(' ')
const lineLabel = (n) => t('Line ' + n, '第 ' + n + ' 行')
const noteButton = (n) =>
  `<button type="button" class="jump-note" data-act="read" ${jump(n)} ${n.missing ? 'disabled' : ''}><strong>${esc(n.name)} · ${lineLabel(n.line)}</strong><span>${esc(n.text)}</span></button>`
export function noteList(notes, mode = 'list') {
  return notes
    .map((n) => {
      const key = attrs('note', n.id)
      const status = n.missing
        ? t('File unavailable', '文件不可用')
        : n.stale
          ? t('File changed. Recheck this line.', '文件已变更，请重新核对行号')
          : n.resolved
            ? t('Resolved', '已解决')
            : ''
      return `<div class="line-note ${n.resolved ? 'resolved' : ''}"><div>${mode === 'pick' ? `<strong>${esc(n.name)} · ${lineLabel(n.line)}</strong><span>${esc(n.text)}</span>` : noteButton(n)}${status ? `<small class="${n.stale ? 'hot' : ''}">${status}</small>` : ''}</div>
 ${mode === 'pick' ? (n.stale ? '' : action('include-note', 'plus', t('Insert', '加入要求'), key)) : `${small('resolve-note', n.resolved ? 'rotate-ccw' : 'check', n.resolved ? t('Reopen', '重新打开') : t('Resolve', '标为解决'), key + ' ' + attrs('resolved', n.resolved))}${small('remove-note', 'trash-2', t('Delete note', '删除批注'), key)}`}</div>`
    })
    .join('')
}
export function notePicker(notes) {
  const open = notes.filter((n) => !n.resolved)
  return open.length
    ? `<details class="note-picker"><summary>${t('Insert selected line notes', '按需加入行批注')} · ${open.length}</summary><p class="note">${t('Only text added to the instruction is sent. Recheck changed files first.', '只发送写进补充要求的批注。文件已变更的请先核对。')}</p>${noteList(open, 'pick')}</details>`
    : ''
}

export function reviewFiles(state, api, showError) {
  const sheet = el('sheet')
  let scope,
    timer,
    seq = 0,
    editing,
    view,
    position = 1,
    changed = false
  const activeEditor = () => editing && el('code-editor') && sheet.open
  const value = () => view?.value() ?? el('editor')?.value ?? ''
  const dirty = () =>
    activeEditor() &&
    ((changed && value() !== editing.text.replace(/\r\n?/g, '\n')) || el('note-text')?.value.trim())
  const leave = () => !dirty() || window.confirm(t('Discard unsaved changes?', '放弃未保存的改动？'))
  function destroy() {
    clearTimeout(timer)
    seq++
    view?.destroy()
    view = editing = null
    changed = false
  }
  sheet.addEventListener('close', () => {
    if (!sheet.open) destroy()
  })
  sheet.addEventListener('cancel', (e) => {
    if (!leave()) e.preventDefault()
  })
  window.addEventListener('beforeunload', (e) => {
    if (dirty()) {
      e.preventDefault()
      e.returnValue = true
    }
  })
  async function lookup() {
    const out = el('file-results')
    if (!out || !sheet.open) return
    const { id, query, filter } = scope
    const req = ++seq
    const scan = query.trim()
    const info = el('file-info')
    info.textContent = t('Looking in the candidate…', '正在查找候选副本…')
    const data = await api(scan ? 'find-lines' : 'files', { id, search: scan || filter, filter })
    if (req !== seq || el('file-results') !== out) return
    if (scan) {
      const { hits, visited, skipped, total, limited } = data
      info.textContent =
        t(
          `${hits.length} matching lines · ${visited} of ${total} files · ${skipped} skipped`,
          `命中 ${hits.length} 行 · 已查 ${visited} / ${total} 个文件 · 跳过 ${skipped} 个`,
        ) + (limited ? t(' · Limit reached. Narrow the path.', ' · 已到上限，可缩小路径范围。') : '')
      out.innerHTML = hits
        .map(
          (h) =>
            `<button type="button" data-act="read" class="line-hit" ${jump(h)} ${attrs('column', h.column)} ${attrs('length', h.match.length)}><b>${esc(h.name)} · ${lineLabel(h.line)}</b><code>${esc(h.before)}<mark>${esc(h.match)}</mark>${esc(h.after)}</code></button>`,
        )
        .join('')
    } else {
      info.textContent = t(
        `Showing ${data.paths.length} of ${data.total} files. Enter text to search inside them.`,
        `显示 ${data.paths.length} / ${data.total} 个文件。输入代码片段可查找所在行。`,
      )
      out.innerHTML = data.paths
        .map(
          (p) =>
            `<button type="button" data-act="read" ${attrs('name', p)}>${icon('file-text', 14)}<span>${esc(p)}</span></button>`,
        )
        .join('')
    }
  }
  async function browse(r) {
    if (!leave()) return
    destroy()
    if (scope?.id !== r.id) scope = { id: r.id, query: '', filter: '' }
    modal(
      t('Find in this candidate', '在候选副本中查找'),
      `<div class="file-query"><label>${t('Search file contents', '搜索文件内容')}<input id="file-content" autofocus maxlength="180" value="${esc(scope.query)}" placeholder="${t('A phrase or code snippet', '输入文字或代码片段')}"></label><label>${t('Filter by path', '按路径筛选')}<input id="file-query" maxlength="180" value="${esc(scope.filter)}" placeholder="src/"></label></div><p class="note" id="file-info" role="status"></p><div id="file-results" class="results"></div>`,
      '',
      true,
    )
    const update = (e) => {
      if (e.isComposing) return
      scope.filter = el('file-query').value
      scope.query = el('file-content').value
      clearTimeout(timer)
      seq++
      timer = setTimeout(() => lookup().catch(showError), scope.query ? 350 : 120)
    }
    for (const field of [el('file-query'), el('file-content')]) {
      field.oninput = field.oncompositionend = update
      field.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          clearTimeout(timer)
          lookup().catch(showError)
        }
      }
    }
    await lookup()
  }
  const list = async (r) => (r.lineNotes?.length ? api('line-notes', { id: r.id }) : [])
  const renderNotes = (notes) => {
    if (el('line-notes'))
      el('line-notes').innerHTML =
        noteList(editing ? notes.filter((n) => n.name === editing.name) : notes) ||
        (!editing ? `<p class="note">${t('No saved notes', '还没有批注')}</p>` : '')
  }
  async function all(r) {
    if (!leave()) return
    destroy()
    modal(
      t('Review notes', '审阅批注'),
      `<p class="note">${t('Only the notes you insert into a follow-up are sent to the agent.', '批注保存在本机。继续任务时可以选择要发给代理的批注。')}</p><div id="line-notes"></div>`,
      action('files', 'file-search', t('Find a line', '查找代码')),
      true,
    )
    const root = el('line-notes')
    const notes = await api('line-notes', { id: r.id })
    if (root === el('line-notes')) renderNotes(notes)
  }
  function moved(line, modified) {
    position = line
    changed ||= modified
    if (el('note-position')) el('note-position').textContent = lineLabel(position)
  }
  function jumpTo(data) {
    const line = Number(data.line) || 1,
      column = Number(data.column) || 0,
      length = Number(data.length) || 0
    if (data.hash && editing.hash !== data.hash)
      toast(t('File changed. Check the line before using it.', '文件已变更，请重新核对行号。'), true)
    if (view) return view.jump(line, column, length)
    const input = el('editor')
    if (!input) return
    const lines = input.value.split('\n')
    const at = Math.min(line, lines.length) - 1
    const offset =
      lines.slice(0, at).reduce((x, y) => x + y.length + 1, 0) + Math.min(column, lines[at].length)
    input.focus()
    input.setSelectionRange(offset, Math.min(input.value.length, offset + length))
    input.scrollTop = Math.max(0, at * parseFloat(getComputedStyle(input).lineHeight) - 100)
    moved(at + 1, false)
  }
  async function open(r, data) {
    if (activeEditor() && editing.name === data.name && editing.id === r.id) return jumpTo(data)
    if (!leave()) return
    const key = ++seq
    const [{ name, text, hash }, notes] = await Promise.all([
      api('read', { id: r.id, name: data.name }),
      list(r),
    ])
    if (key !== seq || r.id !== state.current) return
    destroy()
    editing = { id: r.id, name, text, hash }
    const locked = active(r.status)
    const readonly = !!(locked || r.appliedHash || r.mode === 'plan' || r.sample)
    modal(
      name,
      `<div id="code-editor"></div>
    ${locked ? '' : `<div class="note-post"><b id="note-position"></b><input id="note-text" maxlength="1200" aria-label="${t('Review note', '审阅批注')}" placeholder="${t('Leave a private note on this line', '在当前行留下本机批注')}">${action('add-note', 'message-square-plus', t('Add note', '批注'))}</div>`}
    <div id="line-notes"></div>`,
      action('files', 'arrow-left', t('Files', '文件')) +
        (readonly ? '' : action('save-edit', 'save', t('Save to copy', '保存至副本'), '', 'accent')),
      true,
    )
    renderNotes(notes)
    const parent = el('code-editor')
    if (el('note-text'))
      el('note-text').onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) sheet.querySelector('[data-act="add-note"]').click()
      }
    try {
      const { openEditor } = await import('./editor.mjs')
      if (el('code-editor') !== parent || !sheet.open) return
      view = openEditor({
        parent,
        name,
        text,
        readOnly: readonly,
        nonce: document.querySelector('script[nonce]').nonce,
        save: () => sheet.querySelector('[data-act="save-edit"]')?.click(),
        onChange: moved,
      })
    } catch {
      if (el('code-editor') !== parent || !sheet.open) return
      parent.innerHTML = `<textarea id="editor" aria-label="${esc(name)}" rows="17" wrap="off" spellcheck="false" ${readonly ? 'readonly' : ''}></textarea>`
      const input = el('editor')
      input.value = text
      input.onclick =
        input.onkeyup =
        input.oninput =
          (e) => moved(input.value.slice(0, input.selectionStart).split('\n').length, e.type === 'input')
    }
    jumpTo(data)
  }
  async function change(r, data) {
    const op = data.act.split('-')[0]
    let body = { op, id: r.id, noteId: data.note, resolved: data.resolved !== 'true' }
    const pending = el('note-text')?.value
    if (op === 'add') {
      if (!pending?.trim()) return el('note-text')?.focus()
      if (!activeEditor() || editing.id !== r.id) return
      if (value() !== editing.text.replace(/\r\n?/g, '\n'))
        return toast(t('Save the file before attaching a note.', '请先保存文件，再批注当前版本。'), true)
      body = { ...body, hash: editing.hash, name: editing.name, line: position, text: pending }
    }
    if (op === 'remove' && !window.confirm(t('Delete this review note?', '删除这条批注？'))) return
    const root = el('line-notes')
    const notes = await api('change-note', body)
    if (!sheet.open || !root || el('line-notes') !== root) return
    if (op === 'add' && el('note-text')?.value === pending) el('note-text').value = ''
    renderNotes(notes)
    if (op === 'add') toast(t('Note saved locally', '批注已保存到本机'))
  }
  async function include(r, button) {
    const n = (await api('line-notes', { id: r.id })).find((x) => x.id === button.dataset.note)
    if (!button.isConnected) return
    if (!n || n.stale || n.resolved)
      throw new Error(t('This note is out of date. Reopen the review.', '批注状态已变化，请重新查看。'))
    const field = button.form.elements.note
    const next = [field.value.trim(), n.name + ':' + n.line + ' — ' + n.text].filter(Boolean).join('\n')
    if (next.length > 8000) throw new Error(t('Shorten the instruction first.', '请先精简补充要求。'))
    field.value = next
    field.focus()
    field.setSelectionRange(next.length, next.length)
    button.disabled = true
    button.textContent = t('Inserted', '已加入')
  }
  async function save(r) {
    if (!activeEditor() || editing.id !== r.id) return
    const text = value()
    await api('edit', { ...editing, text })
    if (!activeEditor() || editing.id !== r.id) return
    const fresh = await api('read', { id: r.id, name: editing.name })
    if (!activeEditor() || editing.id !== r.id) return
    editing = { id: r.id, ...fresh }
    changed = value() !== fresh.text.replace(/\r\n?/g, '\n')
    renderNotes(await api('line-notes', { id: r.id }))
    toast(t('Saved to this copy. Run checks again.', '已保存到当前副本，请重新验收。'))
  }
  return { browse, open, all, list, change, save, leave, include }
}
