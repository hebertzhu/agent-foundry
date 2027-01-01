import { blendEvidence } from './evidence.mjs'

// The host supplies a pinned tokenizer and an ONNX session. This module has
// no networking or storage. The session must be dedicated to source ranking.
export async function rankLocal({ runtime, session, tokenizer }, question, entries, signal) {
  if (entries.length < 2 || entries.length > 6) return entries
  const logits = []
  for (const entry of entries) {
    signal?.throwIfAborted()
    const data = tokenizer.encode(question.slice(0, 260), {
      text_pair: entry.text,
      return_token_type_ids: true,
    })
    const feeds = {},
      width = Math.min(data.ids.length, 256)
    for (const key of session.inputNames) {
      const values = key === 'input_ids' ? data.ids : data[key]
      const seq = values.length <= width ? values : [...values.slice(0, width - 1), values.at(-1)]
      feeds[key] = new runtime.Tensor('int64', BigInt64Array.from(seq, BigInt), [1, width])
    }
    const result = await session.run(feeds)
    signal?.throwIfAborted()
    const score = Number(result.logits.data[0])
    if (!Number.isFinite(score)) throw new Error('Invalid ranking score')
    logits.push(score)
  }
  return blendEvidence(entries, logits)
}
