import {
  t,
  esc,
  action,
  attrs,
  active,
  projectName,
  names,
  badge,
  options,
  duration,
  tokens,
  icon,
  el,
  set,
} from './ui.mjs'
import { apiState, waiting } from './request-limits.mjs'

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
})
const cost = (n) =>
  n == null ? t('Unknown', '未知') : n === 0 ? '$0' : n < 0.000001 ? '<$0.000001' : dollars.format(n)
export function costLine(m) {
  if (!m || m.cost == null) return t('Unknown', '未知')
  return cost(m.cost) + (m.partial ? t(' + unknown', ' + 未知') : '')
}
const usageLabel = (m) =>
  [
    m.sent
      ? t(m.sent === 1 ? '1 API request' : m.sent + ' API requests', 'API 请求 ' + m.sent + ' 次')
      : !m.cli && !m.legacy
        ? t('No API request sent', '未发送 API 请求')
        : '',
    m.cli ? t(m.cli + ' CLI/ACP rounds', 'CLI/ACP ' + m.cli + ' 轮') : '',
    m.missing ? t(m.missing + ' unreported', '缺少 ' + m.missing + ' 次用量') : '',
    m.legacy ? t('Incomplete history', '历史记录不完整') : '',
  ]
    .filter(Boolean)
    .join(' · ')
export function runMeter(run, s) {
  const q = waiting(s, run.id, t)
  const m = run.metering
  return (
    (q ? '<p class="notice">' + q + '</p>' : '') +
    (!m
      ? ''
      : `<details class="usage-breakdown" id="billing-${run.id}"><summary>${t('Estimated cost', '费用估算')} · ${esc(costLine(m))}</summary>
 <p>${usageLabel(m)}</p>
 ${(run.meters || [])
   .map(
     (item) => `<div><b>${esc([item.round, item.agent, item.model].filter(Boolean).join(' · '))}</b>
 <span>${item.sent != null ? t('API requests · ', 'API 请求 · ') + item.sent : t('Agent round', '代理轮次')} · ${esc(cost(item.cost))}</span>
 <span>${item.reports ? t('Input / output', '输入 / 输出') + ' ' + item.input.toLocaleString() + ' / ' + item.output.toLocaleString() + ' · ' + t('cached', '缓存') + ' ' + item.cached.toLocaleString() : t('No token report', '未收到用量')}</span>
 ${item.priceIn != null && item.priceOut != null ? `<span>${t('USD per million', '每百万 token 美元单价')} · ${esc(item.priceIn)} / ${esc(item.priceOut)}</span>` : ''}</div>`,
   )
   .join('')}
 <p>${t('Uses rates saved at the time, without cache discounts. External agents control their own requests. Verify against the provider invoice.', '按执行时保存的输入和输出费率估算，未计缓存折扣。外部代理自行管理请求。实际请核对供应商账单。')}</p></details>`)
  )
}
const project = (s, r) =>
  projectName(s.projects.find((p) => p.id === r.projectId)) || t('Removed project', '项目已移除')
const label = (s, r) => [project(s, r), r.title, r.agent, names[r.status]].filter(Boolean).join(' · ')
export function rememberWatch(s) {
  try {
    sessionStorage.setItem('board-runs', JSON.stringify(s.pair))
  } catch {}
}
export function boardStart(s, chosen = '') {
  let saved = []
  try {
    saved = JSON.parse(sessionStorage.getItem('board-runs') || '[]')
  } catch {}
  if (!Array.isArray(saved)) saved = []
  const find = (id) => s.runs.find((r) => r.id === id)
  const first = find(saved[0]) || find(chosen) || s.runs.find((r) => active(r.status)) || s.runs[0]
  const second =
    [find(saved[1]), find(saved[0])].find((r) => r && r !== first) ||
    s.runs.find((r) => r.projectId !== first?.projectId && active(r.status)) ||
    s.runs.find((r) => r.projectId !== first?.projectId) ||
    s.runs.find((r) => r !== first)
  s.pair = [first?.id || '', second?.id || '']
  rememberWatch(s)
}
export function boardChange(s, side, id) {
  const other = 1 - side
  if (!s.runs.some((r) => r.id === id)) return
  if (s.pair[other] === id) s.pair[other] = s.pair[side]
  s.pair[side] = id
  rememberWatch(s)
  drawBoard(s)
}
export function measurementList(rows, multi = false) {
  if (!rows?.length) return ''
  const format = (n) => esc(Number(n).toLocaleString(undefined, { maximumSignificantDigits: 17 }))
  return `<dl class="check-metrics">${rows.map((m) => `<div><dt>${multi ? '#' + m.step + ' · ' : ''}${esc(m.name)}</dt><dd>${m.previous != null && m.previous !== m.value ? `<span>${t('Prior round', '上轮')} ${format(m.previous)} → </span>` : ''}<b>${format(m.value)} ${esc(m.unit)}</b></dd></div>`).join('')}</dl>`
}
function compactUpdate(text) {
  return esc(text.replace(/\n\s*\n/g, '\n').trim())
    .replace(/\*\*([^*\n]{1,140})\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`\n]{1,120})`/g, '<code>$1</code>')
}
function countCheck(r) {
  const { check, checks } = r.overview
  if (!checks) return t('No acceptance command', '未设验收命令')
  if (!check)
    return r.status === 'checking'
      ? t('Running the checks', '正在运行验收命令')
      : t('No final check in this round', '本轮暂无最终验收')
  if (checks > 1) {
    const total = t(
      check.passed + ' of ' + checks + ' commands passed',
      checks + ' 条命令中 ' + check.passed + ' 条通过',
    )
    return (
      total +
      (check.rejected
        ? t(' · Rejected', ' · 验收拒绝')
        : check.code !== 0
          ? t(' · Failed', ' · 执行失败')
          : check.steps < checks
            ? t(' · Incomplete', ' · 未完成')
            : '')
    )
  }
  const c = r.counts
  const detail = c
    ? t(c.passed + ' passed · ' + c.failed + ' failed', c.passed + ' 项通过 · ' + c.failed + ' 项失败') +
      (c.skipped ? t(' · ' + c.skipped + ' skipped', ' · ' + c.skipped + ' 项跳过') : '')
    : ''
  if (check.rejected) return [t('Rejected', '验收拒绝'), detail].filter(Boolean).join(' · ')
  return (
    detail ||
    (check.code === 0
      ? t('Command exited successfully', '命令成功退出')
      : t('Command failed', '命令执行失败'))
  )
}
const isActionable = (r) =>
  ['error', 'failed', 'unverified', 'interrupted', 'waiting', 'stopped'].includes(r.status)
function next(r) {
  return (
    {
      passed: t('Review changes', '审阅改动'),
      applied: t('View adoption', '查看采用记录'),
      failed: t('Review failing check', '定位失败'),
      waiting: t('Review request', '核对授权'),
      interrupted: t('Inspect and resume', '查看并接手'),
      error: t('Check the cause', '查看原因'),
      unverified: t('Review and check', '查看并验收'),
      planned: t('Open plan', '查看方案'),
    }[r.status] || t('Open task', '打开任务')
  )
}
function lane(s, r, side) {
  if (!r)
    return `<div class="watch-empty">${icon('panels-top-left', 27)}<h3>${t('Add another task', '添加另一条任务')}</h3><p>${t('Compare a different project or another approach side by side.', '可以选另一个项目，也可以比较同一项目的不同方案。')}</p>${action('new', 'plus', t('New task', '新建任务'))}</div>`
  const change = r.change
  const id = attrs('id', r.id)
  const { message, paths, baseline, method } = r.overview
  const api = waiting(s, r.id, t)
  const text =
    r.sample && r.status === 'failed'
      ? t(
          'The first person in line still has no ticket. Open the checks to see which cases failed.',
          '第一位候补观众还没拿到票。打开验收记录查看未通过的用例。',
        )
      : message || r.latest || t('Waiting for progress.', '等待第一条进展。')
  const count = change?.count || 0
  const tag = r.sample ? t('Example', '示例') : r.replay ? t('Patch replay', '回放补丁') : method || r.agent
  const meter = r.metering
  return `<div class="watch-item">
  <div class="watch-heading"><b>${esc(project(s, r))}</b>${badge(r.status)}</div>
  <h2>${esc(r.title)}</h2><div class="watch-who">${esc([r.agent !== tag ? r.agent : '', tag, r.round ? t('Round ' + r.round, '第 ' + r.round + ' 轮') : null].filter(Boolean).join(' · '))}<span data-watch-clock="${r.id}">${duration(r)}</span></div>
  <div class="watch-status"><div>${icon('activity', 15)}${api || t('Latest update', '最近进展')}</div><p tabindex="0" data-scroll="update-${side}">${compactUpdate(text)}</p></div>
  <dl>
  ${baseline ? `<div><dt>${t('Before changes', '修改前')}</dt><dd>${baseline === 'failed' ? t('Failure reproduced', '已复现失败') : baseline === 'passed' ? t('Already passing', '原版已通过') : esc(names[baseline] || baseline)}</dd></div>` : ''}
  <div><dt>${t('Checks', '验收')}</dt><dd>${countCheck(r)}${r.overview.changed ? '<small>' + t('Verification changed', '验收条件已更改') + '</small>' : ''}</dd></div>
  <div><dt>${t('Changes', '改动')}</dt><dd>${count ? t(count + (count === 1 ? ' file' : ' files') + ' · ' + change.added + ' added · ' + change.removed + ' removed', count + ' 个文件 · 新增 ' + change.added + ' 行 · 删除 ' + change.removed + ' 行') : active(r.status) ? t('No snapshot yet', '还没有改动快照') : t('No changes', '没有改动')}</dd></div>
  ${
    meter
      ? `<div><dt>${t('Usage', '用量')}</dt><dd>${esc(usageLabel(meter))}${r.usage.input || r.usage.output ? ' · ' + tokens(r.usage.input) + ' / ' + tokens(r.usage.output) + ' tokens' : ''}</dd></div>
  <div><dt>${t('Estimate', '费用估算')}</dt><dd>${esc(costLine(meter))}</dd></div>`
      : ''
  }
  </dl>
  ${measurementList(r.overview.check?.metrics, r.overview.checks > 1)}
  ${paths.length ? `<div class="watch-paths">${paths.map((p) => action('watch-open', 'file-diff', p, id + ' ' + attrs('name', p) + ' data-tab="diff"', 'subtle')).join('')}</div>` : ''}
  <div class="watch-controls">${action('watch-open', 'arrow-right', next(r), id + (r.status === 'passed' ? ' data-tab="diff"' : ''), 'accent')}
  ${action('watch-open', 'list-checks', t('Check log', '验收记录'), id + ' data-tab="checks"', 'subtle')}
  ${count && r.status !== 'passed' ? action('watch-open', 'git-compare', t('Diff', '查看差异'), id + ' data-tab="diff"', 'subtle') : ''}</div>
  </div>`
}
export function drawBoard(s) {
  if (!el('watch-grid')) {
    el('main').innerHTML = `<section class="watch" data-scroll="board">
    <header><div><h1>${t('Across projects', '项目总览')}</h1><p id="watch-note"></p></div>
    ${action('new', 'plus', t('New task', '新建任务'))}</header>
    <div id="watch-grid">${[0, 1].map((i) => `<article><label class="watch-select"><span>${t(i ? 'Right task' : 'Left task', i ? '右侧任务' : '左侧任务')}</span><select name="watch-run" data-side="${i}" id="watch-run-${i}"></select></label><div id="watch-body-${i}"></div></article>`).join('')}</div>
    <section id="watch-other"></section></section>`
  }
  const running = s.runs.filter((r) => active(r.status)).length
  const needs = s.runs.filter(isActionable).length
  set(
    'watch-note',
    t(running + ' active · ' + needs + ' need attention', running + ' 项进行中 · ' + needs + ' 项待处理') +
      '　' +
      esc(apiState(s, t)),
  )
  if (
    !s.pair ||
    s.pair.some((id) => id && !s.runs.some((r) => r.id === id)) ||
    s.pair.filter(Boolean).length < Math.min(2, s.runs.length)
  )
    boardStart(s)
  for (let i = 0; i < 2; i++) {
    const select = el('watch-run-' + i)
    const r = s.runs.find((r) => r.id === s.pair[i])
    const html = options(
      s.runs.map((x) => [x.id, label(s, x)]),
      s.pair[i],
    )
    if (select._options !== html && document.activeElement !== select) {
      select.innerHTML = html
      select._options = html
    }
    select.disabled = !r
    select.value = s.pair[i]
    set('watch-body-' + i, lane(s, r, i))
  }
  const rest = s.runs
    .filter((r) => !s.pair.includes(r.id))
    .sort(
      (a, b) =>
        Number(isActionable(b)) - Number(isActionable(a)) ||
        Number(active(b.status)) - Number(active(a.status)),
    )
  set(
    'watch-other',
    rest.length
      ? `<h3>${t('Other tasks', '其他任务')}</h3>${rest
          .slice(0, 20)
          .map(
            (r) =>
              `<div class="watch-row">${badge(r.status)}<span class="cut">${esc([project(s, r), r.title].join(' · '))}</span>${action('watch-side', '', t('Show left', '放左侧'), attrs('id', r.id) + ' data-side="0"', 'subtle')}${action('watch-side', '', t('Show right', '放右侧'), attrs('id', r.id) + ' data-side="1"', 'subtle')}</div>`,
          )
          .join('')}`
      : '',
  )
}
