import { allowedPath, filesIn, git } from './git.mjs'
import { ensure, field, integer } from './process.mjs'

// The first message contains names only. Prioritize likely source files
// without automatically handing their contents to the agent.
function terms(input) {
  const words = (input.match(/[\p{L}\p{N}][\p{L}\p{N}_-]{2,54}/gu) || []).slice(0, 200)
  const list = new Set()
  for (const word of words) {
    list.add(word.toLowerCase())
    for (const part of word.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[-_ ]/))
      if (part.length >= 4) list.add(part.toLowerCase())
  }
  return [...list].filter(
    (t) =>
      !/^(the|for|from|file|only|with|this|that|before|after|and|new|into|you|your|are|project|files|use|fix|code|test|tests|when|see|keep|should|make|other|including|these|have|where)$/.test(
        t,
      ),
  )
}
export function rankedPaths(paths, input = '') {
  const words = terms(input)
  const hint = input.toLowerCase()
  const rank = (path) => {
    const p = path.toLowerCase()
    const base = p.split('/').at(-1),
      stem = base.replace(/\.[^.]+$/, '')
    let score = 0
    if (p.length >= 4 && hint.includes(p)) score += 120
    if (base.length >= 4 && hint.includes(base)) score += 45
    if (stem.length >= 3 && hint.includes(stem + '(')) score += 55
    for (const word of words) {
      if (stem === word) score += 38
      else if (stem.includes(word)) score += 12
      else if (p.includes(word)) score += 3
    }
    if (/\.(?:[cm]?[jt]sx?|py|rs|go|cs|scala|java|kt|swift|rb|php|lua|cpp|h|cc|c|ts|vue|svelte)$/i.test(p))
      score += 6
    if (/^(?:src|lib|app|packages)\//.test(p)) score += 2
    if (
      /(?:^|\/)(?:docs?|examples?|tests?|testing|__tests__|fixtures?|vendor|dist|build|node_modules|\.github)(?:\/|$)|(?:^|\/|\.)(?:test|spec)[_.]/.test(
        p,
      )
    )
      score -= 8
    if (/^\./.test(p) || /\.min\.|(?:^|\/).*lock(?:\.json)?$/.test(p)) score -= 12
    return score
  }
  return paths
    .map((path) => ({ path, score: rank(path) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.path)
}
export async function projectMap(cwd, prompt) {
  const task = prompt.split('User goal:\n').at(-1).slice(0, 5000)
  const names = await filesIn(cwd)
  const ranked = rankedPaths(names, task)
  const rows = []
  let used = 0
  for (const name of ranked) {
    if (rows.length >= 64) break
    if (name.length + used > 2380) continue
    rows.push(name)
    used += name.length + 1
  }
  return (
    'Showing ' +
    rows.length +
    ' of ' +
    names.length +
    ' paths. Use search or list_files for more.\n' +
    rows.join('\n')
  )
}

export async function listPage(cwd, { filter = '', start }) {
  const match = field(filter, 1200).replaceAll('\\', '/')
  // Some agents count from zero. Accept that as the first page for reads
  // only. Continuations and the numbers returned to the agent are one-based.
  const offset = Math.max(0, integer(start, 0, 10000000, 1) - 1)
  const choices = (await filesIn(cwd)).filter((p) => p.includes(match))
  const rows = []
  let used = 0
  for (const path of choices.slice(offset, offset + 160)) {
    if (path.length + used > 9700) break
    rows.push(path)
    used += path.length + 1
  }
  const next = offset + rows.length
  return (
    (rows.length ? rows.join('\n') : 'No paths on this page.') +
    (next < choices.length ? '\n[More files: start=' + (next + 1) + ']' : '')
  )
}

export async function sourcePage(cwd, { path, start, count }, read) {
  const first = Math.max(0, integer(start, 0, 2000000, 1) - 1)
  const lines = (await read(cwd, path)).split('\n')
  const end = Math.min(first + Math.min(160, integer(count, 1, Number.MAX_SAFE_INTEGER, 120)), lines.length)
  const rows = []
  let size = 0
  for (let n = first; n < end; n++) {
    if (size + lines[n].length > 9800) {
      if (!rows.length)
        return lines[n].slice(0, 9500) + '\n[Very long line clipped. Next line: start=' + (n + 2) + ']'
      break
    }
    rows.push(lines[n])
    size += lines[n].length + 1
  }
  const next = first + rows.length
  return rows.join('\n') + (next < lines.length ? '\n[More lines: start=' + (next + 1) + ']' : '')
}

// Ask Git for names, never snippets. Verify a match against the current
// regular file through the same size, path, link and encoding checks as a read.
export async function searchPage(cwd, args, read, signal) {
  const { text, filter = '', cursor = '0:0' } = args
  field(text, 400, true)
  ensure(text.length <= 400, 'Search for at most 400 characters.')
  ensure(!/[\r\n]/.test(text), 'Search for a single literal line.')
  const scope = field(filter, 1200).replaceAll('\\', '/')
  ensure(
    typeof cursor === 'string' && /^\d{1,8}:\d{1,8}$/.test(cursor),
    'Use the continuation cursor returned by search.',
  )
  const [first, start] = cursor.split(':').map(Number)
  const requested = integer(args.context, 0, Number.MAX_SAFE_INTEGER, 0)
  const padding = Math.min(requested, 3)
  const raw = await git(
    cwd,
    [
      'grep',
      '-l',
      '-z',
      '-I',
      '--no-textconv',
      '--full-name',
      '--no-color',
      '--untracked',
      '--no-recurse-submodules',
      '--threads=4',
      '-F',
      '-e',
      text,
      '--',
    ],
    { signal, timeout: 45000 },
  )
  const paths = rankedPaths(
    raw.split('\0').filter((p) => allowedPath(p) && !p.includes('\ufffd') && p.includes(scope)),
    text,
  )
  const rows = []
  let size = 0,
    skipped = 0
  const finish = (cursor) =>
    [
      requested > padding ? '[Showing up to 3 lines of context per side.]' : '',
      rows.join('\n') || 'No readable literal matches on this page.',
      skipped ? '[' + skipped + ' unreadable or unsupported files skipped.]' : '',
      cursor ? '[More results: cursor="' + cursor + '". Keep text and filter unchanged.]' : '',
    ]
      .filter(Boolean)
      .join('\n')
  for (let f = first; f < paths.length; f++) {
    signal?.throwIfAborted()
    if (f - first >= 120) return finish(f + ':0')
    const path = paths[f]
    let lines
    try {
      lines = (await read(cwd, path)).split('\n')
    } catch {
      skipped++
      continue
    }
    for (let i = f === first ? start : 0; i < lines.length; i++) {
      const at = lines[i].indexOf(text)
      if (at < 0) continue
      const snippet = lines
        .slice(Math.max(0, i - padding), i + padding + 1)
        .map((line, n) => {
          const number = Math.max(0, i - padding) + n
          const left = number === i ? Math.max(at - 90, 0) : 0
          const excerpt = line.slice(left, left + Math.max(410, text.length + 150))
          return (
            number +
            1 +
            (number === i ? ' ' : ' | ') +
            (left ? '…' : '') +
            excerpt +
            (line.length > left + excerpt.length ? '…' : '')
          )
        })
        .join('\n')
      const row = path + ':' + (padding ? i + 1 + '\n' : '') + snippet
      if (rows.length >= 20 || size + row.length > 9800) return finish(f + ':' + i)
      rows.push(row)
      size += row.length + 1
    }
  }
  return finish('')
}
