import { createModels, deepseekProvider, huggingfaceProvider } from './runtime.mjs'
import { ensure } from './process.mjs'
import { responseData } from './connections.mjs'

const provider = huggingfaceProvider()
export const hubURL = provider.baseUrl
const deepseek = deepseekProvider()
export const deepURL = deepseek.baseUrl
const registry = createModels()
registry.setProvider(provider)
registry.setProvider(deepseek)

export function deepModel(id) {
  const known = registry.getModel('deepseek', id)
  ensure(known, 'Unsupported DeepSeek model. Refresh the model list.')
  return { ...known, maxTokens: known.maxTokens || 8192 }
}
let loadedAt = 0
let models = []

// Fetch only after a user opens Discover. Catalog browsing never includes credentials.
let refresh
export async function discover(queue) {
  if (models.length && Date.now() - loadedAt < 300000) return models
  if (!refresh)
    refresh = loadDirectory(queue).finally(() => {
      refresh = null
    })
  return refresh
}

async function loadDirectory(queue) {
  const signal = AbortSignal.timeout(900000)
  const read = async (active = signal) => {
    const response = await fetch(hubURL + '/models', {
      redirect: 'error',
      signal: AbortSignal.any([active, AbortSignal.timeout(15000)]),
    })
    return responseData(response, 16000000)
  }
  const { data: items } = queue ? await queue.call({ url: hubURL }, signal, read) : await read()
  ensure(Array.isArray(items), 'Model list unavailable')
  models = items
    .filter((m) => typeof m.id === 'string' && m.id.includes('/'))
    .flatMap((m) => {
      const routes = (m.providers || [])
        .filter((p) => p.status === 'live' && p.supports_tools === true && /^[\w.-]+$/.test(p.provider))
        .map((p) => ({
          id: p.provider,
          name: p.provider_name || p.provider,
          context: p.context_length || 0,
          input: p.pricing?.input ?? null,
          output: p.pricing?.output ?? null,
          speed: p.throughput ?? null,
          maxOutput: p.max_completion_tokens || 0,
        }))
      return routes.length ? [{ id: m.id, routes }] : []
    })
  loadedAt = Date.now()
  return models
}

export function hubModel(id) {
  const [name, endpoint] = id.split(':')
  const route = models.find((m) => m.id === name)?.routes.find((p) => p.id === endpoint)
  const known = registry.getModel('huggingface', name)
  return {
    provider: provider.id,
    reasoning: known?.reasoning || false,
    contextWindow: route?.context || known?.contextWindow || 32768,
    maxTokens: route?.maxOutput || known?.maxTokens || 4096,
  }
}
