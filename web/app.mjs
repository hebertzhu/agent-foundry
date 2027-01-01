import { boardStart, boardChange, drawBoard } from './project-board.mjs'
import { requestValues, slowRequests } from './request-limits.mjs'
import { intakeAction, submitIntake, treeChanged } from './intake.mjs'
import { editBrief, saveNote, submitBrief } from './handoff.mjs'
import { pendingGoal, appendGoal, dropGoal, reportChecks } from './bridge.mjs'
import { reviewFiles } from './review.mjs'
import {
  options,
  t,
  zh,
  duration,
  theme,
  esc,
  el,
  icon,
  attrs,
  active,
  badge,
  stateIcon,
  action,
  small,
  modal,
  set,
  toast,
  download,
  confirmAction,
  repo,
} from './ui.mjs'
import {
  diffLines,
  sidebar,
  topbar,
  welcome,
  task,
  toolbar,
  review,
  comparison,
  patchPreview,
  projectName,
} from './panels.mjs'
import {
  queueForm,
  projectForm,
  compose,
  profileForm,
  profileList,
  followForm,
  help,
  presetChanged,
  hubOpen,
  hubList,
} from './forms.mjs'

const token = location.hash.slice(1) || sessionStorage.getItem('session')
if (location.hash) {
  sessionStorage.setItem('session', token)
  history.replaceState(null, '', location.pathname)
}
const s = {
  projects: [],
  profiles: [],
  runs: [],
  drafts: {},
  contexts: {},
  revisions: {},
  collapsed: new Set(),
  project: localStorage.getItem('project'),
  current: sessionStorage.getItem('run'),
  watch:
    !sessionStorage.getItem('run') &&
    !sessionStorage.getItem('pending-goal') &&
    !sessionStorage.getItem('compose') &&
    sessionStorage.getItem('watch') === '1',
  tab: 'checks',
  file: '',
  seed: null,
  patch: null,
  patchKey: '',
  viewed: null,
}
const shell = el('shell'),
  sheet = el('sheet')
let hubData = [],
  practice = [],
  refreshing = null,
  again = false,
  needsBuild = false
const narrow = () => matchMedia('(max-width:1050px)').matches

async function api(method, data = {}, stream = false) {
  const res = await fetch('/api/' + method, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (stream && res.ok) return res
  const payload = await res.json()
  if (!res.ok || payload.error) throw new Error(payload.error || res.statusText)
  return payload.result
}

// Each tab keeps its own compose state. Do not persist goals or file paths to the server until submission.
function stashDraft(form) {
  if (!form || form.dataset.form !== 'start' || !s.project) return
  const id = form.elements.project.value
  if (id !== s.project) return
  const fields = new FormData(form)
  const saved = {
    ...Object.fromEntries(fields),
    profiles: fields.getAll('profiles'),
    lessons: fields.getAll('lesson'),
    skills: s.contexts[id] || [],
    skillRevision: s.revisions[id],
    limits: form.querySelector('details.config')?.open,
    existingOnly: form.elements.existingOnly.checked,
    editOnly: form.elements.editOnly.value,
    seed: s.seed,
  }
  s.drafts[id] = saved.goal
  try {
    sessionStorage.setItem('draft.' + id, JSON.stringify(saved))
  } catch {}
}
function restoreDraft(id) {
  if (!id) return
  const form = document.querySelector('form[data-form="start"]')
  if (!form) return
  let saved
  try {
    saved = JSON.parse(sessionStorage.getItem('draft.' + id))
  } catch {}
  if (!saved) return
  if ((saved.seed?.hash || '') !== (s.seed?.hash || '')) return
  s.contexts[id] ??= saved.skills
  s.revisions[id] ??= saved.skillRevision
  s.drafts[id] ??= saved.goal
  for (const name of ['mode', 'verify', 'minutes', 'rounds', 'focus', 'editOnly', 'fallback']) {
    const node = form.elements[name]
    if (saved[name] === undefined || !node) continue
    if (node.options && ![...node.options].some((o) => o.value === saved[name] && !o.disabled)) continue
    node.value = saved[name]
  }
  form.elements.goal.value = s.drafts[id] || ''
  if (typeof saved.existingOnly === 'boolean') form.elements.existingOnly.checked = saved.existingOnly
  for (const note of form.querySelectorAll('[name=lesson]'))
    note.checked = !!saved.lessons?.includes(note.value)
  const boxes = [...form.querySelectorAll('input[name=profiles]')]
  for (const box of boxes) box.checked = !box.disabled && saved.profiles.includes(box.value)
  form.querySelector('details.config').open = !!saved.limits
  showBuildMode(form)
}
function showBuildMode(form) {
  const mode = form.elements.mode.value
  el('build-options').hidden = mode === 'plan'
  form.elements.editOnly.disabled = mode === 'plan'
  form.elements.existingOnly.disabled = mode === 'plan'
  el('repair-notice').hidden = mode !== 'repair'
  form.elements.verify.required = mode === 'repair'
  form.elements.verify.closest('label').querySelector('small').textContent =
    mode === 'repair'
      ? t(
          'Required. One command per line. Use a check that fails before the fix.',
          '必填，每行一条。请选择能复现问题的验收命令。',
        )
      : t('One per line. Leave blank to review and export only.', '每行一条。留空时只能审阅和导出。')
  const selected = new FormData(form).getAll('profiles')
  const agent = selected.length === 1 && s.profiles.find((p) => p.id === selected[0])
  const early = form.elements.checkEarly
  el('early-check').hidden = mode !== 'repair' || agent?.kind !== 'gateway'
  early.disabled = el('early-check').hidden || !form.elements.verify.value.trim()
  early.checked = false
  const show = mode !== 'plan' && agent?.canRetryHigh
  const input = form.elements.retryHigh
  el('retry-high').hidden = !show
  input.checked = false
  input.disabled =
    !show ||
    !!form.elements.fallback.value ||
    +form.elements.rounds.value < 2 ||
    !form.elements.verify.value.trim()
  if (show) {
    el('retry-cost').textContent = input.disabled
      ? t(
          'Add checks, allow at least two rounds and keep “Same agent” under Retry policy.',
          '请填写验收命令，在「重试与限制」中保留原代理，允许至少两轮。',
        )
      : t(
          'The same DeepSeek model will retry with high reasoning if verification fails or the agent hits a limit. It may take longer and cost more. This task only.',
          '验收失败或代理达到执行上限后，同一个 DeepSeek 模型会切到高推理重试。可能更慢、费用更高。仅本任务生效。',
        )
  }
}
function clearDraft(id) {
  delete s.drafts[id]
  delete s.contexts[id]
  delete s.revisions[id]
  sessionStorage.removeItem('draft.' + id)
}
function showError(err) {
  const message = err.message || String(err)
  const help = [
    [
      /^Public GitHub issue unavailable|^fetch failed|^The operation was aborted due to timeout/,
      '暂时无法访问远程服务。请检查网络或稍后重试。导入问题时也可直接粘贴正文。',
    ],
    [
      /^Expected https:\/\/github.com/,
      '请使用公开的 GitHub Issue 链接，格式如 https://github.com/owner/repo/issues/123。',
    ],
    [/^Enter an absolute path/, '请选择 Git 项目文件夹，或粘贴完整的绝对路径。'],
    [/not a git repository/i, '所选文件夹不在 Git 仓库中。'],
    [/Needed a single revision|ambiguous argument .HEAD/i, '项目尚无可用提交，请先创建一次 Git 提交。'],
    [/^Commit or stash/, '原项目中有本地改动，请先提交或暂存到 stash，再采用补丁。'],
    [/^Unstage these files/, '这些文件已被暂存。请先核对暂存区，取消暂存后再撤回。'],
    [/^Files changed since/, '采用后文件又有了修改。为了保留新改动，请手动核对后撤回。'],
    [/^The repository moved/, '原项目的提交已经改变。请从当前版本新建任务。'],
    [/^The project changed/, '项目版本已改变，请重新打开项目技能并确认内容。'],
    [/^Remove the project/, '请先删除此项目的候选副本。'],
    [/^Stop runs and undo/, '请先停止运行中的任务并撤回已采用的改动。'],
    [/^Original project changed|^The project contains extra/, '练习目录中有额外的本地改动，已保留原文件。'],
    [/^Choose a Git project/, '请先选择有效的 Git 项目。'],
    [/^Provide a verification command/, '请至少填写一条验收命令。'],
    [/^No system picker/, '本机没有可用的文件夹选择器，请直接粘贴完整路径。'],
    [/^Missing command or environment/, '代理缺少必要的命令或环境变量。请检查「代理与模型」配置。'],
    [/^File changed on disk/, '文件已被其他程序修改，请保留当前内容并重新打开。'],
    [/^No active agent/, '本轮已经结束。请用「继续或接力」发送后续指令。'],
  ]
  toast(zh ? help.find(([pattern]) => pattern.test(message))?.[1] || message : message, true)
}
function focusProject(id) {
  s.project = id
  if (id) {
    localStorage.setItem('project', id)
    s.collapsed.delete(id)
  }
}
function selectRun(id) {
  s.watch = false
  sessionStorage.removeItem('watch')
  s.current = id
  s.run = null
  s.seed = null
  if (id) sessionStorage.setItem('run', id)
  else sessionStorage.removeItem('run')
  s.tab = 'checks'
  s.patch = s.patchKey = null
  s.file = ''
  shell.classList.remove('open-nav', 'open-review')
  shell.classList.toggle('no-review', !id)
  if (sheet.open) sheet.close()
}

function draw(rebuild = false) {
  const r = s.run
  set('sidebar', sidebar(s))
  set('bar', topbar(s, r))
  shell.classList.toggle('empty', !r)
  if (s.watch) {
    s.viewed = 'watch'
    set('review', '')
    return drawBoard(s)
  }
  if (!r) {
    const key =
      s.project +
      ':' +
      s.routeRevision +
      s.profiles.map((p) => p.id + p.name + p.available).join() +
      ':' +
      s.seed?.hash +
      ':' +
      s.projects.map((p) => p.id + p.name + (p.lessons || []).map((n) => n.id).join()).join()
    if (rebuild || s.viewed !== key) {
      el('main').innerHTML = s.projects.length ? compose(s) : welcome(s)
      restoreDraft(s.project)
      const start = el('main').querySelector('form[data-form="start"]')
      if (start) showBuildMode(start)
      pendingGoal(s)
      if (!narrow()) el('main').querySelector('[autofocus]')?.focus()
      s.viewed = key
      updateSkills()
    }
    set('review', '')
    return
  }
  if (s.viewed !== r.id) {
    el('main').innerHTML = '<div id="content"></div><div id="toolbar"></div>'
    s.viewed = r.id
  }
  const scroll = el('content').querySelector('.session')
  const follow = !scroll || scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 65
  set('content', task(s, r))
  const target = el('content').querySelector('.session')
  if (follow && target && active(r.status)) target.scrollTop = target.scrollHeight
  set('toolbar', toolbar(r))
  set('review', review(s, r))
}

let first = true
function refresh(rebuild = false) {
  needsBuild ||= rebuild
  if (refreshing) {
    again = true
    return refreshing
  }
  refreshing = (async () => {
    do {
      again = false
      const build = needsBuild
      needsBuild = false
      await syncState(build)
    } while (again)
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}
async function syncState(rebuild) {
  const oldSelection = s.current
  const state = await api('state')
  if (s.current !== oldSelection) {
    again = true
    return
  }
  Object.assign(s, state)
  if (!s.projects.some((p) => p.id === s.project)) focusProject(s.projects[0]?.id || '')
  if (first && !s.watch && !s.current && s.runs.length && !sessionStorage.getItem('compose'))
    s.current = s.runs[0].id
  first = false
  if (s.current && !s.runs.some((r) => r.id === s.current)) selectRun(null)
  const id = s.current
  if (id) {
    const previous = s.run?.status
    const result = await api('run', { id })
    if (id !== s.current) {
      again = true
      return
    }
    s.run = result
    focusProject(result.projectId)
    if (active(previous) && !active(result.status)) {
      toast(
        result.title +
          ' · ' +
          (result.status === 'passed' ? t('Verified', '验收通过') : t('Run ended', '本轮结束')),
      )
    }
    if (s.tab === 'diff' && result.change?.files.length && s.patchKey !== result.change.hash) {
      const patch = await api('patch', { id, hash: result.change.hash })
      if (id !== s.current) {
        again = true
        return
      }
      s.patch = patch
      s.patchKey = result.change.hash
    }
  }
  draw(rebuild)
}

async function listen() {
  for (;;) {
    try {
      const response = await api('events', {}, true)
      el('shell').classList.remove('offline')
      const reader = response.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value.length) await refresh()
      }
    } catch {
      /* The endpoint will be retried. */
    }
    el('shell').classList.add('offline')
    await new Promise((resolve) => setTimeout(resolve, 2500))
  }
}

function searchTasks() {
  modal(
    t('Find a task', '查找任务'),
    `<input id="query" autofocus placeholder="${t('Search goal, repository or agent', '搜索需求、仓库或代理')}" autocomplete="off"><div class="results" id="results"></div>`,
  )
  const load = () => {
    const q = el('query').value.toLowerCase()
    el('results').innerHTML =
      s.runs
        .filter((r) => (r.goal + ' ' + r.title + ' ' + r.agent + ' ' + r.root).toLowerCase().includes(q))
        .map(
          (r) =>
            `<button data-act="select" ${attrs('id', r.id)}>${stateIcon(r.status)}<span class="cut">${esc(r.title)}</span><small>${esc(r.agent)}</small></button>`,
        )
        .join('') || `<p class="note">${t('No matching tasks', '没有匹配的任务')}</p>`
  }
  load()
  el('query').oninput = load
}

function compareTask(r) {
  const group = s.runs
    .filter((x) => x.group === r.group && !active(x.status) && x.change)
    .sort((a, b) => a.lane - b.lane)
  const choices = group.map((x) => [x.id, String.fromCharCode(64 + x.lane) + ' · ' + x.agent])
  const pair =
    group.length > 1 && group.some((v) => v.change.count)
      ? `<section class="versus">
    <h3>${t('Compare changes from the same starting point', '并排查看相对起始版本的改动')}</h3>
    <div class="compare-tools"><select aria-label="${t('Left candidate', '左边方案')}" id="left-run">${options(choices, group.some((v) => v.replay?.id === 'before-handoff') ? group.find((v) => v.replay?.id === 'before-handoff').id : group.find((x) => x.id !== r.id)?.id)}</select>
    ${icon('arrow-right-left', 16)}
    <select aria-label="${t('Right candidate', '右边方案')}" id="right-run">${options(choices, group.some((v) => v.id === r.id) ? r.id : group.at(-1).id)}</select></div>
    <select aria-label="${t('Select file', '选择文件')}" class="pair-path" id="pair-path" hidden></select>
    <div class="compare-diffs" id="compare-diffs"></div></section>`
      : ''
  modal(t('Compare candidates', '对比方案'), comparison(s, r) + pair, '', true)
  if (!pair) return
  const a = el('left-run'),
    b = el('right-run'),
    file = el('pair-path'),
    dest = el('compare-diffs')
  const cached = new Map()
  let generation = 0
  async function load(id) {
    if (cached.has(id)) return cached.get(id)
    const row = await api('run', { id })
    if (active(row.status)) throw new Error(t('Wait for this candidate to finish', '请等待候选运行完成'))
    const patch = row.change?.files.length ? await api('patch', { id, hash: row.change.hash }) : ''
    const entries = patch.split(/^diff --git /m).slice(1)
    const detail = {
      row,
      files: new Map((row.change?.files || []).map((f, j) => [f.path, { ...f, chunk: entries[j] }])),
    }
    cached.set(id, detail)
    return detail
  }
  async function update(e) {
    const key = ++generation
    if (a.value === b.value) {
      const alt = group.find((x) => x.id !== a.value).id
      if (e?.target === a) b.value = alt
      else a.value = alt
    }
    const entries = await Promise.all([load(a.value), load(b.value)])
    if (key !== generation || !dest.isConnected) return
    const names = [...new Set(entries.flatMap((d) => [...d.files.keys()]))]
    file.innerHTML = options(
      names.map((n) => [n, n]),
      file.value,
    )
    file.hidden = !names.length
    dest.innerHTML = entries
      .map(({ row, files }) => {
        const item = files.get(file.value)
        const body = !item
          ? `<p class="no-change">${t('Unchanged', '此文件无改动')}</p>`
          : item.binary
            ? t('Binary file', '二进制文件')
            : diffLines('diff --git ' + item.chunk)
        return `<div><b>${esc(row.agent)} ${item ? `<span class="good">+${item.added}</span> <span class="bad">−${item.removed}</span>` : ''}</b>${body}</div>`
      })
      .join('')
  }
  a.onchange = b.onchange = file.onchange = (e) => update(e).catch(showError)
  update().catch(showError)
}

function more(r) {
  modal(
    t('Task actions', '任务操作'),
    `
    <div class="menu">
      ${action('files', 'files', t('Browse candidate files', '浏览副本文件'))}
      ${action('path', 'copy', t('Copy candidate path', '复制副本路径'))}
      ${!active(r.status) ? action('report-checks', 'file-text', t('Add checks to a report', '将验收记录加入成果')) : ''}
      ${action('report', 'receipt-text', t('Export evidence (JSON)', '导出验收记录（JSON）'))}
      ${action('copy-goal', 'clipboard-list', t('Copy goal', '复制需求'))}
      ${r.appliedHash ? action('archive', 'archive', t('Archive after committing', '提交后归档')) : !active(r.status) ? action('remove', 'trash-2', t('Delete candidate', '删除候选副本'), '', 'danger') : ''}
    </div>
    <p class="note">${esc(r.cwd)}</p>`,
  )
}

function updateSkills() {
  if (!el('selected-skills')) return
  el('selected-skills').innerHTML = (s.contexts[s.project] || [])
    .map((path) => action('remove-skill', 'x', path.split('/').at(-2), attrs('name', path), 'mini'))
    .join('')
}

async function pickSkills() {
  const project = s.project
  const { paths: names, head } = await api('skills', { project })
  if (project !== s.project) return
  const current = s.contexts[project] || []
  modal(
    t('Project skills', '项目技能'),
    `
    <p class="note">${names.length ? t('Read and select up to three instructions from the last commit. Their text goes to every selected agent.', '从上次提交中选择最多三个技能。所选文本将交给每位执行代理，请先核对内容。') : t('Add a tracked SKILL.md under skills/&lt;name&gt; or an agent-specific skills folder.', '目前没有已提交的项目技能。支持 skills/技能名/SKILL.md，或 .agents、.claude 和 .pi 中的对应目录。')}</p>
    <form class="form" data-form="skills" data-head="${esc(head)}">
      <div class="skill-list">${names.map((path) => `<div class="skill-line"><label><input type="checkbox" name="skill" value="${esc(path)}" ${current.includes(path) ? 'checked' : ''}>${esc(path)}</label>${small('read-skill', 'eye', t('Read', '预览'), attrs('name', path))}</div>`).join('')}</div>
      <pre id="skill-preview"></pre>
      <div class="form-end"><button type="submit" class="btn accent">${t('Done', '完成')}</button></div>
    </form>`,
  )
}

function issueForm() {
  modal(
    t('Import a public issue', '导入公开问题'),
    `<form class="form" data-form="issue">
    <input autofocus required type="url" name="url" aria-label="GitHub Issue URL" placeholder="https://github.com/owner/repo/issues/123">
    <p class="note">${t('The title and body will be added to your draft. Review untrusted text before starting a run.', '将把标题和正文带到草稿中。请检查不可信内容，再手动开始任务。')}</p>
    <div class="form-end"><button type="submit" class="btn accent">${t('Add to draft', '添加到草稿')}</button></div></form>`,
  )
}

async function practiceList() {
  practice = await api('practice')
  modal(
    t('Public tasks', '公开实战题'),
    `
    <p class="note">${t('Recheck saved patches against the original bug without an API key. Or open a task and solve it with your own agent.', '选择「复验」可在本机对比原始代码和实测补丁，无需密钥。想让自己的代理从头试做，选择「自己做」。')}</p>
    <div class="provider-list">
    ${practice
      .map(
        (c) => `<div class="hubitem practice-item">
      <div><strong>${esc(zh ? c.zh : c.title)}</strong><small>${esc(c.repo)} · ${c.instance ? 'SWE-bench Verified' : c.python ? 'Python + pytest' : 'Node.js'}</small></div>
      <a href="https://github.com/${c.repo}/tree/${c.base}" target="_blank" rel="noreferrer" aria-label="${t('Source', '来源')}">${icon('external-link', 15)}</a>
      <div class="practice-actions">${action('replay', 'play', t('Recheck', '复验'), attrs('id', c.id), 'mini primary-play')}${action('import', 'square-pen', t('Solve', '自己做'), attrs('id', c.id), 'mini')}</div></div>`,
      )
      .join('')}
    </div><p class="note">${t('Python cases require a prepared environment on PATH. Historical checks use upstream code.', 'Python 题需要预先准备环境，并将其加入 PATH。验收会执行上游代码。')}
    <a href="${repo}/blob/main/docs/evidence.md" target="_blank" rel="noreferrer">${t('Requirements and results', '环境与实测结果')}</a></p>`,
    '',
    true,
  )
}

const files = reviewFiles(s, api, showError)

async function selectTab(tab) {
  s.tab = tab
  shell.classList.remove('no-review')
  if (narrow()) shell.classList.add('open-review')
  if (tab === 'diff') await refresh()
  else if (s.run) set('review', review(s, s.run))
}

async function openDraft(id) {
  focusProject(id || s.project)
  selectRun(null)
  sessionStorage.setItem('compose', '1')
  await refresh(true)
}
async function pick(id) {
  selectRun(id)
  sessionStorage.removeItem('compose')
  await refresh(true)
}

const dataOf = (f) => Object.fromEntries(new FormData(f))
const onDialog = () => sheet.querySelector('form')

async function handle(button) {
  const { act, id, name, hash, tab, model } = button.dataset
  const r = s.run
  if (act.startsWith('intake-')) return intakeAction(api, button, s)
  switch (act) {
    case 'pace':
      return slowRequests(button)
    case 'append-goal':
      return appendGoal()
    case 'drop-goal':
      return dropGoal()
    case 'report-checks':
      return reportChecks(r)
    case 'documents':
      if (sessionStorage.getItem('report-back'))
        sessionStorage.setItem('return-report', sessionStorage.getItem('report-back'))
      location.href = '/'
      return
    case 'close':
      if (files.leave()) sheet.close()
      return
    case 'toggle-nav':
      if (shell.classList.contains('open-review')) {
        shell.classList.remove('open-review')
        return
      }
      shell.classList.toggle(narrow() ? 'open-nav' : 'hide-nav')
      return
    case 'review':
      shell.classList.toggle(narrow() ? 'open-review' : 'no-review')
      return
    case 'watch': {
      const chosen = s.current
      selectRun(null)
      sessionStorage.removeItem('compose')
      sessionStorage.setItem('watch', '1')
      s.watch = true
      boardStart(s, chosen)
      draw(true)
      el('main').focus()
      return
    }
    case 'watch-open':
      await pick(id)
      if (tab && s.run?.id === id) {
        if (name) s.file = name
        await selectTab(tab)
      }
      return
    case 'watch-side':
      return boardChange(s, Number(button.dataset.side), id)
    case 'theme':
      theme(true)
      return
    case 'language':
      sessionStorage.setItem('workspace-language', zh ? 'en' : 'zh')
      localStorage.setItem('language', zh ? 'en' : 'zh')
      location.reload()
      return
    case 'help':
      return help(s)
    case 'new':
      return openDraft(id)
    case 'select':
      return pick(id)
    case 'search':
      return searchTasks()
    case 'project-toggle':
      if (s.collapsed.has(id)) s.collapsed.delete(id)
      else s.collapsed.add(id)
      set('sidebar', sidebar(s))
      return
    case 'project':
      return projectForm(s.projects.find((p) => p.id === id))
    case 'browse-project':
    case 'inspect': {
      const f = onDialog()
      if (act === 'browse-project') {
        const path = await api('browse-project')
        if (!path || f !== onDialog()) return
        f.elements.root.value = path
      }
      const root = f.elements.root.value
      const p = await api('inspect', { root })
      if (f !== onDialog() || root !== f.elements.root.value) return
      const values = Object.entries(p.suggestion).filter(([k, v]) => v && !f.elements[k].value)
      const area = el('suggestions')
      area.hidden = !values.length
      area.innerHTML =
        `<pre>${esc(values.map(([, v]) => v).join('\n'))}</pre>` +
        action('use-suggestion', 'plus', t('Fill empty fields', '填入空白项'), '', 'subtle')
      f.recommendation = { root, values }
      if (el('inspected'))
        el('inspected').textContent = [
          p.name,
          p.branch,
          p.head.slice(0, 8),
          p.dirty ? t('Local edits excluded', '不含本地改动') : t('Clean', '工作区干净'),
        ]
          .filter(Boolean)
          .join(' · ')
      return
    }
    case 'use-suggestion': {
      const f = onDialog()
      if (f.recommendation?.root !== f.elements.root.value)
        throw new Error(t('Check the folder again', '请重新检查目录'))
      for (const [k, v] of f.recommendation.values) if (!f.elements[k].value) f.elements[k].value = v
      f.querySelector('details').open = true
      el('suggestions').hidden = true
      return
    }
    case 'profiles':
      return profileList(s)
    case 'profile':
    case 'clone-profile':
      return profileForm(
        s.profiles.find((p) => p.id === id),
        act === 'clone-profile',
        s.routeRevision,
      )
    case 'unprofile':
      await api('unprofile', { id })
      await refresh(true)
      return profileList(s)
    case 'models': {
      const form = onDialog()
      const data = dataOf(form)
      const request = (form.catalogRequest = Symbol())
      const result = await api('models', { ...data, magpie: data.kind === 'magpie' })
      if (form !== onDialog() || form.catalogRequest !== request || !el('model-list')) return
      el('model-list').innerHTML = result.map((id) => `<option value="${esc(id)}"></option>`).join('')
      el('model-state').textContent =
        result.length + ' ' + t('models. Type to filter.', '个模型。输入关键词筛选。')
      const field = onDialog().elements.model
      field.focus()
      try {
        field.showPicker?.()
      } catch {}
      return
    }
    case 'hf': {
      hubOpen()
      hubData = await api('hub')
      if (!el('hf-list')) return
      const filter = () => hubList(hubData, el('hf-query').value, el('hf-sort').value)
      el('hf-query').oninput = filter
      el('hf-sort').onchange = filter
      filter()
      return
    }
    case 'use-hf':
      return profileForm({
        name: model.split('/').at(-1).slice(0, 56),
        kind: 'gateway',
        url: 'https://router.huggingface.co/v1',
        key: 'HF_TOKEN',
        model,
      })
    case 'demo': {
      const ids = await api('sample', { zh })
      return pick(ids[1])
    }
    case 'skills':
      return pickSkills()
    case 'issue':
      return issueForm()
    case 'read-skill': {
      const content = await api('skills', { project: s.project, path: name, head: onDialog().dataset.head })
      if (el('skill-preview')) el('skill-preview').textContent = content
      return
    }
    case 'remove-skill':
      s.contexts[s.project] = (s.contexts[s.project] || []).filter((k) => k !== name)
      stashDraft(document.querySelector('form[data-form=start]'))
      return updateSkills()
    case 'practice':
      return practiceList()
    case 'replay': {
      const p = practice.find((c) => c.id === id)
      if (
        !(await confirmAction(
          t('Recheck public code?', '在本机复验开源代码？'),
          p.repo +
            ' · ' +
            p.base.slice(0, 10) +
            '\n\n' +
            t(
              'Arcbolt downloads this revision and runs upstream tests in separate copies. Only proceed if you trust the source. This uses no API key.',
              '将下载此版本并在独立副本里运行上游测试。仅在信任代码来源时继续。复验不会调用模型。',
            ) +
            (p.python
              ? '\n\n' + t('Requires the matching Python environment.', '需要对应的 Python 环境。')
              : ''),
          t('Run checks', '开始复验'),
        ))
      )
        return
      modal(
        t('Preparing the original and saved patches…', '正在准备原始代码和实测补丁…'),
        `<p>${esc(p.repo)} · ${p.base.slice(0, 8)}</p>`,
      )
      const ids = await api('replay', { id, zh })
      return pick(ids[ids.length === 4 ? 2 : 1])
    }
    case 'import': {
      const p = practice.find((c) => c.id === id)
      const existing = s.projects.find((v) => v.practice === id && !v.dirty)
      if (!existing) {
        modal(
          t('Downloading the pinned project…', '正在下载指定版本…'),
          `<p>${esc(p.repo)} · ${p.base.slice(0, 8)}</p><p class="note">${esc(p.goal)}</p>`,
        )
      }
      const project = existing || (await api('import', { id }))
      s.drafts[project.id] = p.goal
      return openDraft(project.id)
    }
    case 'compare':
      return compareTask(r)
    case 'more':
      return more(r)
    case 'tab':
      return selectTab(tab)
    case 'file-diff':
      s.file = name
      if (sheet.open) {
        modal(t('Patch review', '审阅补丁'), patchPreview(r, s.patch, s.file), '', true)
      }
      return selectTab('diff')
    case 'zoom':
      return modal(t('Patch review', '审阅补丁'), patchPreview(r, s.patch, s.file), '', true)
    case 'files':
      return files.browse(r)
    case 'read':
      return files.open(r, button.dataset)
    case 'line-notes':
      return files.all(r)
    case 'add-note':
    case 'resolve-note':
    case 'remove-note':
      return files.change(r, button.dataset)
    case 'save-edit':
      await files.save(r)
      break
    case 'queue':
      return queueForm(s, r)
    case 'dequeue':
      await api('enqueue', { id: r.id, cancel: true })
      break
    case 'edit-brief':
      return editBrief(button.form)
    case 'remember':
      return saveNote(r)
    case 'forget-lesson': {
      const p = button.dataset.project
      await api('forget-lesson', { project: p, note: id })
      button.closest('.saved-note').remove()
      if (!sheet.querySelector('.saved-note')) sheet.querySelector('.brief-group')?.remove()
      toast(t('Project note removed', '已移除项目经验'))
      return refresh()
    }
    case 'prepare-copy':
      await api('prepare-copy', { id: r.id })
      break
    case 'continue':
    case 'check':
      return followForm(
        s,
        r,
        act === 'check',
        act === 'continue' ? await api('handoff-options', { id: r.id }) : null,
      )
    case 'approve':
    case 'decline':
      await api('decision', { request: r.approval.id, allow: act === 'approve' })
      break
    case 'stop':
      await api('stop', { id: r.id })
      break
    case 'patch':
      return download(
        'arcbolt-' + (hash || r.change.hash).slice(0, 10) + '.patch',
        await api('patch', { id: r.id, hash: hash || r.change.hash }),
      )
    case 'report':
      return download(
        'arcbolt-' + r.id.slice(0, 8) + '.json',
        JSON.stringify(await api('report', { id: r.id }), null, 2),
      )
    case 'copy-block': {
      const code = button.closest('.answer-code')?.querySelector('pre code')
      if (code) {
        await navigator.clipboard.writeText(code.textContent)
        toast(t('Code copied', '已复制代码'))
      }
      return
    }
    case 'copy-goal':
    case 'path':
      await navigator.clipboard.writeText(act === 'path' ? r.cwd : r.goal)
      toast(t('Copied', '已复制'))
      return
    case 'fork': {
      await openDraft(r.projectId)
      s.seed = { id: r.id, hash, editOnly: r.editOnly, existingOnly: r.existingOnly }
      s.drafts[r.projectId] = r.goal
      draw(true)
      return
    }
    case 'adopt':
    case 'undo': {
      const apply = act === 'adopt'
      const title = apply
        ? t('Apply these changes?', '采用这些改动？')
        : t('Undo this patch?', '撤回这份补丁？')
      const body =
        (apply
          ? t(
              'These files will change in your original working tree. Nothing will be committed.',
              '以下文件将写入原工作区，不会自动提交。',
            )
          : t(
              'Only unchanged files from this patch can be restored.',
              '仅在相关文件未被继续修改时才会撤回。',
            )) +
        '\n\n' +
        r.root +
        '\n\n' +
        r.change.files.map((f) => f.path).join('\n') +
        '\n\n' +
        r.change.hash.slice(0, 12)
      if (!(await confirmAction(title, body, apply ? t('Apply', '确认采用') : t('Undo', '撤回')))) return
      await api(act, { id: r.id, hash: r.change.hash })
      toast(apply ? t('Applied to the project', '已写入项目') : t('Patch undone', '已撤回'))
      break
    }
    case 'archive':
      await api('archive', { id: r.id })
      sheet.close()
      break
    case 'remove': {
      if (
        !(await confirmAction(
          t('Delete this candidate?', '删除此候选？'),
          t(
            'This deletes its working copy, history and patches. Your original project is kept.',
            '将删除此副本、历史记录和补丁。原项目保留。',
          ) +
            '\n\n' +
            r.cwd,
          t('Delete', '删除'),
          true,
        ))
      )
        return
      await api('remove', { id: r.id })
      return openDraft(r.projectId)
    }
    case 'purge':
    case 'forget': {
      const project = s.projects.find((p) => p.id === id)
      if (
        act === 'purge' &&
        !(await confirmAction(
          t('Clear this exercise?', '清理此练习？'),
          t(
            'Deletes this downloaded exercise, its candidate files, history and patches. Export anything you need first.',
            '将删除这次练习、相关副本、历史记录和补丁。请先导出想保留的改动。',
          ) +
            '\n\n' +
            project.root,
          t('Clear exercise', '清理练习'),
          true,
        ))
      )
        return
      await api(act, { id })
      clearDraft(id)
      if (sheet.open) sheet.close()
      if (s.project === id) return openDraft(s.projects.find((p) => p.id !== id)?.id || '')
      return refresh(true)
    }
  }
  await refresh()
}

async function submit(form) {
  const values = dataOf(form)
  const name = form.dataset.form
  if (name === 'intake') {
    const id = await submitIntake(api, form)
    if (id) return pick(id)
    return
  }
  if (name === 'skills') {
    const selected = new FormData(form).getAll('skill')
    if (selected.length > 3) throw new Error(t('Choose up to three skills.', '最多选择三个技能。'))
    s.contexts[s.project] = selected
    s.revisions[s.project] = form.dataset.head
    stashDraft(document.querySelector('form[data-form=start]'))
    sheet.close()
    return updateSkills()
  }
  if (name === 'issue') {
    const source = await api('issue', { url: values.url })
    const draft = [s.drafts[s.project], source.title, source.url, source.body].filter(Boolean).join('\n\n')
    if (draft.length > 16000)
      throw new Error(t('Draft is too long. Shorten it first.', '草稿过长，请先精简。'))
    s.drafts[s.project] = draft
    sheet.close()
    const input = document.querySelector('textarea[name=goal]')
    input.value = draft
    stashDraft(input.form)
    input.focus()
    return
  }
  if (name === 'project') {
    const p = await api('project', values)
    let draft
    try {
      draft = JSON.parse(sessionStorage.getItem('draft.' + p.id))
    } catch {}
    if (draft && draft.verify === s.projects.find((x) => x.id === p.id)?.verify.join('\n')) {
      draft.verify = p.verify.join('\n')
      try {
        sessionStorage.setItem('draft.' + p.id, JSON.stringify(draft))
      } catch {}
    }
    return openDraft(p.id)
  }
  if (name === 'start') {
    const profiles = new FormData(form).getAll('profiles')
    if (!profiles.length || profiles.length > 4)
      throw new Error(t('Choose one to four agents.', '请选择一至四个执行代理。'))
    const [id] = await api('start', {
      ...values,
      retryHigh: values.retryHigh === 'on',
      existingOnly: values.existingOnly === 'on',
      checkEarly: values.checkEarly === 'on',
      profiles,
      lessons: new FormData(form).getAll('lesson'),
      skills: s.contexts[s.project],
      skillRevision: s.revisions[s.project],
      project: s.project,
      seed: s.seed?.id,
      hash: s.seed?.hash,
    })
    clearDraft(values.project || s.project)
    return pick(id)
  }
  if (name === 'profile') {
    if (['magpie', 'hf', 'gateway', 'cc', 'deepseek'].includes(values.kind)) {
      values.magpie = values.kind === 'magpie'
      values.kind = 'gateway'
      values.sessionOnly = !values.key && (!!values.sessionOnly || values.url.startsWith('https:'))
      values.clearSecret = Boolean(values.key)
    }
    await api('profile', values)
    await refresh(true)
    return profileList(s)
  }
  if (name === 'parallel') {
    await api('parallel', requestValues(form))
    toast(t('Limit saved', '已保存并发限制'))
    sheet.close()
    return
  }
  if (name === 'remember') {
    await api(name, { id: form.dataset.id, hash: form.dataset.hash, text: values.text })
    sheet.close()
    toast(t('Saved. Choose it in your next task.', '已保存。新任务中可勾选这条经验。'))
    return refresh()
  }
  if (name === 'continue') {
    if (await submitBrief(api, form, values)) {
      sheet.close()
      return refresh()
    }
    return
  }
  if (name === 'check' || name === 'enqueue') {
    await api(name, {
      ...values,
      mode: 'build',
      id: form.dataset.id || s.current,
      ...(name === 'check' ? { hash: form.dataset.hash, round: Number(form.dataset.round) } : {}),
    })
    sheet.close()
    return refresh()
  }
}

document.addEventListener('click', async (e) => {
  const button = e.target.closest('button[data-act]')
  if (!button || button.dataset.busy || button.dataset.act === 'confirm') return
  button.dataset.busy = '1'
  const delay = setTimeout(() => {
    button.setAttribute('aria-busy', 'true')
  }, 250)
  try {
    await handle(button)
  } catch (err) {
    if (['import', 'replay'].includes(button.dataset.act)) sheet.close()
    if (button.dataset.act === 'hf' && el('hf-list')) el('hf-list').textContent = err.message
    showError(err)
  } finally {
    clearTimeout(delay)
    delete button.dataset.busy
    button.removeAttribute('aria-busy')
  }
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  if (form.dataset.busy) return
  form.dataset.busy = '1'
  const button = form.querySelector('[type="submit"]')
  if (button) button.disabled = true
  try {
    await submit(form)
  } catch (err) {
    showError(err)
  } finally {
    if (button) button.disabled = false
    delete form.dataset.busy
  }
})
document.addEventListener('change', (e) => {
  const node = e.target
  if (node.name === 'watch-run') return boardChange(s, Number(node.dataset.side), node.value)
  if (node.name === 'tree' && node.form?._intake) treeChanged(node)
  if (node.name === 'project') openDraft(node.value).catch(showError)
  if (
    ['mode', 'profiles', 'fallback', 'rounds', 'verify'].includes(node.name) &&
    node.form?.dataset.form === 'start'
  )
    showBuildMode(node.form)
  if (node.name === 'kind') presetChanged()
  if (node.name !== 'project') stashDraft(node.form)
})
document.addEventListener('input', (e) => {
  if (['rounds', 'verify'].includes(e.target.name) && e.target.form?.dataset.form === 'start')
    showBuildMode(e.target.form)
  if (
    e.target.form?.dataset.form === 'profile' &&
    ['url', 'protocol', 'kind', 'key'].includes(e.target.name)
  ) {
    e.target.form.catalogRequest = null
    el('model-list')?.replaceChildren()
    if (el('model-state')) el('model-state').textContent = ''
  }
  if (e.target.form?.dataset.form === 'profile' && ['url', 'protocol'].includes(e.target.name)) {
    const fields = e.target.form.elements
    fields.key.value = ''
    el('credential-note').textContent = t(
      'Check the new address. Set the appropriate key again.',
      '请核对新地址，重新设置对应的密钥。',
    )
  }
  if (e.target.name === 'root' && el('suggestions')) el('suggestions').hidden = true
  if (e.target.name !== 'project') stashDraft(e.target.form)
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return
  if (e.key === 'Escape' && !sheet.open) shell.classList.remove('open-nav', 'open-review')
  if (!e.ctrlKey && !e.metaKey) return
  if (e.key.toLowerCase() === 'k' && !sheet.open) {
    e.preventDefault()
    searchTasks()
  }
  if (e.key === 'Enter' && e.target.form?.dataset.form) {
    e.preventDefault()
    e.target.form.requestSubmit()
  }
})
setInterval(() => {
  const r = s.run
  if (s.watch) {
    for (const node of document.querySelectorAll('[data-watch-clock]')) {
      const run = s.runs.find((c) => c.id === node.dataset.watchClock)
      if (run && active(run.status)) node.textContent = duration(run)
    }
  }
  if (r && active(r.status)) {
    const node = document.querySelector('[data-clock]')
    if (node) node.textContent = duration(r)
  }
}, 1000)
async function start() {
  try {
    if (!token)
      throw new Error(
        t('Open the full local address printed by the launcher.', '请使用启动窗口中打印的完整本地地址。'),
      )
    await refresh(true)
    if (s.recovered)
      toast(
        t(
          'Could not read settings.json. New settings use settings.recovered.json.',
          '设置损坏，原件已保留。新设置使用 settings.recovered.json。',
        ),
        true,
      )
    else if (s.damaged)
      toast(
        t(
          'Some coding records could not be read. Originals were preserved.',
          '部分编程记录读取失败，原文件已保留。',
        ),
        true,
      )
    listen()
    if (sessionStorage.getItem('open-settings')) {
      sessionStorage.removeItem('open-settings')
      profileList(s)
    }
  } catch (e) {
    el('main').innerHTML =
      `<div class="home"><div class="start-box"><h1>Arcbolt</h1><p>${esc(e.message)}</p></div></div>`
    shell.classList.add('empty', 'hide-nav')
  }
}
start()
