import { PRESET_SEARCH_ALIASES } from './aliases.mjs'
import { ranked } from './common.mjs'
// Snapshot suffix rules ported from Magpie's Snapshot, MIT (c) 2026 yetone.
// https://github.com/yetone/magpie/blob/v0.1.8106/internal/catalog/dated.go
// Use for display/search only. Pricing and inference always use the exact ID.
export function snapshot(model) {
  const m = /^(.+)-(\d{4}-\d{2}-\d{2}|\d{8}|\d{6}|\d{4})$/.exec(model)
  if (!m) return null
  const d = m[2].replaceAll('-', '')
  const year = d.length === 4 ? 2024 : d.length === 6 ? 2000 + Number(d.slice(0, 2)) : Number(d.slice(0, 4))
  if (year < 2000 || year >= 2100 || (d.length === 6 && (year < 2023 || year > 2039))) return null
  const mm = Number(d.slice(-4, -2)),
    day = Number(d.slice(-2))
  const date = new Date(Date.UTC(year, mm - 1, day))
  if (date.getUTCMonth() !== mm - 1 || date.getUTCDate() !== day) return null
  return { base: m[1], date: m[2] }
}
export const presets = [
  ['OpenAI API', 'https://api.openai.com/v1', 'responses', ''],
  ['DeepSeek', 'https://api.deepseek.com', 'chat', 'deepseek-flash'],
  ['Anthropic API', 'https://api.anthropic.com', 'messages', ''],
  ['Hugging Face', 'https://router.huggingface.co/v1', 'chat', ''],
  ['Magpie', 'http://127.0.0.1:3425/v1', 'chat', ''],
  ['CC Switch', 'http://127.0.0.1:15721/v1', 'chat', ''],
  ['Ollama', 'http://127.0.0.1:11434/v1', 'chat', ''],
  ['LM Studio', 'http://127.0.0.1:1234/v1', 'chat', ''],
  ['llama.cpp', 'http://127.0.0.1:8080/v1', 'chat', ''],
  ['Gemini API', 'https://generativelanguage.googleapis.com/v1beta/openai', 'chat', ''],
  ['OpenRouter', 'https://openrouter.ai/api/v1', 'chat', ''],
  ['Kimi', 'https://api.moonshot.cn/v1', 'chat', ''],
  ['Kimi Global', 'https://api.moonshot.ai/v1', 'chat', ''],
  ['千问AI平台', 'https://dashscope.aliyuncs.com/compatible-mode/v1', 'chat', ''],
  ['Zhipu GLM', 'https://open.bigmodel.cn/api/paas/v4', 'chat', ''],
  ['SiliconFlow', 'https://api.siliconflow.cn/v1', 'chat', ''],
  ['Mistral AI', 'https://api.mistral.ai/v1', 'chat', ''],
  ['xAI (Grok)', 'https://api.x.ai/v1', 'chat', ''],
  ['Groq', 'https://api.groq.com/openai/v1', 'chat', ''],
  ['Custom', '', 'chat', ''],
].map(([name, url, protocol, model], i) => ({
  id: '',
  kind: 'gateway',
  index: i,
  name,
  url,
  protocol,
  model,
  magpie: name === 'Magpie',
  thinking: 'off',
  output: 8192,
  turns: 24,
}))
export const aliases = (name) =>
  PRESET_SEARCH_ALIASES[name] ||
  {
    Magpie: '喜鹊 本机 localhost gateway',
    'CC Switch': 'ccswitch 本机 localhost gateway',
    Custom: '兼容 自定义 第三方 relay compatible',
    Ollama: '本地 local',
    'LM Studio': '本地 local',
  }[name] ||
  ''
export const findPresets = (q) => ranked(presets, q, (p) => p.name + ' ' + aliases(p.name) + ' ' + p.url)
export const apiNames = { chat: 'Chat Completions', responses: 'Responses', messages: 'Anthropic Messages' }
export function exportProfile(p) {
  return {
    schema: 'arcbolt.connection/1',
    name: p.name,
    kind: 'gateway',
    url: p.url,
    model: p.model,
    protocol: p.protocol || 'chat',
    thinking: p.thinking || 'off',
    magpie: !!p.magpie,
    output: p.output,
    turns: p.turns,
    priceIn: p.priceIn,
    priceOut: p.priceOut,
  }
}
