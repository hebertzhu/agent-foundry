import { t, esc, tidy, requireThat, displayName, locationLabel, original, refLabel, cut } from './common.mjs'
import {
  $,
  btn,
  cancel,
  submit,
  label,
  area,
  field,
  select,
  formValues,
  dialog,
  confirmAction,
  close,
} from './ui.mjs'
import { exactMatches, newTopic, selectPassage, stamp } from './findings.mjs'

function combine(left, right) {
  const unique = (entries) => [...new Map(entries.map((e) => [stamp(e), e])).values()]
  const kept = unique([...left.kept, ...right.kept])
  const keys = new Set(kept.map(stamp))
  const hidden = unique([...left.hidden, ...right.hidden]).filter((e) => !keys.has(stamp(e)))
  const answer = [left.answer, right.answer].filter(Boolean).join('\n')
  const query = left.query + ' ' + right.query
  requireThat(
    kept.length <= 120 && hidden.length <= 120 && query.length <= 900 && answer.length <= 4000,
    t('Shorten these questions or excerpts before merging.', '合并后超出上限，请精简问题或摘录。'),
  )
  return { ...left, kept, hidden, answer, query }
}

export function boardEvents(s, { change, draw }) {
  let editor, context, matches, search
  const question = (id) => s.report.board.items.find((v) => v.id === id)
  const focus = (target = '') => {
    const root = $('board')
    if (!root) return
    const cell =
      target &&
      Array.from(root.querySelectorAll('.source-cell')).find(
        (el) => el.dataset.topic === target.topic && el.dataset.doc === target.src,
      )
    const node = cell || root
    node.focus({ preventScroll: true })
    if (node.getBoundingClientRect().top < 0 || node.getBoundingClientRect().top > window.innerHeight - 90)
      node.scrollIntoView({ block: 'nearest' })
  }
  const write = (operation, target) => {
    close()
    change((d) => {
      d.board ||= { auto: false, limited: false, items: [] }
      operation(d.board)
      d.drafts.forEach((row) => (row.stale = true))
      if (d.previous) d.previous.reviewed = false
    })
    focus(target)
  }
  function edition(topic) {
    editor = topic || ''
    const q = topic ? question(topic) : null
    const others = (s.report.board?.items || []).filter((v) => v !== q)
    const tools =
      q && others.length
        ? '<details class="combine-topics"><summary>' +
          t('Merge with another question', '合并另一问题') +
          '</summary>' +
          label(
            t(
              'Keep both sets of quotes and answers under this title. Selections override exclusions.',
              '沿用当前标题并保留两边的引文和判断。同一条原文优先保留选用状态。',
            ),
            select('merge', Object.fromEntries(others.map((v) => [v.id, v.title]))),
          ) +
          btn('merge-questions', 'Plus', t('Merge', '合并'), { c: 'outline' }) +
          '</details>'
        : ''
    dialog(
      q ? t('Edit question', '修改问题') : t('Add a question', '添加问题'),
      label(
        t('Question or topic', '问题或话题'),
        field(
          'topic-title',
          q?.title || '',
          'autofocus required maxlength="240" placeholder="' +
            t('What problems came up?', '例如，样本量有多大？') +
            '"',
        ),
      ) +
        label(
          t('Terms to search for', '查找词'),
          area('terms', q?.query === q?.title ? '' : q?.query || '', 'maxlength="900" rows="2"'),
          t(
            'Leave blank to search for the question itself. Changing the terms keeps your existing selections.',
            '留空时按问题查找。改词后保留已选用的原文，请重新核对。',
          ),
        ) +
        tools,
      (q ? btn('delete-question', 'Trash2', t('Delete', '删除'), { c: 'quiet' }) : '') +
        cancel() +
        submit(t('Apply', '确定')),
      { form: 'edit-question' },
    )
  }
  function use(pair, action) {
    const { q, entry } = pair
    requireThat(q && question(q.id) === q, t('Question changed. Try again.', '问题已更改，请重新操作。'))
    const value = selectPassage(q, entry, action)
    write(() => Object.assign(q, value), { src: entry.ref.source, topic: q.id })
  }
  function inspect(pair, trim) {
    context = pair
    const { entry } = pair
    const line = original(s.report.sources, entry.ref)
    const start = entry.at,
      end = start + entry.text.length
    requireThat(line.slice(start, end) === entry.text, t('Passage no longer available.', '这条原文已变更。'))
    const src = s.report.sources.find((x) => x.id === entry.ref.source)
    const pos = src.units.findIndex((u) => u.line === entry.ref.line)
    const near = (unit) => (unit ? '<p class="near-quote">' + esc(cut(unit.text, 190)) + '</p>' : '')
    const selection = trim
      ? label(
          t(
            'Select up to 1,200 characters in the original passage.',
            '在原文中选取一段连续文字，最多 1,200 字。',
          ),
          area('original-span', line, 'readonly rows="10" autofocus'),
        )
      : near(src.units[pos - 1]) +
        '<p class="pre quote-line">' +
        esc(line.slice(0, start)) +
        '<mark>' +
        esc(entry.text) +
        '</mark>' +
        esc(line.slice(end)) +
        '</p>' +
        near(src.units[pos + 1])
    dialog(
      refLabel(s.report.sources, entry.ref),
      selection,
      trim
        ? cancel() + submit(t('Use selection', '选用所选文字'))
        : btn('trim-current', 'ScanLine', t('Choose exact words', '截取原句'), { c: 'outline' }) +
            btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
      { form: trim ? 'use-selection' : 'close', c: 'medium' },
    )
    if (trim) {
      const box = $('dialog').querySelector('[name=original-span]')
      box.setSelectionRange(start, end)
      box.scrollTop = (box.scrollHeight * start) / line.length
    } else $('dialog').querySelector('mark')?.scrollIntoView({ block: 'nearest' })
  }

  function find(word) {
    matches = exactMatches(search.doc, word)
    $('find-matches').innerHTML =
      matches
        .map(
          (entry, i) =>
            `<div class="source-quote"><div class="hit-copy"><small>${esc(locationLabel(search.doc, entry.ref.line))}</small><p>${esc(entry.text)}</p></div>
      <div class="hit-actions">${btn('choose-match', 'Plus', t('Select', '选用'), { data: { i }, c: 'soft' })}${btn('trim-match', 'ScanLine', t('Select exact words', '截取原句'), { data: { i }, hidden: true, c: 'quiet' })}</div></div>`,
        )
        .join('') ||
      '<p class="empty">' +
        t('No exact match. Try a shorter phrase.', '没有找到原话，可缩短查找词。') +
        '</p>'
  }
  const actions = {
    'board-lens': ({ key }) => {
      s.bySource = key === 'source'
      draw(true)
      $('board').querySelector('.lens [aria-pressed=true]')?.focus({ preventScroll: true })
    },
    'switch-question': ({ key }) => {
      s[s.bySource ? 'focusSource' : 'focusTopic'] = key
      s.boardExpanded = ''
      draw(true)
      $('board').querySelector('.board-tabs [aria-pressed=true]')?.focus({ preventScroll: true })
    },
    'new-question': () => edition(),
    'edit-question': ({ topic }) => edition(topic),
    'merge-questions': () => {
      const a = question(editor),
        b = question($('dialog').querySelector('[name=merge]').value)
      const merged = combine(a, b)
      write((board) => {
        board.items = board.items.filter((r) => r !== b).map((r) => (r === a ? merged : r))
      })
    },
    'delete-question': () => {
      const q = question(editor)
      confirmAction(
        t('Remove this question?', '删除这个问题？'),
        t(
          'Its quotes and assessment will be removed. Undo restores them.',
          '同时移除对应原文选择和判断，可以撤销。',
        ),
        () => write((board) => (board.items = board.items.filter((other) => other !== q))),
        t('Remove', '删除'),
        true,
      )
    },
    'topic-answer': ({ topic }) => {
      editor = topic
      const q = question(topic)
      dialog(
        q.title,
        label(
          t('Your assessment goes into the final copy.', '写下判断，将出现在交付版。'),
          area('judgment', q.answer, 'maxlength="4000" autofocus rows="5"'),
        ) +
          q.kept
            .map(
              (x) =>
                '<blockquote class="answer-quote">' +
                esc(x.text) +
                '<small>' +
                esc(refLabel(s.report.sources, x.ref)) +
                '</small></blockquote>',
            )
            .join(''),
        cancel() + submit(t('Save', '保存')),
        { form: 'topic-answer' },
      )
    },
    'more-quotes': (data) => {
      s.boardExpanded = data.key
      draw(true)
      focus(data)
    },
    'use-quote': ({ key }) => use(s.passagePool[key], 'keep'),
    'hide-quote': ({ key }) => use(s.passagePool[key], 'hide'),
    'restore-quote': ({ key }) => use(s.passagePool[key], 'restore'),
    'where-quote': ({ key }) => inspect(s.passagePool[key], false),
    'trim-quote': ({ key }) => inspect(s.passagePool[key], true),
    'trim-current': () => inspect(context, true),
    'locate-quote': ({ src, topic }) => {
      search = { doc: s.report.sources.find((x) => x.id === src), q: question(topic) }
      dialog(
        displayName(search.doc),
        label(
          t('Exact word or phrase', '查找完整字词'),
          field('locate-word', '', 'autofocus type="search" maxlength="250"'),
          t('Up to 30 matching lines from the entire file.', '从整份材料最多列出 30 处匹配。'),
        ) + '<div id="find-matches"></div>',
        '',
        { form: 'locate-quote', c: 'medium' },
      )
      find('')
    },
    'choose-match': ({ i }) => use({ q: search.q, entry: matches[i] }, 'keep'),
    'trim-match': ({ i }) => inspect({ q: search.q, entry: matches[i] }, true),
  }
  const forms = {
    'edit-question': (form) => {
      const data = formValues(form)
      const title = tidy(data['topic-title']),
        query = tidy(data.terms) || title
      requireThat(title, t('Enter a question.', '请输入问题。'))
      const q = editor ? question(editor) : newTopic(title, query)
      requireThat(
        editor || !(s.report.board?.items.length >= 12),
        t('Up to 12 questions.', '最多 12 个问题。'),
      )
      s.bySource = false
      s.focusTopic = q.id
      s.boardExpanded = ''
      write((board) => {
        if (editor) Object.assign(q, { title, query })
        else board.items.push(q)
      })
    },
    'topic-answer': (form) => {
      const answer = tidy(formValues(form).judgment)
      write(() => (question(editor).answer = answer))
    },
    'locate-quote': (form) => find(formValues(form)['locate-word']),
    'use-selection': (form) => {
      const box = form.querySelector('[name=original-span]')
      const { q, entry } = context
      const at = box.selectionStart,
        text = box.value.slice(at, box.selectionEnd)
      requireThat(
        tidy(text) &&
          text.length <= 1200 &&
          original(s.report.sources, entry.ref).slice(at, at + text.length) === text,
        t(
          'Select a passage from the source, up to 1,200 characters.',
          '请在原文中选取一段连续文字，最多 1,200 字。',
        ),
      )
      const next = selectPassage(
        { ...q, kept: q.kept.filter((x) => stamp(x) !== stamp(entry)) },
        { ref: entry.ref, at, text },
        'keep',
      )
      write(() => Object.assign(q, next), { src: entry.ref.source, topic: q.id })
    },
  }
  const reset = () => {
    editor = context = matches = search = null
    s.boardRanking = null
    s.passagePool = []
    s.focusTopic = s.focusSource = s.boardExpanded = ''
    s.bySource = false
  }
  return { actions, forms, find, reset }
}
