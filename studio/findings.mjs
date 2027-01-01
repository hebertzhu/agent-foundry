import { t, tidy, cut, id, requireThat, integer, refLabel } from './common.mjs'
import { crossSourceGoal } from './intent.mjs'
import { tokens, passages } from './evidence.mjs'

// A copy of the same extracted text must not be counted as a second source.
// Keep the original document IDs and line numbers for all citations.
const docKey = new WeakMap()
function key(source) {
  const units = source.units
  if (!docKey.has(units))
    docKey.set(units, units.map((row) => row.text.replace(/\s+/g, ' ').trim()).join(' '))
  return docKey.get(units)
}
export function documents(sources) {
  const byText = new Map()
  for (const src of sources) if (src.kind === 'text' && !byText.has(key(src))) byText.set(key(src), src)
  return [...byText.values()]
}
const recurring =
  /反复|频繁|经常|共同|重复|相同|共性|重叠|高频|共通|共同点|\b(?:recurring|repeated|frequent|shared|common|overlap)\b/i
const skip = new Set(
  '因为 所以 能否 需要 觉得 刚才 非常 那些 没有 可能 如果 看到 现在 重要 来说 样的 一些 时候 希望 认为 知道 其他 就是 只有 可以 进行 这里 采访 访谈 用户 问题 但是 通过 有人 有一 相关 不能 不能 特别 应该 看看 已经 文件 还有 喜欢 认为 than just one like know but get thing want would could interview about said say really very need think their user document text will'.split(
    ' ',
  ),
)
const splitWords =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'word' }) : null
function topics(docs) {
  // Restrict automatic suggestions; full manual retrieval is available separately.
  const index = new Map()
  for (const [doc, src] of docs.entries()) {
    let budget = 30000
    for (const unit of src.units) {
      if (budget <= 0) break
      const s = unit.text.slice(0, Math.min(budget, 2500))
      budget -= s.length
      const plain = s.toLowerCase()
      const segments = splitWords ? [...splitWords.segment(plain)] : []
      const words = new Set(segments.filter((x) => x.isWordLike).map((x) => x.segment))
      for (let i = 1; i < segments.length; i++) {
        const a = segments[i - 1].segment,
          b = segments[i].segment
        if (a.length === 1 && b.length === 1 && /^\p{Script=Han}{2}$/u.test(a + b)) words.add(a + b)
      }
      const terms = new Set(tokens(s))
      for (const term of terms) {
        if (!/^\p{L}{2,25}$/u.test(term) || skip.has(term)) continue
        let item = index.get(term)
        if (!item) {
          if (index.size >= 30000) continue
          item = { term, docs: new Set(), places: [], word: 0 }
          index.set(term, item)
        }
        item.docs.add(doc)
        if (item.places.length < 40) item.places.push(doc + '-' + unit.line)
        if (words.has(term)) item.word++
      }
    }
  }
  const groups = new Map()
  for (const item of index.values()) {
    if (item.docs.size < 2) continue
    const k = item.places.join('_')
    const group = groups.get(k) || { list: [], count: item.docs.size, n: item.places.length }
    group.list.push(item)
    groups.set(k, group)
  }
  const sorted = [...groups.values()]
    .map(({ list, count, n }) => {
      const picked = []
      list.sort((a, b) => b.word - a.word || b.term.length - a.term.length)
      for (const v of list) {
        if (picked.some((w) => w.includes(v.term) || v.term.includes(w))) continue
        if (picked.length && v.word === 0 && list[0].word > 0 && /\p{Script=Han}/u.test(v.term)) continue
        picked.push(v.term)
        if (picked.length === 3) break
      }
      return {
        label: picked.join(' · '),
        score: count * 4 + Math.min(3, n - count) + picked.length + Number(list[0].word > 0),
      }
    })
    .sort((a, b) => b.score - a.score)
  return sorted.slice(0, 6).map((x) => x.label)
}

function questions(docs, goal) {
  const text = tidy(goal)
  if (docs.length > 1 && (!text || recurring.test(text))) {
    return { terms: topics(docs), auto: true }
  }
  if (docs.length === 1 && /[?？]$/.test(text) && !text.slice(0, -1).match(/[?？]/))
    return { terms: [text], auto: false }
  const quoted = [...text.matchAll(/[“「"]([^“”「」"]{2,160})[”」"]/g)].map((m) => m[1])
  if (quoted.length > 1) return { terms: quoted, auto: false }
  // Keep formatting instructions ("include line numbers") out of an
  // explicit interview topic, especially when reusing it with fewer sources.
  if (docs.length > 1) {
    const intro = text
      .split(/[。！？!?，,\n]|\.\s/)[0]
      .trim()
      .replace(/\.$/, '')
    const subject =
      /^(?:请)?(?:对照|比较|汇总|整理|分析)[^。]{0,28}(?:访谈|采访|反馈|评论)(?:中|里)?(?:关于|有关)(.{2,48}?)的(?:想法|看法|观点|意见|需求|要求|反馈)$/.exec(
        intro,
      )?.[1] ||
      /^(?:please )?(?:compare|summarize|review|contrast) (?:\w+ ){0,4}(?:interviews|reviews|comments|feedback) (?:about|regarding|on) (.{2,70})$/i.exec(
        intro,
      )?.[1]
    if (
      subject &&
      !/[和与或、]|(?:^|\s)(?:and|or|including|using|with|in|for)\b/i.test(subject) &&
      !/[？?]/.test(text)
    )
      return { terms: [intro], topic: subject.trim(), auto: false }
  }
  const parts = text.split(/\n+|(?<=[?？])\s*(?=\S)/).filter((v) => /[?？]$/.test(v))
  if (parts.length > 1) return { terms: parts, auto: false }
  const dims = text.match(
    /样本(?:数量|量|数|规模)|受访者|参与者|研究方法|研究对象|方法|结论|发现|限制(?:条件)?|局限性?|适用范围|风险|主张|优点|缺点|成本|交付时间|价格|交期|售后|\b(?:sample size|participants|methodology|methods?|key findings|findings|results|conclusions?|limitations?|constraints?|risks?|benefits?|costs?|pricing|deadlines?)\b/gi,
  )
  if (dims?.length > 1 && !/^(?:how|which|what|where|why|is|do|does|are|did|when|can)\b/i.test(text))
    return { terms: dims, auto: false }
  return { terms: text ? [text] : [], auto: false }
}
export const newTopic = (title, query = title) => ({
  id: id(),
  title: cut(tidy(title), 240),
  query: tidy(query).slice(0, 900),
  kept: [],
  hidden: [],
  answer: '',
})
export function suggestBoard(sources, goal) {
  const docs = documents(sources)
  if (
    !docs.length ||
    !(
      docs.length > 1 ||
      crossSourceGoal(goal) ||
      recurring.test(goal) ||
      /[?？]|\b(?:cite|sources?|where|how|who|find)\b|查找|出处|证据|找出|哪一|怎么|何时|根据/i.test(goal)
    )
  )
    return null
  const { terms, auto, topic } = questions(docs, goal)
  const list = [...new Set(terms.map(tidy).filter(Boolean))]
  return {
    auto,
    limited: list.length > 12 || list.some((s) => s.length > 900),
    items: list.slice(0, 12).map((v) => newTopic(v, topic || v)),
  }
}

export const stamp = (q) => q.ref.source + '@' + q.ref.line + '@' + q.at + '@' + q.text.length
export const selections = (report) => (report.board?.items || []).flatMap((q) => q.kept)
export function readBoard(raw, sources) {
  const ok = (cond) =>
    requireThat(
      cond,
      t(
        'A question or a quote no longer matches its source. Reopen the original work file.',
        '问题或引文与原文不符，请重新打开原工作文件。',
      ),
    )
  const docs = documents(sources)
  ok(docs.length && Array.isArray(raw.items) && raw.items.length <= 12)
  const units = new Map(docs.map((d) => [d.id, new Map(d.units.map((u) => [u.line, u.text]))]))
  const ids = new Set()
  const text = (v, n, empty = false) => {
    ok(typeof v === 'string' && v.length <= n && (empty || tidy(v)))
    return v
  }
  const items = raw.items.map((item) => {
    ok(typeof item?.id === 'string' && /^[a-z0-9_-]{1,70}$/i.test(item.id) && !ids.has(item.id))
    ids.add(item.id)
    const unique = new Set()
    const entries = (values) => {
      ok(Array.isArray(values) && values.length <= 120)
      return values.map((e) => {
        const { source, line } = e?.ref || {},
          original = units.get(source)?.get(line)
        const quote = text(e?.text, 1200)
        ok(
          original &&
            integer(e.at, 0, original.length) &&
            original.slice(e.at, e.at + quote.length) === quote,
        )
        const k = stamp(e)
        ok(!unique.has(k))
        unique.add(k)
        return { ref: { source, line }, at: e.at, text: quote }
      })
    }
    return {
      id: item.id,
      title: text(item.title, 240),
      query: text(item.query, 900),
      answer: text(item.answer || '', 4000, true),
      kept: entries(item.kept),
      hidden: entries(item.hidden),
    }
  })
  return { auto: !!raw.auto, limited: !!raw.limited, items }
}
export function selectPassage(item, entry, action) {
  const { ref, at, text } = entry
  const atKey = stamp(entry)
  const kept = item.kept.filter((q) => stamp(q) !== atKey),
    hidden = item.hidden.filter((q) => stamp(q) !== atKey)
  if (action === 'keep') kept.push({ ref, at, text })
  if (action === 'hide') hidden.push({ ref, at, text })
  requireThat(
    kept.length <= 120 && hidden.length <= 120,
    t('Up to 120 kept and 120 excluded excerpts per question.', '每个问题最多各选用和排除 120 条原文。'),
  )
  return { kept, hidden }
}
export function exactMatches(doc, query = '', limit = 30) {
  const found = [],
    needle = tidy(query)
  const escaped = needle.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
  const re = needle ? new RegExp(escaped, 'iu') : null
  for (const { text, line } of doc.units) {
    const pos = re ? text.search(re) : 0
    if (pos < 0) continue
    const start = Math.max(0, pos - 120)
    const at = start + Number(/[\uDC00-\uDFFF]/.test(text[start]))
    const quote = text.slice(at, at + 540).replace(/[\uD800-\uDBFF]$/, '')
    found.push({ ref: { source: doc.id, line }, at, text: quote })
    if (found.length === limit) break
  }
  return found
}

export function candidatesFor(doc, q, ranked = null) {
  const visible = q.kept.filter((e) => e.ref.source === doc.id)
  const ignored = new Set([...q.kept, ...q.hidden].map(stamp))
  const hits = (ranked || passages(doc, q.query)).filter((e) => !ignored.has(stamp(e)))
  return { visible, hits }
}

// Interleave multiple sources and questions, giving chosen passages priority.
// A hidden excerpt is never added by another question as a silent fallback.
export function boardIndex(report, max) {
  const sources = documents(report.sources)
  const questions = report.board?.items || []
  const omit = new Set(questions.flatMap((q) => q.hidden).map((e) => e.ref.source + '@' + e.ref.line))
  const rows = [],
    seen = new Set()
  const add = (e) => {
    const k = e.ref.source + '@' + e.ref.line + '@' + e.at
    if (rows.length >= max || seen.has(k)) return
    seen.add(k)
    rows.push({ ref: e.ref, where: refLabel(sources, e.ref), text: e.text })
  }
  for (const q of questions) for (const e of q.kept) add(e)
  if (rows.length) return rows
  const cells = []
  for (const q of questions)
    for (const src of sources)
      cells.push(passages(src, q.query).filter((e) => !omit.has(e.ref.source + '@' + e.ref.line)))
  for (let j = 0; j < 6 && rows.length < max; j++) for (const cell of cells) if (cell[j]) add(cell[j])
  return rows
}
