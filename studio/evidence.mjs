import MiniSearch from 'minisearch'
import { stemmer } from 'stemmer'
import { tidy } from './common.mjs'

// Each file has its own index: a long file cannot crowd out a shorter source.
// The keys are immutable input arrays, never a persistent search history.
const cache = new WeakMap()
const ignored = new Set(
  (
    'a an the and or so but for in at on to of by from into is its it was be this that these those ' +
    'with any if as than do does did doing can may might will would could have has had both also ' +
    'are were been being what which how where when why whom whose who whether there here their they ' +
    'them he she we his her our you your my me give tell find get show list provide describe explain ' +
    'please about paper papers author authors work study studies proposed propose according based ' +
    'mention mentioned used use uses using present presented performed perform done employed ' +
    'different other than some many much most more main such following only exactly specifically ' +
    '请问 哪个 哪种 这些 这个 这里 需要 哪些 如何 什么 多少 是否 这样 那个 可以 他们 我们 一个 一下 ' +
    '就是 还是 以及 其中 关于 对于 上述 来自 进行 使用 研究 本文 文中 论文 文献 作者 提到 说明 提供 ' +
    '问题 资料 这份 这篇 分别 共同 主要 反复 观点 比较 原文 结果中'
  ).split(/\s+/),
)
const segmenter =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'word' }) : null
const latin = /^[a-z]+$/
const chinese = /\p{Script=Han}/u
const termKey = (s) => (latin.test(s) && s.length > 3 && s.length < 45 ? stemmer(s) : s)
export function tokens(text) {
  const list = []
  const append = (s) => {
    if (s.length < 2 || s.length > 64 || ignored.has(s)) return
    list.push(termKey(s))
  }
  for (const item of text
    .normalize('NFKC')
    .toLowerCase()
    .matchAll(/\p{Script=Han}+|(?:(?!\p{Script=Han})[\p{L}\p{N}])+/gu)) {
    const word = item[0]
    if (!chinese.test(word)) {
      append(word)
      continue
    }
    // Keep adjacent characters even when the built-in dictionary splits
    // domain-specific words (e.g. "行号") into single characters.
    for (let i = 1; i < word.length; i++) append(word.slice(i - 1, i + 1))
    if (segmenter && word.length > 2)
      for (const part of segmenter.segment(word)) if (part.segment.length > 2) append(part.segment)
  }
  return list
}
const vocabulary = [
  [
    '样本量',
    '样本数',
    '样本',
    '参与者',
    '受访者',
    '人数',
    'sample',
    'participants',
    'respondents',
    'subjects',
  ],
  ['限制', '局限', '不足', '局限性', 'limitations', 'limitation', 'constraints', 'drawbacks', 'weaknesses'],
  ['结论', '发现', '结果', 'conclusion', 'findings', 'results'],
  ['成本', '预算', '花费', '费用', '价格', 'price', 'cost', 'budget', 'expense'],
  ['时间表', '排期', '交期', '交付时间', '截止日期', 'deadline', 'timeline', 'schedule'],
  ['导出', 'export', 'exported'],
  ['行号', 'line numbers', 'row numbers'],
  ['数据集', 'dataset', 'datasets', 'corpus', 'corpora'],
  ['基线', '对照', 'baseline', 'baselines', 'compared'],
  ['评估', '评价', '指标', 'metric', 'metrics', 'evaluation'],
  ['训练', 'training', 'train'],
  ['精度', '准确率', 'accuracy'],
]
function queryWords(question) {
  const original = new Set(tokens(question))
  const extra = new Set()
  for (const words of vocabulary) {
    if (words.some((s) => original.has(termKey(s))))
      for (const word of words) for (const term of tokens(word)) if (!original.has(term)) extra.add(term)
  }
  return { original, extra }
}

export function prepareEvidence(source) {
  const units = source.units
  if (!units) return null
  if (cache.has(units)) return cache.get(units)
  const index = new MiniSearch({ fields: ['text'], tokenize: tokens, processTerm: (s) => s })
  const chunks = []
  let chars = 0,
    examined = 0,
    partial = false
  outer: for (const unit of units) {
    if (examined >= 15000 || chars >= 650000) {
      partial = true
      break
    }
    for (let start = 0; start < unit.text.length; start += 1500) {
      const text = safeSlice(unit.text, start, start + 1650)
      if (chunks.length >= 18000 || chars + text.length > 650000) {
        partial = true
        break outer
      }
      chunks.push({ text, line: unit.line, start: start + (low(unit.text.charCodeAt(start)) ? 1 : 0) })
      index.add({ id: chunks.length - 1, text })
      chars += Math.min(1500, text.length)
      if (start + 1650 >= unit.text.length) {
        chars += Math.max(0, text.length - 1500)
        break
      }
    }
    examined++
  }
  const result = { index, chunks, examined, partial, chars, total: units.length }
  cache.set(units, result)
  return result
}
const low = (n) => n >= 0xdc00 && n <= 0xdfff
function safeSlice(text, from, to) {
  return text.slice(from + Number(low(text.charCodeAt(from))), to - Number(low(text.charCodeAt(to))))
}
function excerpt(text, query) {
  if (text.length <= 540) return text
  const terms = text.toLowerCase().matchAll(/[\p{L}\p{N}]+/gu)
  let at = 0
  for (const m of terms) {
    if (chinese.test(m[0])) {
      const i = [...query]
        .map((v) => m[0].indexOf(v))
        .filter((v) => v >= 0)
        .sort((a, b) => a - b)[0]
      if (i != null) {
        at = m.index + i
        break
      }
    }
    if (query.has(termKey(m[0]))) {
      at = m.index
      break
    }
  }
  const from = Math.max(0, Math.min(at - 125, text.length - 540))
  return safeSlice(text, from, from + 540)
}
export function passages(source, question, limit = 6) {
  if (!tidy(question) || !source.units || limit < 1) return []
  const { original, extra } = queryWords(question.slice(0, 900))
  if (!original.size) return []
  const { index, chunks } = prepareEvidence(source)
  const terms = [...original, ...extra].slice(0, 52)
  const found = index.search(question, {
    tokenize: () => terms,
    boostTerm: (term) => (original.has(term) ? 1 : 0.28),
  })
  const lines = new Set(),
    output = []
  for (const hit of found) {
    const item = chunks[hit.id]
    if (lines.has(item.line)) continue
    lines.add(item.line)
    const quote = excerpt(item.text, original)
    output.push({
      ref: { source: source.id, line: item.line },
      text: quote,
      at: item.start + item.text.indexOf(quote),
      score: hit.score,
    })
    if (output.length === limit) break
  }
  return output
}

// Retain all six original candidates. An unavailable model changes neither
// their contents nor their order. There is no persistent score or document ID.
export function blendEvidence(entries, logits) {
  if (
    !entries.length ||
    entries.length > 6 ||
    logits?.length !== entries.length ||
    !logits.every(Number.isFinite)
  )
    return entries
  const normalized = (values) => {
    const min = Math.min(...values),
      max = Math.max(...values)
    return values.map((v) => (v - min) / (max - min || 1))
  }
  const text = normalized(entries.map((item) => item.score))
  const meaning = normalized(logits)
  return entries
    .map((item, i) => ({ item, rank: text[i] + meaning[i] }))
    .sort((a, b) => b.rank - a.rank)
    .map((x) => x.item)
}
