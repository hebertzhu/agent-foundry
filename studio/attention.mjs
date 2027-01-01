import { t, esc, fmt, timestamp, cut } from './common.mjs'
import { btn, icon, mini, localGet, localSet } from './ui.mjs'
import { issueName } from './observations.mjs'
import { local } from './storage.mjs'

const labels = () => ({
  docs: t('Report', '成果'),
  ai: t('AI task', 'AI 任务'),
  code: t('Code project', '代码项目'),
})
const tabs = () => ({
  now: t('Needs me', '等我处理'),
  live: t('In progress', '进行中'),
  later: t('Later', '稍后'),
})
const icons = { docs: 'FileCheck', ai: 'Sparkles', code: 'SquareTerminal' }
const open = { docs: 'open', ai: 'open-flow', code: 'code-run' }
const statuses = () => ({
  waiting: t('Permission needed', '等你授权'),
  review: t('Review the draft', '审阅草稿'),
  interrupted: t('Inspect before resuming', '中断，确认后继续'),
  failed: t('Inspect failure', '检查失败原因'),
  error: t('Check execution', '检查执行异常'),
  stopped: t('Continue or set aside', '继续或稍后再看'),
  unverified: t('Run checks', '需要验收'),
  passed: t('Review changes', '已通过，查看改动'),
  planned: t('Review the plan', '确认方案'),
  queued: t('Queued', '正在排队'),
  running: t('Working', '执行中'),
  checking: t('Checking', '验收中'),
  stopping: t('Stopping', '停止中'),
  preparing: t('Preparing', '准备中'),
})
export function attention(s) {
  const saved = localGet('later', {})
  const rows = [],
    status = statuses()
  function push(group, item, state, title, detail, note, updated, live = false) {
    const key = group + '-' + item.id
    const stamp = state + '.' + updated
    const tab = live ? 'live' : saved?.[key] === stamp ? 'later' : 'now'
    const priority = {
      waiting: 1,
      failed: 2,
      error: 2,
      interrupted: 2,
      review: 3,
      passed: 3,
      unverified: 3,
      planned: 3,
      stopped: 5,
    }
    rows.push({
      key,
      stamp,
      group,
      id: item.id,
      state,
      tab,
      title,
      detail,
      note,
      updated,
      priority: priority[state] || 4,
    })
  }
  for (const d of s.info.documents)
    if (d.attention)
      push(
        'docs',
        d,
        'docs',
        d.title || t('Untitled', '未命名'),
        t('Tasks, comments or a new version', '待办、批注或新版本'),
        t(fmt(d.attention) + ' to review', fmt(d.attention) + ' 项待处理'),
        d.updated,
      )
  const reports = new Map(s.info.documents.map((d) => [d.id, d.title]))
  for (const j of s.info.workflows) {
    if (!status[j.state]) continue
    const live = ['running', 'queued', 'stopping'].includes(j.state)
    const complete = j.steps.filter((n) => n.state === 'done').length
    const detail = [
      reports.get(j.scope),
      complete
        ? t(
            complete + ' of ' + j.steps.length + ' steps complete',
            '已完成 ' + complete + ' / ' + j.steps.length + ' 步',
          )
        : issueName(j.steps.find((n) => n.state === 'failed')?.issue),
    ]
      .filter(Boolean)
      .join(' · ')
    push(
      'ai',
      j,
      j.state,
      j.title,
      detail,
      j.state === 'waiting' ? t('Approve before combining', '等待整合批准') : status[j.state],
      j.updated,
      live,
    )
  }
  const projects = new Map((s.info.projects || []).map((p) => [p.id, p.name]))
  for (const r of s.info.runs) {
    if (!status[r.status]) continue
    const live = ['running', 'preparing', 'checking', 'queued', 'stopping'].includes(r.status)
    const detail = [
      projects.get(r.projectId),
      r.agent,
      r.change?.count ? t(r.change.count + ' files', r.change.count + ' 个文件') : '',
    ]
      .filter(Boolean)
      .join(' · ')
    push('code', r, r.status, r.title, detail, status[r.status], r.updatedAt || r.createdAt, live)
  }
  const out = { now: [], live: [], later: [] }
  for (const x of rows.sort((a, b) => a.priority - b.priority || b.updated - a.updated)) out[x.tab].push(x)
  return out
}
export function toggleLater(s, key) {
  const all = attention(s)
  const row = [...all.now, ...all.later].find((x) => x.key === key)
  if (!row) return
  const records = all.later.filter((x) => x.key !== key)
  if (row.tab === 'now') records.push(row)
  localSet('later', Object.fromEntries(records.map((x) => [x.key, x.stamp])))
}
function line(x, short = false) {
  const later = x.tab === 'later'
  const label = labels()[x.group]
  const halt = x.tab === 'live' && x.state !== 'stopping' && x.group !== 'docs'
  return `<div class="attention-row"><button data-do="${open[x.group]}" data-id="${esc(x.id)}" class="attn-main">
    <span class="attn-icon">${icon(icons[x.group], 18)}</span>
    <span class="attn-label"><b>${esc(cut(x.title, 125))}</b>
    <small>${esc([label, x.detail, timestamp(x.updated)].filter(Boolean).join(' · '))}</small></span>
    <span class="attn-next n-${x.state}">${esc(x.note)}${icon('ChevronRight', 15)}</span></button>
    ${short ? '' : halt ? mini('halt-work', 'Square', t('Stop', '停止') + ' · ' + x.title, { group: x.group, id: x.id }) : x.tab !== 'live' ? mini('toggle-later', later ? 'RefreshCcw' : 'Clock', (later ? t('Return to inbox', '放回待处理') : t('Set aside', '稍后再看')) + ' · ' + x.title, { key: x.key }) : ''}
  </div>`
}
export function promptAttention(s) {
  const { now, live } = attention(s)
  if (!now.length && !live.length) return ''
  const x = now[0] || live[0]
  return `<div class="recent-attn"><div class="row between"><h2>${x.tab === 'live' ? tabs().live : tabs().now}</h2>${btn('attention', '', t('View activity', '查看全部进度'), { c: 'textual', after: icon('ArrowRight', 14) })}</div>${line(x, true)}</div>`
}
export function weekRange(now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  return [start.getTime(), end.getTime()]
}
export function inbox(s) {
  const all = attention(s)
  const [start, end] = weekRange()
  const lists = s.attentionWeek
    ? Object.fromEntries(
        Object.entries(all).map(([tab, rows]) => [
          tab,
          rows.filter((r) => r.updated >= start && r.updated < end),
        ]),
      )
    : all
  const cat = s.attentionTab || 'now'
  const rows = lists[cat]
  const filters = Object.entries(tabs())
    .map(([key, title]) =>
      btn('attention-tab', '', title + (lists[key].length ? ' ' + lists[key].length : ''), {
        data: { key },
        c: 'diff-tab' + (key === cat ? ' selected' : ''),
        extra: 'aria-pressed="' + (key === cat) + '"',
      }),
    )
    .join('')
  const empty = {
    now: t(
      'All caught up. Items appear here when a decision is needed.',
      '暂时没有待处理事项。需要确认的工作会出现在这里。',
    ),
    live: t('No tasks are running.', '当前没有运行中的任务。'),
    later: t(
      'Nothing set aside. A new change will bring an item back.',
      '暂时没有搁置的工作。工作有变化时会自动回到待处理。',
    ),
  }
  return `<section class="pane attn">
    <div class="row between wrap"><h1>${t('Activity', '待处理')}</h1>
    ${local ? btn('flows', 'History', t('All AI tasks', '全部 AI 任务'), { c: 'quiet' }) : ''}</div>
    <div class="attn-filter row between wrap"><div class="tabs-diff">${filters}</div>
    <div class="attn-period row">${[
      ['all', t('All dates', '全部时间')],
      ['week', t('This week', '本周')],
    ]
      .map(([key, label]) =>
        btn('attention-period', '', label, {
          data: { key },
          extra: 'aria-pressed="' + (s.attentionWeek ? key === 'week' : key === 'all') + '"',
          c: (key === 'week') === !!s.attentionWeek ? 'soft' : 'quiet',
        }),
      )
      .join('')}</div></div>
    ${
      s.attentionWeek
        ? '<p class="muted">' +
          t('Updated since Monday, in local time.', '按本机时间，显示本周一以来更新的工作。') +
          (all[cat].length > rows.length
            ? ' ' +
              btn(
                'attention-period',
                '',
                t('Show all dates', '查看全部时间') + ' · ' + fmt(all[cat].length),
                { data: { key: 'all' }, c: 'textual' },
              )
            : '') +
          '</p>'
        : ''
    }
    <div class="attn-list">${
      rows
        .slice(0, s.attentionMax || 60)
        .map((r) => line(r))
        .join('') ||
      '<p class="empty">' +
        (s.attentionWeek ? t('No updates in this list this week.', '此列表本周暂无更新。') : empty[cat]) +
        '</p>'
    }</div>
    ${rows.length > (s.attentionMax || 60) ? btn('more-attention', 'ChevronDown', t('Show more', '查看更多')) : ''}
    ${rows.length && cat !== 'live' ? '<p class="muted">' + t('Set aside on this device until the next change. This does not approve or finish anything.', '可以暂时搁置，内容更新后会自动回来。搁置只保存在本机，不会批准或完成任何任务。') + '</p>' : ''}</section>`
}
