import manifest from '../package.json' with { type: 'json' }
import { randomUUID } from 'node:crypto'
import { endpoint } from './connections.mjs'
import { field, commandParts, program, childEnvironment, ensure, clean } from './process.mjs'
import { McpClient, StdioTransport, StreamableHttpTransport } from './runtime.mjs'

export function toolSetup(w, data) {
  const current = (w.config.tools ||= []).find((x) => x.id === data.id)
  ensure(!data.id || current, 'Tool record missing')
  if (data.remove) {
    ensure(current, 'Unknown server')
    w.config.tools = w.config.tools.filter((x) => x.id !== data.id)
    w.persist()
    return
  }
  const name = field(data.name, 80, true)
  const item = { name, id: current?.id || randomUUID(), mode: data.mode === 'stdio' ? 'stdio' : 'http' }
  if (item.mode === 'http') item.url = endpoint(data.url).url
  else {
    item.command = field(data.command, 1000, true)
    commandParts(item.command)
    ensure(
      !/(?:sk-[\w-]{10}|key=|token=|secret=|password=|Bearer )/i.test(item.command),
      'Do not put secrets in a saved command.',
    )
  }
  if (current) w.config.tools.splice(w.config.tools.indexOf(current), 1, item)
  else w.config.tools.push(item)
  w.persist()
  return item
}

export async function useTool(w, data) {
  const record = w.config.tools?.find((p) => p.id === data.id)
  ensure(
    record && data.confirm === true && (record.command || record.url) === data.target,
    'Confirm the current tool destination.',
  )
  const deadline = AbortSignal.timeout(60000)
  const client = new McpClient({ name: 'arcbolt', version: manifest.version, timeoutMs: 20000, roots: [] })
  let transport
  if (record.mode === 'stdio') {
    const [name, ...args] = commandParts(record.command)
    const command = program(name)
    ensure(command, 'Executable not found')
    transport = new StdioTransport({
      command,
      args,
      env: childEnvironment('check'),
      inheritEnv: false,
      stderr: 'pipe',
      maxMessageBytes: 1200000,
    })
  } else
    transport = new StreamableHttpTransport({
      url: record.url,
      fetch: (url, opts) =>
        fetch(url, {
          ...opts,
          signal: opts?.signal ? AbortSignal.any([opts.signal, deadline]) : deadline,
          redirect: 'error',
        }),
    })
  try {
    await client.connect(transport)
    if (!data.tool) {
      const tools = await client.listTools({ signal: deadline })
      return tools
        .slice(0, 120)
        .map((t) => ({
          name: field(t.name, 220, true),
          description: clean(t.description, 600),
          inputSchema: clean(JSON.stringify(t.inputSchema), 4000),
        }))
    }
    const tool = field(data.tool, 220, true)
    const args = JSON.parse(field(data.args, 8000) || '{}')
    ensure(args && typeof args === 'object' && !Array.isArray(args), 'Tool arguments must be a JSON object.')
    const result = await client.callTool(tool, args, { signal: deadline })
    ensure(!result.isError, 'The MCP tool reported an error.')
    const content =
      result.content
        ?.filter((x) => x.type === 'text')
        .map((x) => x.text)
        .join('\n') || JSON.stringify(result.structuredContent)
    ensure(content && content.length <= 100000, 'Expected text no longer than 100,000 characters.')
    return clean(content, 100000)
  } finally {
    await client.close().catch(() => {})
  }
}
