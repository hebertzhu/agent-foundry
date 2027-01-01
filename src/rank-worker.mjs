import { parentPort, workerData } from 'node:worker_threads'
import runtime from 'onnxruntime-web'
import { Tokenizer } from '@huggingface/tokenizers'
import { rankLocal } from '../studio/local-rank.mjs'
import { readLocalModel } from './local-model.mjs'

runtime.env.wasm.numThreads = 1
runtime.env.wasm.proxy = false
async function load() {
  const [vocab, config, model] = await readLocalModel(workerData)
  const tokenizer = new Tokenizer(JSON.parse(vocab), JSON.parse(config))
  const session = await runtime.InferenceSession.create(new Uint8Array(model), {
    executionProviders: ['wasm'],
  })
  return { runtime, tokenizer, session }
}
const backend = await load()
parentPort.on('message', async (rows) => {
  try {
    const answer = []
    for (const { question, entries } of rows) {
      const sorted = await rankLocal(backend, question, entries)
      answer.push(sorted.map((item) => item.slot))
    }
    parentPort.postMessage(answer)
  } catch {
    parentPort.postMessage(null)
  }
})
