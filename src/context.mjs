import { ensure, field } from './process.mjs'
import { allowedPath, git } from './git.mjs'

const skillName = /^(?:\.agents\/skills|\.claude\/skills|\.pi\/skills|skills)\/[^/]+\/SKILL\.md$/

export async function skillText(project, path) {
  ensure(project, 'Choose a project')
  ensure(skillName.test(path) && allowedPath(path), 'Choose a tracked project skill')
  const spec = project.head + ':' + path
  const bytes = Number(await git(project.root, ['cat-file', '-s', spec]))
  ensure(bytes > 0 && bytes <= 32000, 'Selected skill exceeds 32 KB')
  return git(project.root, ['cat-file', 'blob', spec])
}

export async function projectSkills(project) {
  ensure(project, 'Choose a project')
  const raw = await git(project.root, [
    'ls-tree',
    '-r',
    '--name-only',
    '-z',
    project.head,
    '--',
    '.agents/skills',
    '.claude/skills',
    '.pi/skills',
    'skills',
  ])
  return raw
    .split('\0')
    .filter((name) => skillName.test(name) && allowedPath(name))
    .slice(0, 250)
}

export async function selectedSkills(project, selected = []) {
  ensure(Array.isArray(selected) && selected.length <= 3, 'Select up to three skills')
  const pieces = []
  for (const name of new Set(selected)) {
    const content = await skillText(project, name)
    pieces.push(name + '\n' + content)
  }
  const result = pieces.join('\n\n')
  ensure(result.length <= 32000, 'Select fewer project skills')
  return result
}

// Public Issues only. Never forward local GitHub credentials to an importer.
export async function issue(input) {
  const match = field(input, 500, true).match(
    /^https:\/\/github\.com\/([a-z\d][a-z\d-]*)\/([\w.-]+)\/issues\/([1-9]\d*)\/?(?:[?#].*)?$/i,
  )
  ensure(match && !['.', '..'].includes(match[2]), 'Expected https://github.com/owner/repo/issues/123')
  const [, owner, repo, number] = match
  const response = await fetch('https://api.github.com/repos/' + owner + '/' + repo + '/issues/' + number, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Arcbolt/2' },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  })
  ensure(
    response.ok,
    'Public GitHub issue unavailable (HTTP ' + response.status + '). Paste the task text instead.',
  )
  const result = await response.json()
  ensure(!result.pull_request && result.title, 'Open an issue URL')
  return {
    title: result.title.slice(0, 100),
    body: String(result.body || '').slice(0, 14000),
    url: match[0].split(/[?#]/)[0],
    number,
  }
}
