import manifest from '../package.json' with { type: 'json' }
import { Readable, Writable } from 'node:stream'
import { client, ndJsonStream, methods, PROTOCOL_VERSION } from './runtime.mjs'
import { commandParts, ensure, launch, terminate } from './process.mjs'

export async function runAcp({ profile, cwd, signal, prompt, log, ask, readOnly, usage }) {
  const [file, ...args] = commandParts(profile.command)
  signal.throwIfAborted()
  const child = launch(file, args, { cwd, kind: 'agent' })
  let stderr = '',
    text = ''
  child.stderr.setEncoding('utf8').on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-600)
  })
  const stream = ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout))
  const conn = client({ name: 'arcbolt' })
    .onRequest(methods.client.session.requestPermission, async ({ params }) => {
      const option = params.options.find((o) => o.kind === 'allow_once')
      const title = params.toolCall.title
      if (!readOnly && option && (await ask(title, signal))) {
        return { outcome: { outcome: 'selected', optionId: option.optionId } }
      }
      return { outcome: { outcome: 'cancelled' } }
    })
    .onNotification(methods.client.session.update, ({ params: { update } }) => {
      if (update.sessionUpdate === 'agent_message_chunk' && update.content.type === 'text') {
        text = (text + update.content.text).slice(-12000)
        log('draft', text)
      }
      if (update.sessionUpdate === 'tool_call') log('tool', update.title)
      if (update.sessionUpdate === 'plan') log('plan', update.entries.map((e) => e.content).join('\n'))
    })
    .connect(stream)
  const stop = () => {
    conn.close(new Error('ACP session ended'))
    terminate(child)
  }
  child.on('error', (err) => conn.close(err))
  signal.addEventListener('abort', stop, { once: true })
  try {
    const ctx = conn.agent
    const init = await ctx.request(methods.agent.initialize, {
      protocolVersion: PROTOCOL_VERSION,
      clientCapabilities: {},
      clientInfo: { name: 'arcbolt', version: manifest.version },
    })
    ensure(init.protocolVersion === PROTOCOL_VERSION, 'Unsupported ACP protocol version')
    const session = await ctx.request(methods.agent.session.new, { cwd, mcpServers: [] })
    const sessionId = session.sessionId
    if (profile.model) {
      const setting = session.configOptions?.find((s) => s.category === 'model')
      ensure(setting, 'This agent does not advertise an ACP model selector. Use its default model.')
      await ctx.request(methods.agent.session.setConfigOption, {
        sessionId,
        configId: setting.id,
        value: profile.model,
      })
    }
    const result = await ctx.request(methods.agent.session.prompt, {
      sessionId,
      prompt: [{ type: 'text', text: prompt }],
    })
    if (text) log('message', text)
    usage(result.usage)
    ensure(result.stopReason === 'end_turn', 'ACP ended with ' + result.stopReason)
  } catch (e) {
    signal.throwIfAborted()
    throw new Error([e.message, stderr].filter(Boolean).join(' · '))
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
