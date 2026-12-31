import { configured, endpoint, readAmount } from './connections.mjs'
import { hubURL, deepURL, deepModel } from './hub.mjs'
import { clean, commandParts, ensure, execute, field, integer, program } from './process.mjs'

export const defaults = [
  { id: 'codex', kind: 'codex', name: 'Codex' },
  { id: 'claude', kind: 'claude', name: 'Claude Code' },
  { id: 'pi', kind: 'pi', name: 'Pi CLI' },
]

export function profileData(input, id, partial = false) {
  const kind = input.kind
  const name = field(input.name, 56, !partial)
  ensure(['codex', 'claude', 'pi', 'gateway', 'acp'].includes(kind), 'Unknown engine')
  const model = field(input.model, 180, kind === 'gateway' && !partial)
  ensure(!model || /^[\p{L}\p{N}_][\p{L}\p{N}_.:\/@~+-]*$/u.test(model), 'Invalid model ID')
  const result = { id, kind, name, model }
  if (kind === 'gateway') {
    const target = endpoint(input.url),
      url = new URL(target.url),
      local = target.local
    const protocol = field(input.protocol, 20) || 'chat'
    ensure(['chat', 'messages', 'responses'].includes(protocol), 'Unsupported API protocol')
    const key = field(input.key, 90)
    ensure(
      !key ||
        (url.href.replace(/\/+$/, '') === deepURL && key === 'DEEPSEEK_API_KEY') ||
        (url.href.replace(/\/+$/, '') === hubURL && key === 'HF_TOKEN') ||
        /^ARCBOLT_KEY_[A-Z0-9_]+$/.test(key),
      'Provide an environment variable name starting with ARCBOLT_KEY_',
    )
    const thinking = field(input.thinking, 10) || 'high'
    ensure(['off', 'low', 'high', 'max'].includes(thinking), 'Unsupported reasoning setting')
    Object.assign(result, {
      thinking,
      protocol,
      sessionOnly: !key && Boolean(input.sessionOnly),
      priceIn: readAmount(input.priceIn),
      priceOut: readAmount(input.priceOut),
      url: url.href.replace(/\/+$/, ''),
      key,
      turns: integer(input.turns, 1, 100, 32),
      output: integer(input.output, 256, 32768, 8192),
      magpie: !!input.magpie && local,
    })
  } else if (kind === 'acp') {
    result.command = field(input.command, 1000, true)
    commandParts(result.command)
  } else if (kind === 'codex') {
    const effort = field(input.effort, 10)
    ensure(['', 'low', 'medium', 'high', 'xhigh'].includes(effort), 'Unknown reasoning effort')
    result.effort = effort
  }
  return result
}

export function available(p) {
  if (p.kind === 'gateway') return configured(p)
  if (p.kind === 'sample') return true
  return !!program(p.kind === 'acp' ? commandParts(p.command)[0] : p.kind)
}

// Only the official Chat adapter maps these levels for code execution.
// Do not infer capability from a proxy's model name.
export function canRetryHigh(p) {
  if (p.kind !== 'gateway' || p.url !== deepURL || (p.protocol || 'chat') !== 'chat') return false
  if (!['off', 'low'].includes(p.thinking)) return false
  try {
    const model = deepModel(p.model)
    return Boolean(model.reasoning && model.thinkingLevelMap?.high)
  } catch {
    return false
  }
}

export function cliArgs(p, readOnly = false, documents = false) {
  const model = p.model ? ['--model', p.model] : []
  switch (p.kind) {
    case 'codex':
      return [
        'exec',
        '--ephemeral',
        ...(documents ? ['--skip-git-repo-check'] : []),
        '--sandbox',
        readOnly ? 'read-only' : 'workspace-write',
        '--no-subagents',
        '--web-search',
        'disabled',
        '--color',
        'never',
        '--json',
        ...model,
        ...(p.effort ? ['--effort', p.effort] : []),
        '-',
      ]
    case 'claude':
      return [
        '--print',
        '--output-format',
        'stream-json',
        '--verbose',
        ...(documents ? ['--tools', '', '--no-session-persistence'] : []),
        '--permission-mode',
        readOnly ? 'plan' : 'acceptEdits',
        ...model,
      ]
    case 'pi':
      return [
        '--mode',
        'json',
        '--no-session',
        '--print',
        ...(documents
          ? ['--no-tools', '--no-extensions', '--no-skills']
          : ['--tools', readOnly ? 'read,grep,find,ls' : 'read,edit,write,grep,find,ls']),
        ...model,
      ]
    default:
      throw new Error('Not a CLI profile')
  }
}

function content(blocks, log) {
  for (const part of Array.isArray(blocks) ? blocks : []) {
    if (part.type === 'text' && part.text) log('message', part.text)
    if (part.type === 'tool_use') log('tool', part.name)
  }
}

export async function runCli({
  cwd,
  profile,
  prompt,
  log,
  usage,
  signal,
  readOnly,
  timeout,
  documents = false,
}) {
  let failure,
    completed = false,
    answer = ''
  function publish(type, value) {
    if (type === 'message') answer = value
    log(type, value)
  }
  const result = await execute(profile.kind, cliArgs(profile, readOnly, documents), {
    cwd,
    signal,
    kind: 'agent',
    input: prompt,
    timeout,
    max: 50000,
    onLine(line, stream) {
      if (stream === 'stderr') return
      let e
      try {
        e = JSON.parse(line)
      } catch {
        return
      }
      if (profile.kind === 'codex') {
        const item = e.item || {}
        if (e.type === 'turn.completed') {
          usage(e.usage)
          completed = true
          failure = null
        }
        if (e.type === 'turn.failed' || e.type === 'error')
          failure = e.error?.message || e.message || 'Codex failed'
        if (e.type === 'item.started' && item.type === 'command_execution')
          log('tool', clean(item.command, 320))
        if (e.type === 'item.completed') {
          if (item.type === 'agent_message') publish('message', item.text)
          if (item.type === 'file_change')
            log('edit', item.changes?.map((f) => f.path).join(', ') || 'File updated')
          if (item.type === 'mcp_tool_call') log('tool', item.server + ' / ' + item.tool)
        }
      } else if (profile.kind === 'claude') {
        if (e.type === 'assistant') content(e.message?.content, publish)
        if (e.type === 'result') {
          usage(e.usage)
          completed = !e.is_error && e.subtype === 'success'
          if (!completed) failure = e.result || e.subtype
          else if (e.result && answer !== e.result) publish('message', e.result)
        }
      } else {
        if (e.type === 'tool_execution_start') log('tool', e.toolName)
        if (e.type === 'message_end' && e.message?.role === 'assistant') {
          content(e.message.content, publish)
          usage(e.message.usage)
          const reason = e.message.stopReason
          completed = reason === 'stop'
          failure =
            reason === 'length'
              ? 'Pi reached the model output limit. Continue in this copy with a narrower goal.'
              : completed
                ? null
                : e.message.errorMessage || reason || 'Incomplete Pi turn'
        }
      }
    },
  })
  ensure(
    result.code === 0 && !failure && completed,
    clean(failure || result.stderr || 'Agent exited without a completion event (' + result.code + ')', 1600),
  )
}

export async function runAgent(context) {
  switch (context.profile.kind) {
    case 'gateway':
      return (await import('./gateway.mjs')).runGateway(context)
    case 'acp':
      return (await import('./acp.mjs')).runAcp(context)
    case 'sample':
      return (await import('./sample.mjs')).playSample(context)
    default:
      return runCli(context)
  }
}
