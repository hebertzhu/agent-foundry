import {
  zh,
  t,
  el,
  icon,
  esc,
  attrs,
  active,
  duration,
  changes,
  small,
  action,
  names,
  badge,
  stateIcon,
  repo,
  time,
  tokens,
  tone,
} from './ui.mjs'

export const projectName = (p) => (p?.example ? t('Ticket desk', '退票演示') : p?.name || '')
function totals(c) {
  if (!c) return ''
  return (
    c.passed +
    ' / ' +
    (c.passed + c.failed) +
    t(' passed', ' 通过') +
    (c.skipped ? ' · ' + c.skipped + t(' skipped', ' 跳过') : '')
  )
}
const idOf = (r) => attrs('id', r.id)
const clock = (at) =>
  new Date(at).toLocaleTimeString(zh ? 'zh-CN' : 'en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
const count = (r) => r.change?.files?.length ?? r.change?.count ?? 0

function item(r, selected) {
  return `<button type="button" class="thread ${selected ? 'selected' : ''}" data-act="select" ${idOf(r)}>
    ${stateIcon(r.status, 14)}<span class="cut">${esc(r.replay ? r.agent + ' · ' + r.title : r.sample ? r.agent : r.title)}</span>${r.lane > 1 ? `<b>${r.lane}</b>` : ''}</button>`
}

export function sidebar(s) {
  const projects = s.projects
    .map((p) => {
      const tasks = s.runs.filter((r) => r.projectId === p.id)
      const expanded = !s.collapsed.has(p.id)
      return `<section class="project">
      <div class="project-nav">
        <button type="button" data-act="project-toggle" ${idOf(p)} aria-expanded="${expanded}">
          ${icon(expanded ? 'folder-open' : 'folder', 16)}<span class="cut">${esc(projectName(p))}</span>
        </button>
        ${small('project', 'settings-2', t('Project settings', '项目设置'), idOf(p))}
        ${small('new', 'plus', t('New task', '新建任务'), idOf(p))}
      </div>
      ${expanded ? (tasks.length ? tasks.map((r) => item(r, s.current === r.id)).join('') : `<button type="button" class="thread muted" data-act="new" ${idOf(p)}>${icon('plus', 14)}${t('Start a task', '开始任务')}</button>`) : ''}
    </section>`
    })
    .join('')
  return `<div class="brand"><img src="mark.svg" alt="" width="28" height="28">Arcbolt${small('toggle-nav', 'panel-left', t('Close sidebar', '收起侧栏'))}</div>
    <div class="nav-buttons">
      ${action('documents', 'arrow-left', t('File workspace', '文件工作台'), '', 'nav-search')}
      ${action('new', 'square-pen', t('New task', '新建任务'), '', 'nav-new')}
      ${action('search', 'search', t('Find tasks', '查找任务'), '', 'nav-search')}
    </div>
    <div class="rail-title">${t('Projects', '项目')}${small('project', 'folder-plus', t('Add Git project', '添加 Git 项目'))}</div>
    <div class="rail-body" data-scroll="rail">${projects || action('project', 'plus', t('Add project', '添加项目'), '', 'subtle')}</div>
    <div class="rail-footer">
      ${action('profiles', 'sliders-horizontal', t('Agents & models', '代理与模型'), '', 'nav-link')}
      ${action('practice', 'library', t('Public tasks', '公开实战题'), '', 'nav-link')}
      ${action('demo', 'ticket', t('Try the example', '运行示例'), '', 'nav-link')}
      <div class="foot">${icon('hard-drive', 15)} <span class="cut">${t('Local workspace', '本地工作区')}</span>
      ${small('language', 'languages', t('简体中文', 'English'))}${small('help', 'circle-help', t('Help & shortcuts', '帮助与快捷键'))}</div>
    </div>`
}

export function topbar(s, r) {
  const p = s.projects.find((p) => p.id === (r?.projectId || s.project))
  return `<div class="flex">
      ${small('toggle-nav', 'panel-left', t('Toggle sidebar', '切换侧栏'), '', 'nav-toggle')}
      <span class="crumb cut">${esc(projectName(p) || t('Workspace', '工作区'))}</span>
      ${icon('chevron-right', 14)}
      <span class="cut">${r ? esc(r.title) : t('New task', '新建任务')}</span>
    </div>
    <div class="tools"><span class="live"><i class="dot"></i>${t('Local', '本机')}</span>
      ${
        r
          ? small('compare', 'git-compare', t('Compare candidates', '对比方案')) +
            small('more', 'ellipsis', t('Task actions', '任务操作')) +
            small('review', 'panel-right', t('Review pane', '审阅面板'))
          : small('profiles', 'sliders-horizontal', t('Agents & models', '代理与模型'))
      }
    </div>`
}

export function welcome(s) {
  return `<div class="home"><div class="start-box">
    <img class="big-mark" src="mark.svg" width="49" height="49" alt="">
    <h1>${t('What would you like to build?', '想让 AI 帮你做什么？')}</h1>
    <p>${t('Pick a Git project. Give agents a goal, compare their changes and apply the one that passes your checks.', '选一个 Git 项目，让多个代理试做。验收后再采用。')}</p>
    ${sessionStorage.getItem('pending-goal') ? `<p class="task-transfer">${t('Your request is ready. Choose a project to use it.', '已收到任务草稿，添加项目后可继续编辑。')}</p>` : ''}
    ${!s.git ? `<p class="bad">${t('Git is required. Install Git and restart Arcbolt.', '需要 Git，请安装后重启。')}</p>` : ''}
    <div class="welcome-actions">${action('project', 'folder-plus', t('Add Git project', '添加 Git 项目'), '', 'accent')}
    ${action('demo', 'play', t('Run a guided example', '运行免密钥示例'))}</div>
    <div class="home-try">${action('practice', 'library', t('Try a real open-source issue', '试一道真实的开源问题'), '', 'subtle')}</div>
    <div class="how">
      <div>${icon('git-fork')}<div><strong>${t('Separate copies', '每份方案独立试做')}</strong><p>${t('Each agent starts at your last commit. Local edits stay in place.', '从最近一次提交开始，当前项目里的本地修改保留在原处。')}</p></div></div>
      <div>${icon('list-checks')}<div><strong>${t('A check you choose', '用自己的测试验收')}</strong><p>${t('Failed checks return to the agent for another pass. You set the limit.', '把失败原因发回代理继续修，最多修几轮由你决定。')}</p></div></div>
      <div>${icon('undo-2')}<div><strong>${t('Review before applying', '确认后才写回')}</strong><p>${t('Inspect the exact patch, export it or apply it with an undo option.', '可逐行查看、导出补丁，也可以采用后撤回。')}</p></div></div>
    </div>
  </div></div>`
}

function lanes(s, r) {
  const group = s.runs.filter((k) => k.group === r.group).sort((a, b) => a.lane - b.lane)
  if (group.length < 2) return ''
  return `<div class="lanes" data-count="${group.length}">${group
    .map(
      (
        x,
      ) => `<button type="button" class="lane ${x.id === r.id ? 'current' : ''}" data-act="select" ${idOf(x)}>
    <span>${x.sample ? '' : `<b class="lane-tag">${String.fromCharCode(x.lane + 64)}</b>`}${esc(x.agent)}</span>
    ${badge(x.status)}${x.counts ? `<small>${totals(x.counts)}</small>` : ''}
  </button>`,
    )
    .join('')}</div>`
}

function ticket(r) {
  if (!r.sample) return ''
  const chosen = r.status === 'applied'
  return `<div class="ticket ${chosen ? 'claimed' : ''}">
    <div class="ticket-art">${icon('audio-lines', 25)}<strong>WAVE <i>LIVE</i></strong></div>
    <div class="passenger"><small>${t('Ticket holder', '持票人')}</small><b>${chosen ? t('Mia', '小米') : t('Lin', '小林')}</b></div>
    <div class="passenger"><small>${t('Waitlist', '候补名单')}</small><b>${chosen ? t('Noah', '阿诺') : t('Mia · Mia · Noah', '小米 · 小米 · 阿诺')}</b></div>
    <div class="stub"><small>${t('Seat', '座位')}</small><b>A12</b></div>
  </div>`
}

export function task(s, r) {
  const total = count(r),
    busy = active(r.status)
  const sections = []
  const events = r.events.filter((e) =>
    ['message', 'user', 'retry', 'handoff', 'error', 'plan', 'permission', 'stop'].includes(e.type),
  )
  const byType = {
    retry: t('Check failed · trying again', '验收失败，继续修复'),
    handoff: t('Changing agent', '切换代理'),
    user: t('You', '你'),
    error: t('Stopped', '执行中断'),
    plan: t('Plan', '计划'),
    permission: t('Permission', '授权'),
    stop: t('Limit reached', '达到限制'),
  }
  for (const e of events.slice(-12)) {
    const msg = e.type === 'message'
    let text = e.text
    if (r.sample && e.type === 'retry')
      text =
        r.sample.id === 'sample-a'
          ? t(
              'The seat is free, but the first fan never received a ticket.',
              '座位空了，排在第一位的观众却没拿到票。',
            )
          : t('Mia got the ticket but is still in the queue.', '小米已经拿到了票，却还在候补名单里。')
    const actor = r.events.findLast((x) => x.type === 'agent' && x.at <= e.at)?.text || r.agent
    const meta = msg ? actor : byType[e.type]
    sections.push(`<article class="entry ${msg ? 'reply' : e.type}">
      <div class="entry-head">${icon(msg ? 'bot' : e.type === 'user' ? 'user-round' : e.type === 'retry' ? 'refresh-cw' : 'activity', 16)}
        <strong>${esc(meta)}</strong><time>${clock(e.at)}</time></div>
      <div class="message">${esc(text)}</div></article>`)
  }
  const progress = r.events.at(-1)
  const latest =
    busy && r.status !== 'waiting'
      ? `<div class="progress">
    ${stateIcon(r.status, 16)}<span class="cut">${esc(r.draft || (progress?.type === 'tool' ? progress.text : names[r.status]))}</span></div>`
      : ''
  const decision = r.approval
    ? `<div class="approval"><h3>${t('Allow this tool once?', '仅本次允许此工具？')}</h3><pre>${esc(r.approval.title)}</pre>
    ${action('decline', 'x', t('Decline', '拒绝'))} ${action('approve', 'check', t('Allow once', '允许一次'), '', 'accent')}</div>`
    : ''
  const pending = r.next
    ? `<div class="progress queued">${icon('message-square-plus')}<span class="cut">${esc(r.next.name)} · ${esc(r.next.note)}</span>${small('dequeue', 'x', t('Remove queued message', '取消排队消息'))}</div>`
    : ''
  const result = busy
    ? ''
    : `<div class="result">
    <div class="result-row">${badge(r.status)}${total ? `<button class="link" data-act="tab" data-tab="diff">${total} ${t('files changed', '个文件改动')} ${changes(r.change)}</button>` : ''}
    <span class="meta">${duration(r)}</span></div>
    ${r.warning ? `<p class="notice">${t('Agent stopped early.', '代理提前停止。')} ${esc(r.warning)}</p>` : ''}
    ${r.error && r.status !== 'error' ? `<pre class="failure">${esc(r.sample ? t('The next fan still has no ticket. Try the verified option.', '第一位观众没有拿到票。请试试已通过验收的方案。') : r.error.slice(-1000))}</pre>` : ''}
    ${r.status === 'passed' ? `<p>${r.sample ? t('Apply the verified change to the example. The ticket will go to Mia.', '采用通过验证的方案，小米就能补位。改动只影响示例。') : t('All selected checks passed. Review the patch before applying it.', '所选检查全部通过。请先审阅补丁，再决定是否采用。')}</p>` : ''}
    ${r.status === 'unverified' ? `<p>${t('Set a check before applying. Export is available now.', '采用前请设置检查命令。也可直接导出补丁。')}</p>` : ''}
    ${r.status === 'applied' ? `<p>${t('Applied to your working tree. The changes are unstaged.', '已写入原项目工作区，尚未暂存和提交。')}</p>` : ''}
  </div>`
  return `<div class="session" data-scroll="session-${r.id}"><div class="session-inner">
    <div class="kicker">${icon('git-branch', 14)}${esc(r.branch || 'HEAD')}<span>·</span><code>${esc(r.base.slice(0, 8))}</code>
      <span>·</span>${r.replay ? t('Patch replay · no live AI', '补丁复验 · 未调用模型') : r.sample ? t('Scripted example', '预设方案演示') : r.mode === 'plan' ? t('Plan', '制定计划') : t('Implementation', '执行任务')}
    </div>
    <h1>${esc(r.title)}</h1>
    ${r.goal !== r.title ? `<p class="goal">${esc(r.goal)}</p>` : ''}
    ${r.replay ? `<p class="notice">${t('Rechecking saved patches in local copies. Each result comes from the tests running now. No model calls.', '在本地副本中重新运行检查。下方显示这次复验的实际结果，全程不会调用模型。')}</p>` : ''}
    ${ticket(r)}${lanes(s, r)}
    <div class="timeline">${sections.join('')}${latest}${decision}${pending}${result}</div>
  </div></div>`
}

export function toolbar(r) {
  const busy = active(r.status)
  const canApply = r.status === 'passed' && r.change?.files.length && r.change.hash === r.verified
  const base =
    r.status === 'applied'
      ? action('undo', 'undo-2', t('Undo application', '撤回改动'), '', 'accent')
      : canApply
        ? action('adopt', 'git-merge', t('Apply patch', '采用方案'), '', 'accent')
        : !busy && r.mode !== 'plan'
          ? action('check', 'list-checks', t('Run checks', '运行验收'))
          : ''
  return `<div class="task-actions">
    <div class="flex">
      ${
        busy
          ? action('stop', 'square', t('Stop', '停止'), '', 'danger') +
            (!r.sample && r.action !== 'verify' && r.status !== 'stopping'
              ? action(
                  'queue',
                  'message-square-plus',
                  r.next ? t('Edit next', '编辑下一条') : t('Queue follow-up', '追加要求'),
                )
              : '')
          : r.appliedHash
            ? ''
            : r.sample
              ? action('compare', 'git-compare', t('Compare', '对比方案'))
              : action(
                  'continue',
                  'message-square-plus',
                  r.mode === 'plan'
                    ? t('Implement plan', '开始实施')
                    : t('Continue or hand off', '继续或接力'),
                  '',
                  canApply ? '' : 'accent',
                )
      }
      ${!busy && !r.sample && !r.appliedHash && canApply ? small('check', 'refresh-cw', t('Recheck', '重新验收')) : ''}
    </div>
    <div class="flex">${!busy && count(r) ? small('patch', 'download', t('Export patch', '导出补丁')) : ''}${base}</div>
  </div>`
}

export function diffLines(patch, path) {
  if (!patch) return ''
  const lines = patch.split('\n')
  let before = 0,
    after = 0
  const markup = []
  let body = false,
    clipped = false
  for (const line of lines.slice(0, 2500)) {
    const header = line.match(/^@@ -(\d+).*?\+(\d+)/)
    if (header) {
      body = true
      before = Number(header[1])
      after = Number(header[2])
    }
    if (!line || (!body && /^(diff --git |index |--- |\+\+\+ )/.test(line))) continue
    if (line.length > 1500) clipped = true
    const add = line.startsWith('+'),
      del = line.startsWith('-')
    const no = header ? '' : del ? before : after
    const number =
      !header && !del && path && after > 0 && line[0] !== '\\'
        ? `<button type="button" data-act="read" ${attrs('name', path)} data-line="${after}" aria-label="${t('Review line ', '审阅第 ') + after + t('', ' 行')}">${after}</button>`
        : no
    markup.push(
      `<div class="code-line ${header ? 'hunk' : add ? 'add' : del ? 'del' : ''}"><span>${number}</span>${esc(line.slice(0, 1500))}</div>`,
    )
    if (!header) {
      if (!add) before++
      if (!del) after++
    }
  }
  return (
    `<div class="diff-code" data-scroll="diff" tabindex="0" role="region" aria-label="${t('Patch', '补丁内容')}">${markup.join('')}</div>` +
    (lines.length > 2500 || clipped
      ? t('Preview truncated. Download the patch for all lines.', '预览已截断。下载补丁查看完整内容。')
      : '')
  )
}

export function patchPreview(r, patch, path) {
  const f = r.change?.files || []
  if (!f.length)
    return `<div class="blank">${icon('file-diff', 25)}${t('Changes appear here after a turn.', '每轮结束后在这里查看变更。')}</div>`
  const index = Math.max(
    0,
    f.findIndex((v) => v.path === path),
  )
  const parts = patch?.split(/^diff --git /m).slice(1)
  const focus = f[index]
  return `<div class="list-files">${f.map((x, i) => `<button type="button" class="file-row ${i === index ? 'current' : ''}" data-act="file-diff" ${attrs('name', x.path)}>${icon('file-code', 15)}<span class="cut" title="${esc(x.path)}">${esc(x.path)}</span>${changes(x)}</button>`).join('')}</div>
    <div class="diff-top"><b class="cut">${esc(focus.path)}</b>${focus.binary ? '' : small('read', 'message-square-plus', t('Open file and comment', '打开文件并批注'), attrs('name', focus.path))}${small('zoom', 'maximize-2', t('Expand', '放大'))}</div>
    ${focus.binary ? t('Binary file', '二进制文件') : parts ? diffLines('diff --git ' + (parts[index] || ''), focus.path) : t('Loading…', '加载中…')}`
}

const eventLabels = {
  agent: t('Agent', '执行代理'),
  message: t('Reply', '回复'),
  tool: t('Tool', '工具'),
  edit: t('Edit', '修改'),
  check: t('Check', '验收'),
  setup: t('Setup', '准备'),
  passed: t('Pass', '通过'),
  failed: t('Fail', '失败'),
  retry: t('Retry', '重试'),
  error: t('Error', '出错'),
  adopt: t('Applied', '采用'),
  undo: t('Undo', '撤回'),
  notice: t('Notice', '提示'),
  user: t('You', '你'),
  handoff: t('Handoff', '接力'),
  permission: t('Permission', '授权'),
  plan: t('Plan', '计划'),
  stop: t('Stop', '停止'),
  warning: t('Notice', '提示'),
}
function checks(r) {
  const entries = [...r.checks].reverse()
  const checkpoint = r.history.filter((h) => h.hash && !h.hash.startsWith('e3b0c44298fc1c149afbf4c8996fb924'))
  return `<div class="check-content">
    <div class="review-summary">
      <div>${t('Current agent', '当前代理')}<b>${esc(r.agent)}</b></div>
      <div>${t('Round', '执行轮次')}<b>${r.round || '—'}</b></div>
      <div>${t('Active time', '执行用时')}<b data-clock>${duration(r)}</b></div>
      ${
        r.usage.input || r.usage.output
          ? `<div>${t('Input / output tokens', '输入 / 输出 tokens')}<b>${tokens(r.usage.input)} / ${tokens(r.usage.output)}</b></div>
        <div>${t('Cached reads', '缓存读取')}<b>${tokens(r.usage.cached)}</b></div>`
          : ''
      }
    </div>
    <div class="review-title">${t('Verification', '验收记录')}${!active(r.status) && r.mode !== 'plan' && !r.appliedHash ? small('check', 'play', t('Run checks', '运行验收')) : ''}</div>
    ${
      entries.length
        ? entries
            .map((v, i) => {
              const sample = r.sample && v.kind === 'check'
              const lines = sample ? v.output.split(/\r?\n/).filter((l) => /^(PASS|FAIL)/.test(l)) : []
              return `<details class="check-record" id="check-${r.id}-${entries.length - i}" ${i === 0 ? 'open' : ''}>
        <summary>${stateIcon(v.code ? 'failed' : 'passed')}<div><b>${v.kind === 'setup' ? t('Setup', '准备') : t('Round ', '第 ') + v.round + t('', ' 轮')}</b><span class="cut" title="${esc(v.command)}">${v.counts ? totals(v.counts) : esc(v.command)}</span></div><span>${time(v.duration)}</span>${icon('chevron-down', 14)}</summary>
        ${sample ? lines.map((l, j) => `<div class="case">${stateIcon(l.startsWith('PASS') ? 'passed' : 'failed')}${esc([t('First fan gets the ticket', '队首观众拿到票'), t('No duplicate entries', '每人只能排一次'), t('Empty line releases the seat', '无人候补时释放座位')][j])}</div>`).join('') : `<pre>${esc(v.output || 'exit ' + v.code)}</pre>`}
      </details>`
            })
            .join('')
        : `<p class="note">${r.verify.length ? esc(r.verify.join('\n')) : t('No verification configured.', '尚未配置验收命令。')}</p>`
    }
    ${!active(r.status) && entries.length ? action('report-checks', 'file-text', t('Add checks to report', '将验收记录加入成果'), '', 'subtle') : ''}
    ${
      checkpoint.length
        ? `<div class="review-title">${t('Checkpoints', '历史补丁')}</div>
      ${checkpoint
        .slice()
        .reverse()
        .map(
          (h) => `<div class="checkpoint">
        ${stateIcon(h.status)}<span class="cut">${t('Round ', '第 ')}${h.round}${t('', ' 轮')} · ${esc(h.agent)}</span>
        ${!r.sample ? small('fork', 'git-fork', t('Start from this version', '从此版本新建任务'), attrs('hash', h.hash)) : ''}
        ${small('patch', 'download', t('Download this version', '下载此版本'), attrs('hash', h.hash))}
      </div>`,
        )
        .join('')}`
        : ''
    }
    ${r.change?.files.length ? `<div class="review-title">${t('Changed files', '变更文件')}${changes(r.change)}</div>${r.change.files.map((x) => `<button type="button" class="file-row" data-act="file-diff" ${attrs('name', x.path)}>${icon('file-diff', 15)}<span class="cut">${esc(x.path)}</span>${icon('chevron-right', 14)}</button>`).join('')}` : ''}
  </div>`
}

export function review(s, r) {
  let body
  if (s.tab === 'diff') body = patchPreview(r, s.patch, s.file)
  else if (s.tab === 'events')
    body = `<div class="event-log">${[...r.events]
      .reverse()
      .map(
        (e) =>
          `<div><span><b>${esc(eventLabels[e.type] || e.type)}</b>${clock(e.at)}</span><pre>${esc(e.text)}</pre></div>`,
      )
      .join('')}</div>`
  else body = checks(r)
  return `<div class="review-tabs">
    ${[
      ['checks', t('Checks', '验收')],
      ['diff', t('Diff', '差异')],
      ['events', t('Activity', '动态')],
    ]
      .map(([key, label]) =>
        action('tab', '', label, attrs('tab', key), 'tab ' + (s.tab === key ? 'current' : '')),
      )
      .join('')}
    ${small('files', 'file-search', t('Find in files', '查找文件或内容'), '', 'file-browser')}
    ${small('line-notes', 'message-square', t('Review notes', '审阅批注') + (r.lineNotes?.length ? ' · ' + r.lineNotes.length : ''), '', r.lineNotes?.some((n) => !n.resolved) ? 'hot' : '')}
    ${small('review', 'x', t('Close panel', '关闭面板'), '', 'close-panel')}
  </div><div class="review-body" data-scroll="review-${s.tab}-${r.id}">${body}</div>`
}

export function comparison(s, r) {
  return `<p class="note">${t('Same goal and base commit. Verify the diff before using the result.', '同一个目标，同一个起始版本。采用前请查看差异。')}</p>
  <div class="comparison" data-count="${s.runs.filter((x) => x.group === r.group).length}">${s.runs
    .filter((v) => v.group === r.group)
    .sort((a, b) => a.lane - b.lane)
    .map(
      (v) =>
        `<button type="button" class="compare-option" data-act="select" ${idOf(v)}>
      <div><strong>${esc(v.agent)}</strong>${badge(v.status)}</div>
      ${v.counts ? `<div>${t('Checks', '验收')}<b>${totals(v.counts)}</b></div>` : ''}
      <div>${t('Changed files', '改动文件')}<b>${count(v)} ${changes(v.change)}</b></div>
      <div>${t('Rounds', '执行轮次')}<b>${v.round || '—'}</b></div>
      <div>${t('Active time', '执行用时')}<b>${duration(v)}</b></div>
      ${!v.replay && !v.sample ? `<div>${t('Output tokens', '输出 tokens')}<b>${tokens(v.usage.output) || '—'}</b></div>` : ''}
      <strong class="open-line">${t('Inspect', '查看方案')} ${icon('arrow-right', 15)}</strong>
    </button>`,
    )
    .join('')}</div>`
}
