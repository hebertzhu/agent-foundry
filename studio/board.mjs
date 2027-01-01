import { t, esc, fmt, cut, displayName, locationLabel } from './common.mjs'
import { btn, mini, icon } from './ui.mjs'
import { rankOption } from './rank-panel.mjs'
import { prepareEvidence } from './evidence.mjs'
import { candidatesFor, documents, selections } from './findings.mjs'

const tab = (title, act, key, on) =>
  btn(act, '', title, { c: 'board-tab', data: { key }, extra: 'aria-pressed="' + on + '"' })
const heading = (bySource, doc, q) => (bySource ? q.title : displayName(doc))
const entryKey = (s, q, entry) => {
  const key = String(s.passagePool.length)
  s.passagePool.push({ q, entry })
  return key
}
function quote(s, doc, q, entry, state) {
  const key = entryKey(s, q, entry)
  const keep = state === 'kept'
  const hidden = state === 'hidden'
  const source = btn('where-quote', 'Quote', locationLabel(doc, entry.ref.line), {
    data: { key },
    c: 'source-ref',
  })
  return `<div class="source-quote ${state}"><div class="hit-copy">
    <p>${esc(entry.text)}</p>${source}
    </div><div class="hit-actions">
    ${keep || hidden ? btn('restore-quote', keep ? 'Check' : 'RotateCcw', keep ? t('Selected', '已选用') : t('Restore', '恢复'), { data: { key }, c: keep ? 'kept-badge' : 'quiet', tip: keep ? t('Remove from delivery', '取消选用') : '' }) : btn('use-quote', 'Plus', t('Select', '选用'), { data: { key }, c: 'soft' })}
    ${hidden ? '' : mini('trim-quote', 'ScanLine', t('Select exact words', '截取原句'), { key })}
    ${keep || hidden ? '' : mini('hide-quote', 'X', t('Exclude this passage', '排除这条原文'), { key })}
    </div></div>`
}
function cell(s, bySource, doc, q) {
  const rank = s.boardRanking?.get(q.id)?.get(doc.id)
  const sorted = rank?.query === q.query ? rank.order : null
  const { visible, hits } = candidatesFor(doc, q, sorted)
  const hidden = q.hidden.filter((x) => x.ref.source === doc.id)
  const scope = prepareEvidence(doc)
  const more = q.id + '@' + doc.id
  const expanded = s.boardExpanded === more
  const n = expanded ? 6 : visible.length ? 0 : 1
  const data = { src: doc.id, topic: q.id }
  return `<section class="source-cell" data-doc="${esc(doc.id)}" data-topic="${esc(q.id)}" tabindex="-1">
  <div class="row between wrap source-name"><h3>${icon(bySource ? 'CircleHelp' : 'FileText', 16)}${esc(heading(bySource, doc, q))}</h3>
  ${btn('locate-quote', 'Search', t('Find in text', '查找原句'), { data, c: 'textual' })}</div>
  ${scope.partial ? '<p class="partial-text">' + esc(t('Indexed the first ', '仅索引开头 ') + fmt(scope.chars) + t(' characters. Search the entire source manually.', ' 个字符，可手动查找全文。')) + '</p>' : ''}
  ${visible.map((x) => quote(s, doc, q, x, 'kept')).join('')}
  ${hits
    .slice(0, n)
    .map((x) => quote(s, doc, q, x, 'candidate'))
    .join('')}
  ${visible.length + hits.length ? '' : '<p class="no-hit">' + (hidden.length ? t('No remaining matches.', '没有剩余候选。') : t('No matching passage found. Try a different term.', '未找到相关原文，可换个词查找。')) + '</p>'}
  <div class="row wrap cell-options">
  ${hits.length > (visible.length ? 0 : 1) ? btn('more-quotes', expanded ? 'ChevronUp' : 'ChevronDown', expanded ? t('Show less', '收起') : t('More passages · ', '更多候选 · ') + fmt(hits.length - n), { c: 'textual', data: { key: expanded ? '' : more, ...data }, extra: 'aria-expanded="' + expanded + '"' }) : ''}
  ${hidden.length ? '<details><summary>' + t('Excluded', '已排除') + ' · ' + fmt(hidden.length) + '</summary>' + hidden.map((x) => quote(s, doc, q, x, 'hidden')).join('') + '</details>' : ''}
  ${sorted ? '<small>' + t('English MiniLM + terms', '英语 MiniLM 与按词融合') + '</small>' : ''}
  </div>
  </section>`
}

export function boardView(s) {
  const d = s.report
  const board = d.board
  if (!board)
    return d.kind === 'brief' && d.sources.some((x) => x.units)
      ? btn('new-question', 'Columns2', t('Compare sources by question', '按问题对照材料'), { c: 'outline' })
      : ''
  const docs = documents(d.sources),
    topics = board.items
  const duplicates = d.sources.filter((x) => x.units).length - docs.length
  const kept = selections(d)
  const bySource = !!s.bySource
  const q = topics.find((x) => x.id === s.focusTopic) || topics[0]
  const doc = docs.find((x) => x.id === s.focusSource) || docs[0]
  s.focusTopic = q?.id
  s.focusSource = doc?.id
  s.passagePool = []
  const cells = q
    ? bySource
      ? topics.map((item) => ({ doc, topic: item }))
      : docs.map((item) => ({ doc: item, topic: q }))
    : []
  const parts = cells.map(({ doc, topic }) => cell(s, bySource, doc, topic))
  const hasMatches = new Set(
    s.passagePool
      .filter(({ q, entry }) => !q.hidden.includes(entry))
      .map((x) => (bySource ? x.q.id : x.entry.ref.source)),
  )
  const current = bySource ? displayName(doc) : q?.title
  const choices = bySource ? docs : topics
  const tabs =
    choices.length > 1
      ? choices
          .map((o) =>
            tab(
              cut(bySource ? displayName(o) : o.title, 36),
              'switch-question',
              o.id,
              bySource ? doc === o : q === o,
            ),
          )
          .join('')
      : ''
  const title = !tabs || current?.length > 36 ? current : null
  const info =
    hasMatches.size === cells.length
      ? bySource
        ? t('Matches for all questions', '每个问题都有匹配原文')
        : cells.length === 1
          ? t('Matching passages found', '找到相关原文')
          : t('Matches in all ', '全部 ') + fmt(cells.length) + t(' sources', ' 份材料中找到相关原文')
      : fmt(cells.length - hasMatches.size) +
        (bySource
          ? t(' questions without matches', ' 个问题未找到原文')
          : t(' sources without matches', ' 份材料未找到相关原文'))
  return `<section class="board" id="board" tabindex="-1">
    <header class="row wrap between"><h2>${t('Review passages', '核对原文')}</h2>
    <div class="row wrap">
      <div class="lens" role="group" aria-label="${t('Group matches', '查看方式')}">${tab(t('By question', '按问题'), 'board-lens', 'question', !bySource)}${tab(t('By source', '按材料'), 'board-lens', 'source', bySource)}</div>
      ${btn('new-question', 'Plus', t('Question', '添加问题'), { disabled: topics.length >= 12, c: 'outline' })}
    </div></header>
    ${board.auto ? '<p class="board-help">' + t('Topics come from repeated words. The views may differ.', '按不同材料中反复出现的词归类，意见可能相反。') + '</p>' : ''}
    ${duplicates ? '<p class="board-help">' + fmt(duplicates) + t(' duplicate documents counted once.', ' 份重复正文已合并计算。') + '</p>' : ''}
    ${board.limited ? '<p class="partial-text">' + t('Showing up to 12 questions, 900 characters each. Check the request.', '最多拆分 12 个问题，每个最多 900 字，请对照原需求。') + '</p>' : ''}
    ${
      !q
        ? '<div class="no-hit">' +
          t(
            'No recurring terms found. Add a question or search for an exact term.',
            '未找到重复用词。可添加问题，或输入关键词查找。',
          ) +
          '</div>'
        : `<div class="row between wrap topic-title">
      ${tabs ? '<div class="board-tabs">' + tabs + '</div>' : ''}
      ${title ? '<h3>' + esc(title) + '</h3>' : ''}
    <span class="row wrap">
    ${bySource ? '' : mini('edit-question', 'Pencil', t('Edit question', '修改问题'), { topic: q.id })}
    ${rankOption(s)}
    ${bySource ? '' : btn('topic-answer', 'NotebookPen', t('Add assessment', '写下判断'), { c: 'textual', data: { topic: q.id } })}
    </span></div>
    ${!bySource && q.query !== q.title ? '<p class="board-help">' + t('Terms · ', '查找词 · ') + esc(q.query) + '</p>' : ''}
    <div class="board-count row between wrap"><span role="status">${info}${kept.length ? ' · ' + fmt(kept.length) + t(' selected overall', ' 条已选用') : ''}</span>
    <span>${t('Term search · up to 6 per source and question', '按词查找 · 每个问题每份材料最多 6 条')}</span></div>
    ${!bySource && q.answer ? '<p class="board-answer">' + esc(q.answer) + '</p>' : ''}
    <div class="board-cells">${parts.join('')}</div>
    ${board.auto ? '<details class="board-help"><summary>' + t('How topics were found', '话题怎么来的') + '</summary>' + t('Scans up to 2,500 characters per text block and 30,000 per source. Keeps up to 30,000 distinct terms and six groups. Use full-text search for the rest.', '每个文本块取开头最多 2,500 字，每份材料最多 3 万字。合计保留最多 3 万个不同词，展示最多 6 组。其余可手动查找。') + '</details>' : ''}
    <p class="board-help">${t('Only selected quotes and your assessment go into the final copy. Candidates are up to 540 characters. Open the location for context.', '交付版只收录已选原文与写下的判断。候选最多展示 540 字，点位置查看上下文。')}</p>`
    }
  </section>`
}
