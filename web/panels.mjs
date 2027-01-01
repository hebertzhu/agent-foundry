import { costLine, runMeter, measurementList } from './project-board.mjs'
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
  projectName,
} from './ui.mjs'

export { projectName }
function totals(c) {
  if (!c) return ''
  if (!(c.passed + c.failed))
    return t('No tests ran', '未实际执行测试') + (c.skipped ? ' · ' + c.skipped + t(' skipped', ' 跳过') : '')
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

function item(r, selected, shared = false) {
  const name = shared || r.sample ? r.agent : r.replay ? r.agent + ' · ' + r.title : r.title
  const tag = shared && !r.sample ? String.fromCharCode(64 + r.lane) : ''
  const description = [r.title, tag, r.agent, names[r.status]].filter(Boolean).join(' · ')
  return `<button type="button" class="thread ${selected ? 'selected' : ''}" data-act="select" ${idOf(r)}
    aria-label="${esc(description)}" title="${esc(description)}" ${selected ? 'aria-current="true"' : ''}>
    ${stateIcon(r.status, 14)}<span class="cut">${esc(name)}</span>${tag ? `<b>${tag}</b>` : ''}</button>`
}

function threads(tasks, current) {
  const groups = new Map()
  for (const r of tasks) {
    const key = r.group || r.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(r)
  }
  return [...groups.values()]
    .map((rows) => {
      const shared =
        rows.length > 1 && rows.every((x) => x.title === rows[0].title && x.base === rows[0].base)
      if (!shared) return rows.map((r) => item(r, current === r.id)).join('')
      const name = esc(rows[0].title)
      return `<div role="group" aria-label="${name}" class="run-group"><span class="cut" title="${name}">${name}</span>${rows
        .sort((a, b) => a.lane - b.lane)
        .map((r) => item(r, current === r.id, true))
        .join('')}</div>`
    })
    .join('')
}

function taskRequest(r) {
  if (r.goal === r.title) return ''
  const text = `<p class="goal">${esc(r.goal)}</p>`
  if (r.goal.length <= 280 && r.goal.split('\n').length <= 4) return text
  return `<details class="task-request" id="request-${esc(r.id)}"><summary>${t('Full request', '完整需求')} ${icon('chevron-down', 15)}</summary>${text}</details>`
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
      ${expanded ? (tasks.length ? threads(tasks, s.current) : `<button type="button" class="thread muted" data-act="new" ${idOf(p)}>${icon('plus', 14)}${t('Start a task', '开始任务')}</button>`) : ''}
    </section>`
    })
    .join('')
  return `<div class="brand"><img src="mark.svg" alt="" width="28" height="28">Arcbolt${small('toggle-nav', 'panel-left', t('Close sidebar', '收起侧栏'))}</div>
    <div class="nav-buttons">
      ${action('documents', 'arrow-left', t('File workspace', '文件工作台'), '', 'nav-link')}
      ${action('watch', 'panels-top-left', t('Project overview', '项目总览'), s.watch ? 'aria-current="page"' : '', 'nav-link task-board-link')}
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
      ${small('theme', 'contrast', t('Switch theme', '切换主题'))}${small('language', 'languages', t('简体中文', 'English'))}${small('help', 'circle-help', t('Help & shortcuts', '帮助与快捷键'))}</div>
    </div>`
}

export function topbar(s, r) {
  const p = s.projects.find((p) => p.id === (r?.projectId || s.project))
  return `<div class="flex">
      ${small('toggle-nav', 'panel-left', t('Toggle sidebar', '切换侧栏'), '', 'nav-toggle')}
      <span class="crumb cut">${s.watch ? 'Arcbolt' : esc(projectName(p) || t('Workspace', '工作区'))}</span>
      ${icon('chevron-right', 14)}
      <span class="cut">${s.watch ? t('Project overview', '项目总览') : r ? esc(r.title) : t('New task', '新建任务')}</span>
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
    ${sessionStorage.getItem('pending-goal') ? `<div class="task-transfer"><p>${t('Your request is ready. Choose a project to use it.', '已收到任务草稿，添加项目后可继续编辑。')}</p><pre>${esc(sessionStorage.getItem('pending-goal'))}</pre></div>` : ''}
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

// A failed mid-round check remains in the log, never in the final totals.
export function finalChecks(r) {
  const verifiedEarly =
    r.earlyResult?.status === 'passed' && r.earlyResult.hash === r.verified && r.verified === r.change?.hash
  return r.checks.filter((c) => c.kind === 'check' && c.round === r.round && (!c.early || verifiedEarly))
}

function verdict(s, r) {
  if (active(r.status) || r.sample) return ''
  const siblings = s.runs.filter((x) => x.group === r.group && x.base === r.base && x.id !== r.id)
  const other = siblings.find((x) => x.status === 'passed' && x.change?.count && x.verified === x.change.hash)
  const elsewhere = s.runs.find((x) => x.id !== r.id && x.projectId === r.projectId && x.appliedHash)
  const checks = finalChecks(r)
  const latest = checks.at(-1)
  const passed = checks.filter((c) => !c.code && !c.rejection).length
  const failed = (r.error || '') + ' ' + (r.warning || '')
  const accepted = r.status === 'passed' && r.verified === r.change?.hash
  let message =
    {
      passed: elsewhere
        ? t(
            'Another patch is in the project. Commit or undo it before using this one.',
            '原项目已有一份改动。先提交或撤回，再决定是否采用这份。',
          )
        : t(
            'Checks passed. Review the diff before applying.',
            '验收通过。先审阅差异，再决定是否写入原项目。',
          ),
      unchanged: r.verified
        ? t(
            'The existing files passed. There is no patch to apply.',
            '现有文件通过了验收，没有新补丁可采用。',
          )
        : t(
            'No files changed. Check the goal or add an example before retrying.',
            '文件没有变化。请核对目标或补充例子后再继续。',
          ),
      unverified: t(
        'Run your checks on this version before applying it.',
        '这份改动还没有有效的验收结果。先运行验收。',
      ),
      stopped: t(
        'Stopped. Inspect any partial work before continuing.',
        '已停止。继续前可检查副本里的改动。',
      ),
      failed: t(
        'The checks failed. Review the failing step or hand it off.',
        '验收未通过。可查看出错步骤，或交给下一位继续修。',
      ),
      planned: t(
        'The plan is ready. Choose what to carry into implementation.',
        '计划已就绪。选择要带到实施阶段的内容。',
      ),
      error: t(
        'The run ended early. Review the issue and continue from this copy.',
        '执行提前结束。查看原因后可以从这份副本继续。',
      ),
      interrupted: t(
        'The last run was interrupted. Recheck partial work before resuming.',
        '上次执行中断。可先检查已保留的改动，再决定是否继续。',
      ),
      applied: t(
        'The change is in your project. You can undo it until the project changes.',
        '已写入原项目。原项目未发生其他变化时可以撤回。',
      ),
      archived: t('Archived after a project commit.', '原项目提交后已归档。'),
    }[r.status] || ''
  if (!r.prepared)
    message = t(
      'The copy is not ready. Run setup again without sending anything to a model.',
      '副本还未准备好。先重新准备，这一步不发送模型请求。',
    )
  else if (!accepted && !r.appliedHash) {
    if (/output limit|token limit/i.test(failed))
      message = t(
        'The model ran out of output. Increase the output limit, narrow the task or switch models.',
        '模型用完了输出额度。可以提高输出上限、缩小任务范围，或换个模型接手。',
      )
    if (/Three failed edit turns/i.test(failed))
      message = t(
        'Three edit attempts made no progress. Check the current file, then hand off a small, unique excerpt.',
        '连续三轮都没能写入。请核对当前文件，选一段能唯一定位的内容再接力。',
      )
    if (/Verification changed the patch/.test(failed))
      message = t(
        'A check rewrote the files. Inspect those changes and run it again.',
        '验收命令修改了文件。请核对生成的改动并重新验收。',
      )
    if (/Protected file|Outside allowed edits|Changes outside|Existing files only/.test(failed))
      message = t(
        'The patch went beyond the allowed files. Fix the scope before retrying.',
        '改动超出了允许的文件范围。请先处理这些改动。',
      )
  }
  if (!r.round && r.baseline?.status === 'passed' && r.status === 'unchanged')
    message = t(
      'All checks already passed on the original. No agent ran. Refine the failing case before retrying.',
      '原版就通过了全部验收，未调用代理。请补充能复现问题的用例再试。',
    )
  if (!r.round && r.baseline?.status === 'error')
    message = t(
      'Could not check the original. Inspect setup and test output. No agent ran.',
      '未能验收原版，未调用代理。请检查准备步骤和验收输出。',
    )
  const blocked =
    latest?.rejection || (!r.round && r.checks.findLast((c) => c.kind === 'baseline')?.rejection)
  if (blocked)
    message =
      blocked === 'no-tests'
        ? t(
            'No tests ran. Check the test location, filters and skips.',
            '未实际执行测试。请核对用例路径、筛选和跳过条件。',
          )
        : blocked === 'failed-tests'
          ? t(
              'The command exited successfully but reported failed tests.',
              '命令正常退出，报告中仍有失败项。',
            )
          : t(
              'Check the test counts. Some or all results from the original are missing.',
              '请检查用例数量。原版的测试在本轮部分或全部缺失。',
            )
  const switched = r.history.findLast((h) => h.handoff)?.handoff
  const earlier =
    latest?.counts &&
    latest.command &&
    r.checks.find(
      (c) =>
        (c.kind === 'check' || (c.kind === 'baseline' && !r.baseline?.changed)) &&
        c.command === latest.command &&
        c.counts &&
        !c.early &&
        c.round < latest.round &&
        (c.code !== 0 || c.rejection),
    )
  const retry = earlier
    ? (earlier.kind === 'baseline'
        ? t('Original', '原版')
        : t('Round ' + earlier.round, '第 ' + earlier.round + ' 轮')) +
      ' · ' +
      totals(earlier.counts) +
      ' → '
    : ''
  const summary = latest?.counts
    ? totals(latest.counts)
    : latest?.code
      ? t('Failed command · ', '失败命令 · ') + latest.command
      : passed
        ? t(passed + ' checks passed', passed + ' 条验收命令通过')
        : ''
  return `<div class="verdict">
 <div><strong>${esc(message)}</strong>
 ${summary ? `<small>${esc(retry + summary)} · ${t('Round ', '第 ')}${r.round}${t('', ' 轮')}</small>` : ''}
 ${latest?.comparison?.regressed.length ? `<small>${t('Previously passing cases now failing', '原版通过、本轮失败的用例')} · ${latest.comparison.regressed.length}</small>` : ''}
 ${switched ? `<small>${t('Handoff', '最近接力')} · ${esc(switched.from)} → ${esc(switched.to)}${switched.excerpts ? ' · ' + switched.excerpts + ' ' + t('excerpts', '段摘录') : ''}${switched.notes ? ' · ' + switched.notes + ' ' + t('notes', '条批注') : ''}</small>` : ''}</div>
 ${!accepted && !r.appliedHash && other ? action('select', 'arrow-right', t('Review verified ', '查看已通过的方案 ') + String.fromCharCode(64 + other.lane), idOf(other), 'subtle') : ''}
 ${(accepted || r.status === 'applied') && !r.replay ? action('remember', 'plus', t('Keep a project note', '保存项目经验'), '', 'subtle') : ''}
 </div>`
}

// Format code and copy it as text only. Model output never supplies markup,
// URLs, attributes or commands to this viewer.
export function answerText(text) {
  const pieces = []
  const inline = (line) =>
    line
      .split(/(\x60[^\x60\r\n]{1,500}\x60|\*\*[^*\r\n]{1,500}\*\*)/g)
      .map((part, i) => {
        if (!(i % 2)) return esc(part)
        return part[0] === '*'
          ? '<strong>' + esc(part.slice(2, -2)) + '</strong>'
          : '<code>' + esc(part.slice(1, -1)) + '</code>'
      })
      .join('')
  const lines = String(text).split(/\r?\n/)
  for (let j = 0; j < lines.length; j++) {
    const fence = /^\s*\x60{3}([\w#+.\-]{0,24})\s*$/.exec(lines[j])
    if (!fence) {
      pieces.push(inline(lines[j]))
      continue
    }
    let end = j + 1
    while (end < lines.length && !/^\s*\x60{3}\s*$/.test(lines[end])) end++
    if (end === lines.length) {
      pieces.push(esc(lines.slice(j).join('\n')))
      break
    }
    const source = lines.slice(j + 1, end).join('\n')
    pieces.push(
      `<div class="answer-code"><div><span>${esc(fence[1]) || t('Code', '代码')}</span>${action('copy-block', 'copy', t('Copy', '复制'), '', 'subtle')}</div><pre tabindex="0"><code>${esc(source)}</code></pre></div>`,
    )
    j = end
  }
  return pieces.join('\n')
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
    const scrollable = ['retry', 'error', 'handoff'].includes(e.type)
    if (e.type === 'retry' && r.reproduce) {
      const check = r.checks.findLast(
        (c) => c.kind === 'check' && !c.early && c.round === e.round && (c.code || c.rejection),
      )
      const diff = check?.comparison
      if (diff) {
        const lines = [
          [t('No result in this log', '本轮日志找不到结果'), diff.unreported || []],
          [t('New failure', '本轮新增失败'), diff.regressed],
          [t('Still failing', '仍未修复'), diff.unresolved],
          [t('Now passing', '已恢复通过'), diff.recovered],
        ].flatMap(([label, cases]) => cases.slice(0, 2).map((name) => label + ' · ' + name))
        if (lines.length) text = lines.join('\n') + '\n' + t('See Checks for the log.', '日志见「验收」。')
      }
    }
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
      <div class="message"${scrollable ? ' tabindex="0"' : ''}>${msg ? answerText(text) : esc(text)}</div></article>`)
  }
  const progress = r.events.at(-1)
  const latest =
    busy && r.status !== 'waiting'
      ? `<div class="progress">
    ${stateIcon(r.status, 16)}<span class="cut">${esc(r.draft || (progress?.type === 'tool' ? progress.text : names[r.status]))}</span></div>`
      : ''
  const decision = r.approval
    ? `<div class="approval"><h3>${t('Allow this tool once?', '仅本次允许此工具？')}</h3><pre tabindex="0">${esc(r.approval.title)}</pre>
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
    ${r.error && !events.some((e) => e.type === 'error' && e.text === r.error) ? `<pre tabindex="0" class="failure">${esc(r.sample ? t('The next fan still has no ticket. Try the verified option.', '第一位观众没有拿到票。请试试已通过验收的方案。') : r.error.slice(-1000))}</pre>` : ''}
    ${r.sample && r.status === 'passed' ? `<p>${r.sample ? t('Apply the verified change to the example. The ticket will go to Mia.', '采用通过验证的方案，小米就能补位。改动只影响示例。') : t('All selected checks passed. Review the patch before applying it.', '所选检查全部通过。请先审阅补丁，再决定是否采用。')}</p>` : ''}
    ${r.sample && r.status === 'unverified' ? `<p>${t('Set a check before applying. Export is available now.', '采用前请设置检查命令。也可直接导出补丁。')}</p>` : ''}
    ${r.sample && r.status === 'applied' ? `<p>${t('Applied to your working tree. The changes are unstaged.', '已写入原项目工作区，尚未暂存和提交。')}</p>` : ''}
  </div>`
  return `<div class="session" data-scroll="session-${r.id}"><div class="session-inner">
    <div class="kicker">${icon('git-branch', 14)}${esc(r.branch || 'HEAD')}<span>·</span><code>${esc(r.base.slice(0, 8))}</code>
      <span>·</span>${r.profile === 'local-intake' ? t('Local changes · no AI call', '接手改动 · 未调用模型') : r.replay ? t('Patch replay · no live AI', '补丁复验 · 未调用模型') : r.sample ? t('Scripted example', '预设方案演示') : r.mode === 'plan' ? t('Plan', '制定计划') : t('Implementation', '执行任务')}
    </div>
    <h1>${esc(r.title)}</h1>
    ${taskRequest(r)}
    ${r.existingOnly ? `<p class="note">${t('Only edit existing files', '只改已有文件')}</p>` : ''}
    ${r.editOnly?.length ? `<p class="note">${t('Allowed edits', '允许修改范围')} · <code>${esc(r.editOnly.join(', '))}</code></p>` : ''}
    ${r.replay ? `<p class="notice">${t('Rechecking saved patches in local copies. Each result comes from the tests running now. No model calls.', '在本地副本中重新运行检查。下方显示这次复验的实际结果，全程不会调用模型。')}</p>` : ''}
    ${r.intake ? `<p class="note intake-origin">${icon('git-branch', 14)} ${t('Picked up from ', '接手自 ')}<b>${esc(r.intake.branch || r.intake.name)}</b> · ${r.intake.count}${t(' files', ' 个文件')} · <code>${esc(r.intake.hash.slice(0, 10))}</code></p>` : ''}
    ${ticket(r)}${lanes(s, r)}${verdict(s, r)}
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
            (!r.sample && r.action === 'build' && r.status !== 'stopping'
              ? action(
                  'queue',
                  'message-square-plus',
                  r.next ? t('Edit next', '编辑下一条') : t('Queue follow-up', '追加要求'),
                )
              : '')
          : r.appliedHash
            ? ''
            : !r.prepared && !r.sample
              ? action('prepare-copy', 'refresh-cw', t('Prepare copy', '重新准备副本'), '', 'accent')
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
  baseline: t('Original check', '原版验收'),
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
export function baselineNote(r) {
  const b = r.baseline
  if (!b) return ''
  const message =
    {
      checking: t('Checking the original…', '正在验收原版…'),
      passed: t(
        'All original checks passed. The initial agent call was skipped.',
        '原版验收全部通过，已跳过首次代理调用。',
      ),
      failed: t(
        'Original failed check ' + b.checked + ' of ' + b.total + ' (exit ' + b.code + ').',
        '原版第 ' + b.checked + ' / ' + b.total + ' 条验收失败，退出码 ' + b.code + '。',
      ),
      error: t('Could not verify the original.', '未能验收原版。'),
      interrupted: t('Original check interrupted.', '原版验收中断。'),
      stopped: t('Original check stopped.', '原版验收已停止。'),
    }[b.status] || ''
  return (
    message +
    (b.changed
      ? t(' Commands changed later. Compare the runs separately.', ' 后来调整过验收命令，请分别查看。')
      : '')
  )
}
function comparisonLines(data) {
  if (!data) return ''
  const contents = [
    [t('Missing from this log', '本轮日志找不到结果'), data.unreported || []],
    [t('Passed before, now failing', '原版通过，本轮失败'), data.regressed],
    [t('Still failing', '两次都失败'), data.unresolved],
    [t('Now passing', '原版失败，本轮通过'), data.recovered],
  ]
  return `<div class="case-diff">${contents
    .filter(([, list]) => list.length)
    .map(
      ([label, list]) =>
        `<div><b>${label} · ${list.length}</b><ul>${list.map((name) => '<li>' + esc(name) + '</li>').join('')}</ul></div>`,
    )
    .join(
      '',
    )}<small>${t('Based on visible names. Skips, renames and cropped logs can hide a result.', '根据日志中可见的名称对照。跳过、改名或日志截断都可能导致找不到结果。')}</small></div>`
}
function checks(s, r) {
  const entries = [...r.checks].reverse()
  const attempts = r.history.filter((h) => h.thinking)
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
    ${runMeter(r, s)}
    ${r.baseline ? `<p class="notice">${esc(baselineNote(r))}</p>` : ''}
    ${r.earlyResult ? `<p class="notice">${r.earlyResult.status === 'passed' ? t('An early check passed in round one. The agent stopped after ' + r.earlyResult.turns + ' model turns.', '首轮第 ' + r.earlyResult.turns + ' 个回合提前验收通过，代理停止继续请求。') : t('The early check did not pass. The agent received a diagnostic in the same round.', '提前验收未通过，本轮已提供诊断。')}</p>` : ''}
    ${
      attempts.length
        ? `<div class="effort-log">
      ${attempts
        .map((h) => {
          const mode = {
            off: t('Reasoning off', '关推理'),
            low: t('Low reasoning', '低推理'),
            high: t('High reasoning', '高推理'),
          }[h.thinking]
          const used = h.usage && (h.usage.input || h.usage.output)
          return `<div>${stateIcon(h.status)}<span>${t('Round ', '第 ')}${h.round}${t(' · ', ' 轮 · ')}${esc(mode || h.thinking)}
          ${used ? `<small>${t('In / out', '输入 / 输出')} · ${tokens(h.usage.input)} / ${tokens(h.usage.output)}</small>` : ''}</span>
          <span>${time(h.ms)}</span></div>`
        })
        .join('')}
    </div>`
        : ''
    }
    <div class="review-title">${t('Verification', '验收记录')}${!active(r.status) && r.mode !== 'plan' && !r.appliedHash ? small('check', 'play', t('Run checks', '运行验收')) : ''}</div>
    ${
      entries.length
        ? entries
            .map((v, i) => {
              const sample = r.sample && v.kind === 'check'
              const lines = sample ? v.output.split(/\r?\n/).filter((l) => /^(PASS|FAIL)/.test(l)) : []
              return `<details class="check-record" id="check-${r.id}-${entries.length - i}" ${i === 0 ? 'open' : ''}>
        <summary>${stateIcon(v.code || v.rejection ? 'failed' : 'passed')}<div><b>${v.kind === 'setup' ? t('Setup', '准备') : v.kind === 'baseline' ? t('Original', '原版验收') : v.early ? t('Early check', '提前验收') : t('Round ', '第 ') + v.round + t('', ' 轮')}</b><span class="cut" title="${esc(v.command)}">${v.counts ? totals(v.counts) : esc(v.command)}</span></div><span>${time(v.duration)}</span>${icon('chevron-down', 14)}</summary>
        ${measurementList(v.metrics)}
        ${comparisonLines(v.comparison)}
        ${sample ? lines.map((l, j) => `<div class="case">${stateIcon(l.startsWith('PASS') ? 'passed' : 'failed')}${esc([t('First fan gets the ticket', '队首观众拿到票'), t('No duplicate entries', '每人只能排一次'), t('Empty line releases the seat', '无人候补时释放座位')][j])}</div>`).join('') : `<pre tabindex="0">${esc(v.output || 'exit ' + v.code)}</pre>`}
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
          `<div><span><b>${esc(eventLabels[e.type] || e.type)}</b>${clock(e.at)}</span><pre tabindex="0">${esc(e.text)}</pre></div>`,
      )
      .join('')}</div>`
  else body = checks(s, r)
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
      ${!v.replay && !v.sample ? `<div>${t('Output tokens', '输出 tokens')}<b>${v.usage.output ? tokens(v.usage.output) : t('Unknown', '未知')}</b></div><div>${t('Estimate', '费用估算')}<b>${esc(costLine(v.metering))}</b></div>` : ''}
      <strong class="open-line">${t('Inspect', '查看方案')} ${icon('arrow-right', 15)}</strong>
    </button>`,
    )
    .join('')}</div>`
}
