import { apiState, limitsFields, requestValues, slowRequests, waiting } from '../web/request-limits.mjs'
import {
  chosenStep,
  checkCalculation,
  calculationView,
  saveCalculation,
  digitsField,
} from './calculation.mjs'
import {
  fieldPicker,
  fieldSummary,
  extractionView,
  reviewBlanks,
  saveFields,
  groupedExtraction,
  documentTable,
  passage as fieldPassage,
} from './extraction.mjs'
import { ruleFields, criteriaSummary, describeIssue } from './criteria.mjs'
import { routeName, modelNotice, issueName } from './observations.mjs'
import { attemptLog, reviseForm, checkRevision, applyRevision } from './revisions.mjs'
import {
  amount,
  host,
  directory,
  connections,
  ledger,
  hubDirectory,
  showRoutes,
  routeValues,
  connectionProblem,
} from './connections.mjs'
import {
  startTrial,
  launchTrial,
  updateTrial,
  supportsEffort,
  viewTrial,
  saveTrial,
  trialName,
} from './trial.mjs'
import { lookupView, lookupNotice, inspectLookup, saveLookup } from './table-answer.mjs'
import { addMethod } from './methods.mjs'
import { id, t, esc, fmt, cut, zh, ranked, timestamp, requireThat } from './common.mjs'
import { api } from './storage.mjs'
import {
  btn,
  mini,
  icon,
  field,
  label,
  area,
  submit,
  cancel,
  select,
  check,
  $,
  dialog,
  formValues,
  confirmAction,
  close,
  toast,
  problem,
  localGet,
  localSet,
} from './ui.mjs'
import { findPresets, presets, snapshot, apiNames, exportProfile } from './presets.mjs'
import { download } from './delivery.mjs'
import { makeText, allowSources } from './inputs.mjs'
import {
  aims,
  availableAims,
  scopeHTML,
  excerpt,
  plannedHTML,
  previewSettings,
  suggestedGoal,
  newTasks,
} from './planning.mjs'

function warnings(notes, section) {
  const note = notes?.find((n) => n.section === section)
  if (!note) return ''
  const checks = note.criteria?.map((i) => '<p>' + esc(describeIssue(i)) + '</p>').join('') || ''
  const amounts = note.numbers?.length
    ? '<p>' +
      t(
        'Not located in the cited material. Check rounding or calculations.',
        '以下数字在引用内容中未找到，请核对计算和舍入。',
      ) +
      ' ' +
      esc(note.numbers.join(', ')) +
      '</p>'
    : ''
  const impact = note.impact
    ? '<p><b>' +
      t('Budget change may be incorrect', '预算差额可能写错了') +
      '</b></p><p>' +
      t('Draft · ', '草稿 · ') +
      esc(note.impact.claim) +
      '</p><p>' +
      t('Local calculation · ', '本机复算 · ') +
      esc(note.impact.expected) +
      '</p>'
    : ''
  const hints = (note.hints || [])
    .map(
      (f) => '<p class="arithmetic">' + t('Possible calculation', '可供核对的算式') + ' · ' + esc(f) + '</p>',
    )
    .join('')
  return '<div class="warning">' + checks + impact + amounts + hints + '</div>'
}
function figureNotice(job) {
  const last = job.mode === 'files' ? groupedExtraction(job) : job.nodes.at(-1)
  const notes = last.result?.notes
  if (job.state === 'closed' && job.figuresReviewed)
    return '<p class="callout">' + t('Kept after manual review.', '已人工核对并选择保留。') + '</p>'
  if (!notes?.length || job.state !== 'review') return ''
  if (job.purpose === 'lookup') return lookupNotice(job)
  if (job.purpose === 'extract') return reviewBlanks(last)
  if (job.purpose === 'calculate') return checkCalculation(chosenStep(job))
  if (job.purpose !== 'brief') return ''
  const format = notes.some((n) => n.criteria?.length)
  const sections = notes.map((n) => n.section).join(', ')
  return `<div class="callout" id="figure-check">
 <strong>${t('Check these paragraphs before adding', '加入成果前请先核对段落')} · ${esc(sections)}</strong>
 ${last.revisionIssue ? '<p>' + t('Could not revise. The first result is still here.', '自动修订未完成，已保留第一稿。') + ' · ' + esc(issueName(last.revisionIssue) || last.revisionIssue) + '</p>' : ''}
 <p>${t('Open the cited sources above, or ask for one revision. An unmatched number can also be a valid estimate.', '可点上方引用查看依据，也可以只修订最后一步。未匹配的数字也可能是合理推算。')}</p>
 ${btn('fix-figures', 'RefreshCcw', format ? t('Prepare a revision', '按验收要求修订') : t('Review a correction', '准备修订数字'), { c: 'textual' })}
 ${check('checkedFigures', t('I reviewed the warnings and want to keep this version', '已逐项核对提示，仍然保留这一版'), false)}
 </div>`
}
export const badges = () => ({
  queued: t('Queued', '排队中'),
  pending: t('Next', '待执行'),
  running: t('Working', '执行中'),
  waiting: t('Your approval', '等你确认'),
  review: t('Review draft', '待审阅'),
  closed: t('Reviewed', '已审阅'),
  failed: t('Needs attention', '需处理'),
  done: t('Complete', '完成'),
  stopped: t('Stopped', '已停止'),
  interrupted: t('Interrupted', '中断'),
  stopping: t('Stopping', '停止中'),
})
const roles = () => ({
  second: t('Rebuild by column', '按列独立列式'),
  formula: t('Build a formula', '取数并列式'),
  estimate: t('Independent estimate', '独立试算'),
  read: t('Read the fields', '独立提取'),
  audit: t('Check the premise', '独立检查提问前提'),
  resolve: t('Compare and resolve', '比对原文，复核分歧'),
  draft: t('Draft', '起草'),
  analysis: t('Analyze', '分析'),
  counter: t('Check assumptions', '核对假设'),
  custom: t('Subtask', '子任务'),
  combine: t('Combine', '整合'),
  review: t('Review & revise', '复核修订'),
})
const modes = () => ({
  files: t('One row per document', '逐份提取，每份一行'),
  solo: t('Draft only', '单模型起草'),
  dual: t('Compare two independent formulas', '独立列两份算式，核对差异'),
  cross: t('Check independently → Resolve differences', '独立核对 → 只复核分歧'),
  review: t('Draft → Review', '起草 → 复核'),
  team: t('Parallel analysis → Combine → Review', '分工分析 → 整合 → 复核'),
  custom: t('Custom assignments', '自定分工'),
})
const status = (state) => '<span class="status s-' + state + '">' + esc(badges()[state] || state) + '</span>'
const usable = (s) => s.info.profiles.filter((p) => p.kind !== 'acp' && p.available)
const choices = (s) =>
  Object.fromEntries(
    usable(s).map((p) => [p.id, p.name + (p.model ? ' · ' + p.model : '') + ' · ' + host(p)]),
  )
const toolHint = () =>
  t(
    'Only connect a server you trust. Local commands have your user permissions. Each tool call is manual.',
    '只连接信任的服务。本机进程拥有你的用户权限，每次调用工具都由你手动确认。',
  )

export function providers(s) {
  const tools = s.info.tools || []
  return `<section class="pane"><div class="row between wrap"><h1>${t('Models & tools', '模型与工具')}</h1>
  <div class="toolbar wrap">${btn('try-model', 'ArrowLeftRight', t('Try my model', '用我的模型试跑'))}${btn('portable', 'Upload', t('Import', '导入'))}${btn('connection', 'Plus', t('Add connection', '添加连接'), { c: 'primary' })}</div></div>
  <p class="muted">${t('Use a CLI you already have or connect a model. API keys entered here expire when the local server closes.', '可以沿用已安装的命令行，或接入模型。在这里填写的密钥只在本机服务运行期间有效。')}</p>
  <div class="queue-settings">${icon('Gauge', 17)}<span>${apiState(s.info, t)}</span>${btn('edit-limits', 'SlidersHorizontal', t('Request limits', '请求上限'), { c: 'textual' })}</div>
  ${directory(s)}
  ${ledger(s, status)}
  <div class="row between wrap"><h2>MCP ${t('tools', '工具')}</h2>${btn('tool-edit', 'Plus', t('Add server', '添加服务'))}</div>
  <p class="muted">${toolHint()}</p>
  <div class="list">${tools.map((x) => `<div class="list-row"><div class="expand"><strong>${esc(x.name)}</strong><small>${esc(x.url || x.command)}</small></div>${btn('tool-list', 'ListChecks', t('List tools', '列出工具'), { data: { id: x.id } })}${mini('tool-edit', 'Pencil', t('Edit', '编辑'), { id: x.id })}</div>`).join('')}</div>
  <div class="row between wrap"><h2>${t('Code & integration', '代码与集成')}</h2>${btn('code-settings', 'Settings', t('CLI, ACP & Hugging Face', '命令行、ACP 与 Hugging Face'))}</div></section>`
}
export function presetResults(q = '') {
  return (
    findPresets(q)
      .map((p) =>
        btn('preset', '', p.name === 'Custom' ? t('Custom endpoint', '自定义地址') : p.name, {
          c: 'preset',
          data: { index: p.index },
          after: icon('ChevronRight', 14),
        }),
      )
      .join('') || '<p>' + t('No match. Try Custom.', '没有匹配项，请试试自定义地址。') + '</p>'
  )
}
const testNotice = () =>
  t('A live test sends one short request and may cost money.', '连通测试将发送一条极短请求，可能产生费用。')
function resetProbe(s, resetList = false) {
  s.lastProbe = null
  $('probe-result').textContent = testNotice()
  $('probe-result').classList.remove('test-error', 'test-ok')
  if (resetList) {
    s.lastCatalog = null
    s.models = []
    $('model-list').replaceChildren()
  }
}
export function connectionForm(s, p) {
  s.profile = p
  s.editRevision = s.info.routeRevision
  if (!p)
    return dialog(
      t('Add a connection', '添加连接'),
      field(
        'preset-query',
        '',
        'type="search" autofocus placeholder="' +
          t('Find a provider or gateway', '搜索模型、供应商和网关') +
          '" aria-label="' +
          t('Find a provider', '搜索供应商') +
          '"',
      ) +
        '<div class="preset-grid" id="preset-list">' +
        presetResults() +
        '</div>',
    )
  const price = 'type="number" min="0" max="100000" step="any"'
  const attr = 'autocomplete="off" spellcheck="false"'
  const html = `<div class="properties"><div class="pair">${label(t('Display name', '显示名称'), field('name', p.name === 'Custom' ? '' : p.name, 'required maxlength="56" autofocus'))}
    ${label(t('Protocol', '协议'), select('protocol', apiNames, p.protocol || 'chat'))}</div>
    ${label('Base URL', field('url', p.url, 'type="url" required placeholder="https://…/v1" ' + attr), t('Only send credentials to the service that issued the key.', '请确认域名，密钥只能发往签发它的服务。'))}
    ${label(t('Session API key', '本次启动使用的 API Key'), field('secret', '', 'type="password" autocomplete="new-password" maxlength="8192" placeholder="' + (p.temporary ? t('Saved for this session', '本次启动已保存') : t('Optional for local models', '本机免密模型可不填')) + '"'), t('Kept in server memory until exit. Never exported.', '仅保存在当前进程内存，退出失效，不随设置导出。'))}
    ${p.temporary ? check('clearSecret', t('Forget session key when saving', '保存时清除当前临时密钥')) : ''}
    ${label(t('Or environment variable', '或使用环境变量名'), field('key', p.key, 'placeholder="ARCBOLT_KEY_TEAM" ' + attr), t('ARCBOLT_KEY_* or DEEPSEEK_API_KEY / HF_TOKEN for the official service.', '可填 ARCBOLT_KEY_*。DeepSeek、HF 官方地址也可用对应的 DEEPSEEK_API_KEY 或 HF_TOKEN。'))}
    <div class="row model-picker"><div class="expand">${label(t('Model ID', '模型 ID'), field('model', p.model, 'maxlength="180" required ' + attr))}</div>${btn('models', 'RefreshCcw', t('Load models', '拉取模型'))}</div>
    <div id="model-list"></div>
    <details><summary>${t('Limits, pricing & coding', '限制、价格和编程设置')}</summary><div class="pair">${label(t('Input USD / 1M', '输入美元 / 百万 token'), field('priceIn', p.priceIn ?? '', price))}
    ${label(t('Output USD / 1M', '输出美元 / 百万 token'), field('priceOut', p.priceOut ?? '', price))}</div>
    <div class="pair">${label(t('Max output per call', '单次最大输出'), field('output', p.output || 8192, 'type="number" min="256" max="32768"'))}
    ${label(t('Coding calls / turn', '每轮编程请求上限'), field('turns', p.turns || 24, 'type="number" min="1" max="100"'))}</div>
    ${label(t('DeepSeek coding effort', 'DeepSeek 编程推理'), select('thinking', { off: t('Off', '关'), low: t('Low', '低'), high: t('High', '高'), max: t('Maximum', '最高') }, p.thinking || 'off'))}
    ${check('magpie', t('Send session ID to local Magpie', '向本机 Magpie 传递会话编号'), p.magpie)}</details>
    <p class="muted" role="status" id="probe-result">${testNotice()}</p></div>`
  dialog(
    p.id ? t('Edit connection', '编辑连接') : t('Connect model', '连接模型'),
    html,
    (p.id ? mini('remove-connection', 'Trash2', t('Delete', '删除'), { id: p.id }) : '') +
      btn('probe', 'Activity', t('Test live', '连通测试')) +
      submit(t('Save', '保存')),
    { form: 'connection' },
  )
}
function connectionData(s) {
  const data = formValues($('dialog').querySelector('form'))
  const changed = s.profile.url !== data.url?.trim() || (s.profile.protocol || 'chat') !== data.protocol
  if (data.secret && data.key)
    throw Error(t('Choose either a session key or an environment name.', '临时密钥和环境变量请选择一项。'))
  return {
    ...data,
    id: s.profile.id || '',
    routeRevision: s.editRevision,
    kind: 'gateway',
    magpie: !!data.magpie,
    clearSecret: !!data.clearSecret || Boolean(data.key) || changed,
    sessionOnly: !!data.secret || (!data.key && !!s.profile.sessionOnly && !data.clearSecret && !changed),
  }
}
function modelList(s, q = '') {
  const items = ranked(s.models, q, (x) => x + ' ' + (snapshot(x)?.base || ''), 90)
  return (
    items
      .map((x) =>
        btn('use-model', '', x, {
          c: 'model-result',
          data: { model: x },
          after: snapshot(x) ? '<small>' + esc(snapshot(x).date) + '</small>' : '',
        }),
      )
      .join('') || '<p>' + t('No matching model.', '没有匹配的模型。') + '</p>'
  )
}
export function history(s) {
  return `<section class="pane"><h1>${t('AI tasks', 'AI 任务')}</h1><p class="muted">${t('Open a task to see the evidence, attempts, reviewer and result.', '打开任务，查看模型使用的依据、每次尝试、复核和结果。')}</p>
  <div class="list">${s.info.workflows.map((j) => `<div class="list-row"><button class="fill" data-do="open-flow" data-id="${j.id}">${icon('Workflow', 20)}<div><strong>${j.order ? trialName(j.order) + ' · ' : ''}${esc(j.title)}</strong><small>${timestamp(j.updated)} · ${j.order ? t('Model comparison', '模型对照') : modes()[j.mode]} · ${j.calls} ${t('attempts', '次尝试')} ${esc(waiting(s.info, j.id, t))}</small></div>${status(j.order && j.state === 'closed' ? 'done' : j.state)}</button>${!['running', 'queued', 'stopping'].includes(j.state) ? mini('delete-flow', 'Trash2', t('Delete', '删除'), { id: j.id }) : ''}</div>`).join('') || '<div class="empty">' + t('Open a report and choose Ask AI to start.', '打开一份成果，点「请 AI 协助」即可开始。') + '</div>'}</div></section>`
}
export function assignment(s, options = {}) {
  const d = s.report,
    who = choices(s),
    ids = Object.keys(who)
  if (!ids.length)
    return dialog(
      t('Connect a model', '连接模型'),
      '<p>' +
        t(
          'You can keep working locally without a model. Connect a provider when you want a draft or a second review.',
          '本机整理无需模型。需要 AI 帮助撰写或复核时，再添加一个连接。',
        ) +
        '</p>',
      cancel() + btn('providers', 'SlidersHorizontal', t('Models & tools', '模型与工具'), { c: 'primary' }),
    )
  const prefs = localGet('roles-' + d.id, {})
  const opt = s.prompts
  const front = [prefs.primary, s.info.preferred].find((x) => ids.includes(x)) || ids[0]
  const second = prefs.primary === front && ids.includes(prefs.reviewer) ? prefs.reviewer : front
  const outputs = availableAims(s)
  const purpose = outputs[options.purpose] ? options.purpose : outputs.brief ? 'brief' : 'write'
  s.focusChange = options.change || ''
  s.lookupFile = ''
  s.lookupStart = 0
  s.purpose = purpose
  s.firstAsk = options.initial || false
  const parts = [0, 1, 2, 3]
    .map(
      (i) =>
        `<div class="pair">${label(t('Assignment ', '分工 ') + (i + 1), field('part' + i, '', 'maxlength="550" placeholder="' + (i === 0 ? t('Summarize findings', '归纳发现') : i === 1 ? t('Find conflicting evidence', '找出矛盾证据') : t('Optional', '可选')) + '"'))}${label(t('Connection', '使用连接'), select('role' + i, who, front))}</div>`,
    )
    .join('')
  const html = `<div class="properties">
  ${field('routeRevision', s.info.routeRevision, 'type="hidden"')}
  ${label(t('Output', '希望得到什么？'), select('purpose', outputs, purpose))}
  ${fieldPicker(
    d.board?.items
      .filter((q) => q.title.length <= 80)
      .map((q) => q.title)
      .join('\n'),
  )}${digitsField()}
  ${label(t('Request', '具体要求'), area('goal', options.goal || d.goal || (d.comparison && purpose === 'brief' ? t('Explain the impact of the changes, separate calculated facts from open questions and suggest a next step.', '用业务语言解释变化的影响，区分已算出的事实和待确认的问题，并建议下一步。') : suggestedGoal(purpose)), 'rows="3" required maxlength="4000" autofocus'))}
  ${options.previous ? label(t('Earlier draft to include', '一并发送的原草案'), area('previous', options.previous, 'rows="4" maxlength="10000"')) : ''}
  <div class="row wrap">${Object.entries(opt)
    .map(([id, o]) => btn('fill-prompt', 'Bookmark', o.name, { data: { id }, c: 'meta' }))
    .join('')}${btn('keep-prompt', 'Plus', t('Save prompt', '保存提示词'), { c: 'textual', size: 14 })}</div>
  ${s.teams.length ? '<div class="row wrap team-presets"><small>' + t('Use a saved team', '使用已存分工') + '</small>' + s.teams.map((team) => btn('use-team', 'Users', team.name, { data: { id: team.id }, c: 'meta' })).join('') + '</div>' : ''}
  ${label(t('Workflow', '工作方式'), select('mode', modes(), (purpose === 'lookup' && prefs.mode === 'custom') || (prefs.mode === 'files' && purpose !== 'extract') || (prefs.mode === 'cross' && !['extract', 'calculate'].includes(purpose)) || (prefs.mode === 'dual' && purpose !== 'calculate') ? 'solo' : prefs.mode || 'solo'))}
  <div class="pair">${label(t('Writer', '主笔'), select('primary', who, front))}<div id="reviewer">${label(t('Reviewer', '复核'), select('reviewer', who, second))}</div></div>
  <div id="part-list">${parts}</div>
  <div id="manual">${check('gate', t('Pause for my approval before combining', '整合前等我确认'), true)}</div>
  <div class="pair">${label(t('If a step fails', '失败后交给'), select('fallback', { '': t('No fallback', '不切换'), ...who }, prefs.fallback || ''))}
  ${label(t('Attempts per step', '每步最多尝试'), select('attempts', { 1: '1', 2: '2', 3: '3' }, prefs.attempts || 1))}</div>
  <div id="effort-group" hidden>${label(t('DeepSeek reasoning for this task', '本次任务的 DeepSeek 推理'), select('effort', { off: t('Off', '关'), low: t('Low', '低'), high: t('High', '高'), max: t('Max', '最高') }, 'high'), t('Official Chat connection only. Reasoning can use more output tokens.', '仅作用于官方 Chat 连接。推理会占用输出额度。'))}</div>
  <div id="recheck-group">${ruleFields()}${check('recheck', t('If a check fails, let the same connection revise the final step once', '验收未通过或数字有疑点时，允许原连接自动修订最后一步一次'), false)}<small>${t('Uses an allowed attempt and the same budget.', '计入尝试次数和原预算。')}</small></div>
  <details><summary>${t('Save this workflow', '保存这套分工')}</summary>
  <div class="row wrap">${label(t('Name', '分工名称'), field('team-name', '', 'maxlength="120"'))}${btn('keep-team', 'Bookmark', t('Save team', '保存分工'))}</div>
  <small>${t('Saves roles, connection choices and retry settings on this computer. Review destinations each time.', '保存角色分工、所选连接和重试方式，不保留材料与本次需求。每次执行前请核对去向。')}</small>
  </details>
  <details><summary>${t('Estimated budget & timeout', '估算预算与超时')}</summary>
    <div class="pair">${label(t('Estimated USD ceiling', '预估美元上限'), field('budget', '', 'type="number" min="0.00001" step="any"'), t('Requires prices. Estimates only, cannot cap provider bills.', '需填费率。估算不能限制供应商账单。'))}
    ${label(t('Seconds / attempt', '每次超时秒数'), field('timeout', 180, 'type="number" min="10" max="1800"'))}</div>
    ${label(t('Max output tokens per API request', '每次 API 最大输出 token'), field('output', 2200, 'type="number" min="300" max="8192"'))}</details>
   <div id="send-controls">${scopeHTML(s, purpose)}</div>
   <div class="callout" role="status" id="scope-review"></div>
   ${check('consent', t('I allow these targets to process the request, selected evidence and intermediate drafts. CLI tools use their own configuration and may access this computer.', '同意以下连接处理需求、选中材料和中间草案。命令行沿用自身配置，可能访问本机。').replace('以下', '上述'), false, 'required')}</div>`
  dialog(t('Ask AI', '请 AI 协助'), html, cancel() + submit(t('Run', '开始执行'), 'Play'), {
    form: 'launch',
    c: 'medium',
  })
  const fields = $('dialog').querySelector('form').elements
  if (second !== front) fields.reviewer.dataset.chosen = 'true'
  scopeReview(s)
}
function planValues(s) {
  const form = $('dialog').querySelector('form')
  const data = formValues(form)
  const mode = data.mode
  const parts = Array.from({ length: 4 }, (_, i) => ({
    task: data['part' + i]?.trim(),
    profile: data['role' + i],
  })).filter((o) => o.task)
  const sources = s.toSend.filter((e) => (data.purpose === 'lookup' && e.table) || data['send-' + e.key])
  const stepCount =
    mode === 'files'
      ? new Set(sources.map((e) => e.ref?.source)).size
      : mode === 'solo'
        ? 1
        : mode === 'review'
          ? 2
          : ['cross', 'dual'].includes(mode)
            ? 3
            : mode === 'team'
              ? 4
              : parts.length + 2
  return {
    scope: s.report.id,
    routeRevision: data.routeRevision,
    purpose: data.purpose,
    previous: data.previous || '',
    digits: data.purpose === 'calculate' ? +data.digits : undefined,
    fields: data.purpose === 'extract' ? data.fields : undefined,
    mode,
    parts: mode === 'custom' ? parts : [],
    goal: data.goal,
    primary: data.primary,
    reviewer: ['files', 'solo'].includes(mode) ? '' : data.reviewer,
    gate: !!data.gate,
    fallback: data.fallback,
    attempts: +data.attempts,
    criteria:
      data.purpose === 'brief'
        ? {
            columns: data.columns,
            numeric: !!data.numeric,
            separator: data.separator,
            paragraphs: data.paragraphs,
            characters: data.characters,
            terms: data.terms,
          }
        : null,
    recheck: ['brief', 'extract'].includes(data.purpose) && data.attempts > 1 && !!data.recheck,
    effort: [
      data.primary,
      data.fallback,
      ...(['files', 'solo'].includes(mode) ? [] : [data.reviewer]),
      ...(mode === 'custom' ? parts.map((n) => n.profile) : []),
    ].some((i) => supportsEffort(usable(s).find((p) => p.id === i)))
      ? data.effort
      : 'off',
    cap: Math.min(40, stepCount * Number(data.attempts)),
    budget: data.budget,
    timeout: data.timeout,
    output: data.output,
    zh,
    sources,
  }
}
function scopeReview(s) {
  const v = planValues(s)
  $('reviewer').hidden = ['files', 'solo'].includes(v.mode)
  $('manual').hidden = !['team', 'custom'].includes(v.mode)
  $('part-list').hidden = v.mode !== 'custom'
  const ids = [
    ...new Set([v.primary, v.reviewer, v.fallback, ...v.parts.map((p) => p.profile)].filter(Boolean)),
  ]
  $('effort-group').hidden = !ids.some((i) => supportsEffort(usable(s).find((p) => p.id === i)))
  const lookup = v.purpose === 'lookup'
  const custom = $('dialog').querySelector('select[name=mode] option[value=custom]')
  custom.disabled = custom.hidden = lookup
  const extracting = v.purpose === 'extract'
  const cross = $('dialog').querySelector('select[name=mode] option[value=cross]')
  const byFile = $('dialog').querySelector('select[name=mode] option[value=files]')
  byFile.disabled = byFile.hidden = !extracting
  const counting = v.purpose === 'calculate'
  const dual = $('dialog').querySelector('select[name=mode] option[value=dual]')
  dual.disabled = dual.hidden = !counting
  cross.disabled = cross.hidden = !(extracting || counting)
  cross.textContent = counting
    ? t('Formula + independent estimate', '列式计算 + 独立试算')
    : t('Read twice → Check differences', '独立读两遍 → 只复核分歧')
  $('decimal-picker').hidden = v.purpose !== 'calculate'
  $('extract-picker').hidden = !extracting
  $('extract-picker').querySelector('textarea').disabled = !extracting
  $('delivery-rules').hidden = v.purpose !== 'brief'
  $('recheck-group').hidden = !['brief', 'extract'].includes(v.purpose)
  for (const e of $('recheck-group').querySelectorAll('input,select,textarea'))
    e.disabled = e.name === 'recheck' ? $('recheck-group').hidden : v.purpose !== 'brief'
  const endpoints = ids.map((i) => {
    const p = usable(s).find((p) => p.id === i)
    return p ? p.name + ' · ' + routeName(p.route) : t('Connection no longer available', '原连接已失效')
  })
  const numeric = $('dialog').querySelector('[name=numeric]')
  if (numeric) numeric.disabled = !v.criteria?.columns
  const previous = formPrevious()
  function formPrevious() {
    const box = $('dialog').querySelector('[name=previous]')
    if (box) box.closest('label').hidden = box.disabled = !['write', 'brief'].includes(v.purpose)
    return box && !box.disabled && box.value.trim()
  }
  $('scope-review').innerHTML =
    '<strong>' +
    (v.purpose === 'write'
      ? t('Request only · up to ', '起草内容 · 最多 ')
      : lookup
        ? t('Headers and ', '表头和 ') +
          Math.max(0, v.sources.length - 1) +
          ' / ' +
          fmt(s.report.sources.find((x) => x.id === s.lookupFile).rows.length) +
          t(' rows · up to ', ' 行 · 最多 ')
        : v.sources.length + t(' selected · up to ', ' 份选中 · 最多 ')) +
    v.cap +
    t(' attempts', ' 次尝试') +
    '</strong>' +
    fieldSummary(v.fields) +
    (v.mode === 'files'
      ? '<p>' +
        new Set(v.sources.map((e) => e.ref?.source)).size +
        t(
          ' documents. Each request includes the goal, field labels and selected excerpts from one document. Review results side by side.',
          ' 份材料。每次只发送任务、字段和一份材料的选中片段，完成后汇总核对。',
        ) +
        '</p>'
      : v.mode === 'dual'
        ? '<p>' +
          t(
            'Each connection independently supplies a formula. Arcbolt labels table columns for the reviewer and runs both formulas locally. If the formulas, source IDs or units differ, the writer reviews both suggestions with the original evidence. You can then choose any of the checked formulas.',
            '两路基于同一份材料独立列式，复核者会看到列编号。本机分别计算。算式、取数或单位不同时，将材料和两份方案交回主笔复核。之后可自行选择算式。',
          ) +
          '</p>'
        : v.mode === 'cross' && counting
          ? '<p>' +
            t(
              'The reviewer independently estimates a number using the selected material. Only different rounded results or units trigger another request to the writer with the excerpts and both suggestions. Only locally evaluated formulas can supply a number.',
              '复核者用所选材料独立试算。舍入后的结果或单位不同时，再把所选材料和两份建议发给主笔。最终数值只取自本机执行的算式。',
            ) +
            '</p>'
          : v.mode === 'cross'
            ? '<p>' +
              t(
                'Two independent reads of all selected passages. Both can use the same connection. If they disagree, the writer gets those fields, both suggestions and the passages again. Review all differences before using the table.',
                '两次独立阅读所选原文，可以用同一个模型。只有分歧项会连同双方建议、所选原文再次发给主笔。采用前需核对分歧。',
              ) +
              '</p>'
            : '') +
    (extracting && v.recheck
      ? '<p>' +
        t(
          'A recheck sends the selected passages again. It keeps located values and explicit blanks, and revisits only skipped or invalid answers.',
          '自动修订时再次发送所选片段，保留已定位的值和明确的留空项，只追问漏项或定位失败的内容。',
        ) +
        '</p>'
      : '') +
    criteriaSummary(v.criteria) +
    (v.recheck && v.mode !== 'files'
      ? '<p>' + t('Includes one optional revision after a local check.', '含一次可选的自动修订。') + '</p>'
      : '') +
    (previous ? '<p>' + t('Includes an earlier draft.', '含上方的原草稿。') + '</p>' : '') +
    '<p>' +
    endpoints.map(esc).join('<br>') +
    '<br>' +
    modelNotice() +
    '</p><small>' +
    t(
      'API steps make one request per attempt. A CLI call can use more.',
      'API 每次尝试发一条请求，CLI 内部可能产生多次请求。',
    ) +
    '</small>'
}
export const activeJobs = (j) => ['running', 'queued', 'stopping'].includes(j.state)
function progressHTML(j, report) {
  const lines = j.nodes
    .map(
      (
        n,
      ) => `<div class="step"><div class="row between"><strong>${esc(n.task || roles()[n.role])}</strong>${status(n.state)}</div>
    ${attemptLog(n, j)}
    ${
      n.result
        ? '<details ' +
          (n === j.nodes.at(-1) || j.state === 'waiting' ? 'open' : '') +
          '><summary>' +
          t('Read output', '查看内容') +
          '</summary>' +
          plannedHTML(j, n, report) +
          (n.result.lookup
            ? lookupView(j, n)
            : n.result.calculation
              ? calculationView(j, n)
              : n.result.extraction
                ? extractionView(j, n)
                : n.result.sections
                    .map(
                      (x, i) =>
                        '<p class="pre">' +
                        esc(x.text) +
                        '</p>' +
                        (x.formulas || []).map((f) => '<p class="arithmetic">' + esc(f) + '</p>').join('') +
                        '<div class="row wrap">' +
                        x.refs
                          .map((key) =>
                            btn('ref-detail', 'Quote', key, { c: 'meta', data: { key }, size: 13 }),
                          )
                          .join('') +
                        '</div>' +
                        warnings(n.result.notes, i + 1),
                    )
                    .join('')) +
          '</details>'
        : ''
    }
    </div>`,
    )
    .join('')
  const failed = j.nodes.filter((n) => n.state === 'failed')
  const advice = failed.map((n) => {
    const issue = n.issue || n.attempts.at(-1)?.issue
    const detail = {
      output: t('Shorten the request, or choose another model.', '请缩短要求或为这一步换个模型。'),
      budget: t('Check rates or adjust the estimate.', '可核对单价或调整预算。'),
      cap: t('Allow more attempts when resuming.', '继续时可追加尝试次数。'),
      auth: t('Check the key or switch connection for this step.', '核对密钥，或只给这一步更换连接。'),
      limit: t('Check quota or retry later.', '请核对额度，稍后再试。'),
      timeout: t(
        'Check service availability. The attempt may be billed.',
        '检查服务可用性，上次尝试可能已计费。',
      ),
    }
    return [n.task || roles()[n.role], issueName(issue), detail[issue]].filter(Boolean).join(' · ')
  })
  const help = {
    lookup: t(
      'Row references point to the data snapshot used for this request.',
      '行号对应本次请求使用的数据版本。',
    ),
    calculate: t(
      'The highlighted numbers are from your excerpts. Check what they refer to.',
      '高亮数字来自所选材料，请核对它们分别代表什么。',
    ),
    extract: t(
      'Exact matches still need a meaning check. Compare each highlight with its field label.',
      '定位原文不代表含义正确。请对照字段名检查高亮内容和上下文。',
    ),
    analysis: t(
      'Preview calculated locally from the suggested columns. Check the filters before accepting.',
      '按建议的字段在本机复算。采用前请核对指标、单位和筛选条件。',
    ),
    actions: t('Check each assignment before adding tasks.', '请逐条核对负责人、日期和原文。'),
    write: t('Written without source files. Review all details.', '本次起草未附带资料，请核对所有内容。'),
  }
  return `<p class="pre">${esc(j.goal)}</p><div class="row wrap">${status(j.state)}<small>${t('Used ' + j.calls + ' of ' + j.cap + ' attempts', '已用 ' + j.calls + ' 次，最多 ' + j.cap + ' 次')} · ${j.cost == null ? t('Cost unavailable', '费用未知') : t('Est. ', '预计花费 ') + esc(amount(j.cost))}</small></div>
  ${j.unknown > 0 ? '<p class="muted">' + t('Priced estimates · ', '已知预估 · ') + esc(amount(j.calls > j.unknown ? j.known : null)) + ' · ' + j.unknown + t(' unpriced · held ', ' 次费用未知 · 已预留 ') + esc(amount(j.reserved)) + '</p>' : ''}
  ${j.error ? '<div class="warning">' + (advice.length ? advice.map(esc).join('<br>') + '<details><summary>' + t('Details', '查看详情') + '</summary>' + esc(j.error) + '</details>' : esc(j.error)) + '</div>' : ''}
  <div id="read-ref"></div>${lines}<p class="muted">${help[j.purpose] || t('Citation IDs were checked. Confirm the meaning and numbers before using the draft.', '系统检查了引用编号。采用前请核对原文、数字和含义。')}</p>`
}
export async function viewFlow(s, id, update = false) {
  const job = await api('flow', { id })
  if (update && (!$('dialog').open || s.flow?.id !== id || !$('flow-state'))) return
  const apiStatus = activeJobs(job) ? waiting(s.info, id, t) : ''
  if (update && job.updated <= s.flow.updated && job.state === s.flow.state && s.flow.apiStatus === apiStatus)
    return
  job.apiStatus = apiStatus
  const expanded = update ? [...$('flow-state').querySelectorAll('.step details')].map((d) => d.open) : []
  const hadFocus = update ? document.activeElement.closest?.('[data-do]')?.dataset.do : null
  s.flow = job
  const active = activeJobs(job),
    awaitingReview = job.state === 'waiting'
  if (job.trial) return viewTrial(s, active, update, status)
  const actionable = ['failed', 'stopped', 'interrupted', 'waiting'].includes(job.state)
  const fields = !active ? '<p class="muted">' + modelNotice() + '</p>' : ''
  const footer = active
    ? btn('stop-flow', 'Square', t('Stop', '停止'), { c: 'danger', data: { id } })
    : actionable
      ? btn(
          'revise-step',
          'Play',
          awaitingReview ? t('Review next steps', '核对后续步骤') : t('Resume', '继续执行'),
          { c: 'primary' },
        )
      : job.state === 'review'
        ? btn('dismiss-flow', '', t('Discard draft', '放弃草案'), { data: { id } }) +
          btn('accept-flow', 'Check', t('Add to report', '加入成果'), { c: 'primary', data: { id } })
        : btn('close', 'Check', t('Done', '完成'), { c: 'primary' })
  const linked = s.report?.id === job.scope ? s.report : null
  const replace =
    job.state === 'review' && linked && job.purpose === 'analysis' && linked.views.length
      ? check(
          'replace-views',
          t('Replace current analyses (undo available)', '替换当前分析（可以撤销）'),
          false,
        )
      : ''
  const scroll = update ? $('dialog').querySelector('.dlg-body')?.scrollTop || 0 : 0
  dialog(
    aims()[job.purpose] + ' · ' + modes()[job.mode],
    field('routeRevision', s.info.routeRevision, 'type="hidden"') +
      '<div id="flow-state">' +
      (apiStatus ? '<p class="muted" role="status">' + esc(apiStatus) + '</p>' : '') +
      documentTable(job) +
      progressHTML(job, linked) +
      figureNotice(job) +
      '</div>' +
      replace +
      fields,
    footer,
    { c: 'medium' },
  )
  const figureBox = $('dialog').querySelector('[name=checkedFigures]')
  if (figureBox) {
    const accept = $('dialog').querySelector('[data-do=accept-flow]')
    const save = $('dialog').querySelector(
      '[data-do=save-fields],[data-do=save-calculation],[data-do=save-lookup]',
    )
    accept.disabled = true
    if (save) save.disabled = true
    figureBox.addEventListener('change', () => {
      accept.disabled = !figureBox.checked
      if (save) save.disabled = !figureBox.checked
    })
  }
  if (update) {
    if (active)
      $('flow-state')
        .querySelectorAll('.step details')
        .forEach((d, i) => {
          if (expanded[i] !== undefined) d.open = expanded[i]
        })
    if (hadFocus)
      $('dialog')
        .querySelector('[data-do="' + hadFocus + '"]')
        ?.focus({ preventScroll: true })
    $('dialog').querySelector('.dlg-body').scrollTop = scroll
  }
}
export async function refreshFlow(s) {
  if ($('flow-state') && s.flow && activeJobs(s.flow)) return viewFlow(s, s.flow.id, true)
}

function editTool(s, x = {}) {
  s.editTool = x
  dialog(
    t('MCP server', 'MCP 服务'),
    '<p class="warning">' +
      toolHint() +
      '</p>' +
      label(t('Name', '名称'), field('name', x.name, 'required maxlength="80" autofocus')) +
      label(
        t('Transport', '连接方式'),
        select(
          'tool-mode',
          { http: 'Streamable HTTP', stdio: t('Local program', '本机程序') },
          x.mode || 'http',
        ),
      ) +
      label(
        t('URL or command, no secrets', '地址或命令，不要包含密钥'),
        field('target', x.url || x.command, 'required maxlength="1000"'),
      ),
    (x.id ? mini('tool-remove', 'Trash2', t('Delete', '删除'), { id: x.id }) : '') +
      cancel() +
      submit(t('Save only', '仅保存')),
    { form: 'tool' },
  )
}
async function listTools(s, item) {
  s.tool = item
  const target = item.url || item.command
  const title = t('Allow tool discovery?', '允许列出工具？')
  confirmAction(title, toolHint() + '\n\n' + target, async () => {
    toast(t('Connecting…', '正在连接…'))
    const tools = await api('tool-use', { id: item.id, target, confirm: true })
    s.tools = tools
    const rows = tools
      .map((x, i) =>
        btn('tool-config', 'Boxes', x.name, {
          data: { i },
          c: 'option',
          tip: x.description,
          after: icon('ChevronRight', 16),
        }),
      )
      .join('')
    dialog(item.name, rows || '<p>' + t('No tools returned.', '未返回工具。') + '</p>')
  })
}
function toolConfig(s, i) {
  const tool = s.tools[i]
  s.pick = tool
  dialog(
    tool.name,
    '<p>' +
      esc(tool.description) +
      '</p><pre>' +
      esc(tool.inputSchema) +
      '</pre>' +
      label(t('Arguments (JSON)', '参数（JSON）'), area('args', '{}', 'rows="6" maxlength="8000"')) +
      '<p class="warning">' +
      esc(s.tool.url || s.tool.command) +
      '</p>' +
      check(
        'approve',
        t(
          'I reviewed these arguments and allow this call, including any side effects.',
          '我已核对参数，允许这次调用及其可能产生的操作。',
        ),
        false,
        'required',
      ),
    cancel() + submit(t('Call once', '调用一次'), 'Play'),
    { form: 'tool-run' },
  )
}
export function agentEvents(s, { acceptDraft, refresh, navigate, save, append, openReport, showHome }) {
  const profile = (id) => s.info.profiles.find((x) => x.id === id)
  const tool = (id) => s.info.tools.find((x) => x.id === id)
  const actions = {
    pace: (_, button) => slowRequests(button),
    'edit-limits': () =>
      dialog(t('Request limits', '请求上限'), limitsFields(s.info, t), cancel() + submit(t('Save', '保存')), {
        form: 'api-limits',
      }),
    'try-model': () => startTrial(s, choices(s)),
    'repeat-trial': () => startTrial(s, choices(s), true),
    'save-trial': () => saveTrial(s.flow),
    connection: () => connectionForm(s),
    'edit-connection': ({ id }) => connectionForm(s, profile(id)),
    preset: ({ index }) => connectionForm(s, presets[+index]),
    'hf-routes': () => hubDirectory(s),
    'route-use': ({ index }) => connectionForm(s, routeValues(s.routes[+index])),
    'duplicate-connection': ({ id }) => {
      const p = exportProfile(profile(id))
      connectionForm(s, { ...p, name: t('Copy · ', '副本 · ') + p.name.slice(0, 47) })
    },
    prefer: async ({ id }) => {
      const set = s.info.preferred !== id
      await api('prefer', { id: set ? id : '' })
      await refresh()
      toast(
        set
          ? t('Default for new reports. Existing choices are kept.', '已设为新成果默认主笔，保留已有选择。')
          : t('Default cleared', '已取消默认主笔'),
      )
    },
    'remove-connection': ({ id }) =>
      confirmAction(
        t('Delete connection?', '删除连接？'),
        profile(id).name,
        async () => {
          await api('unprofile', { id, routeRevision: s.editRevision })
          await refresh()
        },
        t('Delete', '删除'),
        true,
      ),
    'export-connection': ({ id }) =>
      download(
        'connection.arcbolt.json',
        new Blob([JSON.stringify(exportProfile(profile(id)), null, 2)], { type: 'application/json' }),
      ),
    models: async () => {
      const values = connectionData(s)
      const target = $('model-list')
      const token = (s.lastCatalog = Symbol())
      target.textContent = t('Loading…', '正在读取…')
      try {
        const list = await api('models', values)
        if (!target.isConnected || token !== s.lastCatalog) return
        s.models = list
        target.innerHTML =
          field(
            'model-query',
            '',
            'type="search" aria-label="' +
              t('Filter models', '筛选模型') +
              '" placeholder="' +
              list.length +
              t(' models', ' 个模型') +
              '"',
          ) +
          '<div id="matches">' +
          modelList(s) +
          '</div>'
        target.querySelector('input').focus()
      } catch (e) {
        if (target.isConnected && token === s.lastCatalog) target.textContent = connectionProblem(e, true)
      }
    },
    'use-model': ({ model }) => {
      $('dialog').querySelector('[name=model]').value = model
      resetProbe(s, true)
    },
    probe: async () => {
      const values = connectionData(s)
      resetProbe(s)
      const token = (s.lastProbe = Symbol())
      const target = $('probe-result')
      target.textContent = t('Sending one short request…', '发送一条测试请求…')
      try {
        const got = await api('probe', values)
        if (!target.isConnected || token !== s.lastProbe) return
        target.classList.add('test-ok')
        target.textContent =
          t('Connected', '已连通') +
          ' · ' +
          values.model +
          (got.reported ? t(' · reported ', ' · 服务自报 ') + got.reported : '') +
          ' · ' +
          got.ms +
          ' ms · ' +
          (got.usage.input ?? '?') +
          ' / ' +
          (got.usage.output ?? '?') +
          ' tokens'
      } catch (e) {
        if (!target.isConnected || token !== s.lastProbe) return
        target.classList.add('test-error')
        target.textContent = connectionProblem(e)
      }
    },
    'choose-formula': async ({ step }) => {
      const { id, ticket } = s.flow
      await api('flow-formula', { id, ticket, step })
      if (s.flow?.id !== id || !$('dialog').open) return
      await viewFlow(s, id)
      $('formula-compare')?.scrollIntoView({ block: 'start' })
    },
    'lookup-ref': ({ key }) => {
      const block = $('read-ref')
      block.innerHTML = inspectLookup(s.flow, key)
      block.tabIndex = -1
      block.focus({ preventScroll: true })
      block.scrollIntoView({ block: 'nearest' })
    },
    'save-lookup': () =>
      saveLookup(s.flow, $('dialog').querySelector('[name=checkedFigures]')?.checked === true),
    'save-calculation': () =>
      saveCalculation(s.flow, $('dialog').querySelector('[name=checkedFigures]')?.checked === true),
    'field-detail': ({ step, field }) => {
      const node = s.flow.nodes.find((n) => n.id === step)
      const value = node.result.extraction.find((item) => item.id === field)
      const block = $('read-ref')
      block.innerHTML =
        '<div class="callout"><strong>' +
        esc(node.task + ' · ' + value.label) +
        '</strong>' +
        fieldPassage(value, s.flow.sources) +
        '</div>'
      block.tabIndex = -1
      block.focus({ preventScroll: true })
      block.scrollIntoView({ block: 'nearest' })
    },
    'save-fields': () =>
      saveFields(s.flow, $('dialog').querySelector('[name=checkedFigures]')?.checked === true),
    'fix-figures': () => {
      const last =
        s.flow.mode === 'files' ? s.flow.nodes.find((n) => n.result?.notes?.length) : s.flow.nodes.at(-1)
      if (s.flow.purpose === 'lookup')
        return reviseForm(s, choices(s), last.id, {
          feedback: t(
            'Recheck the columns, conditions and rows against the question.',
            '请逐项核对问题中的列、条件和行。',
          ),
        })
      if (s.flow.purpose === 'calculate')
        return reviseForm(s, choices(s), last.id, {
          feedback: t(
            'Check the period, selected numbers, sign, operation and reporting unit.',
            '重新核对日期、取数、正负号、运算和单位。',
          ),
        })
      if (s.flow.purpose === 'extract')
        return reviseForm(s, choices(s), last.id, {
          feedback: t(
            'Revisit the entire field list. Keep absent information blank and use only exact values in the approved excerpts.',
            '重新检查全部字段。仅使用所选片段的连续原文，不明确的值仍留空。',
          ),
        })
      const ids = last.result.notes.map((n) => n.section).join(', ')
      const issues = last.result.notes.flatMap((n) => n.criteria || [])
      const feedback = issues.length
        ? (
            t(
              'Revise the final answer. Also check the figures against the sources. ',
              '按原要求修订，核对数字和出处。',
            ) + issues.map(describeIssue).join(' / ')
          ).slice(0, 1480)
        : t(
            'Recheck amounts in paragraph(s) ' +
              ids +
              '. Quote exact source values, units and direction. Distinguish the total from the change and remove unsupported estimates.',
            '请重新核对第 ' +
              ids +
              ' 段的数字。按原始材料保留精确数值、单位和增减方向，区分合计与差额，去掉无依据的估算。',
          )
      reviseForm(s, choices(s), last.id, { feedback })
    },
    'revise-step': ({ step }) => reviseForm(s, choices(s), step),
    'back-flow': () => viewFlow(s, s.flow.id),
    'edit-revision': () => reviseForm(s, choices(s), s.reviseValues.step, s.reviseValues),
    'ask-change': ({ key }) =>
      assignment(s, {
        change: key,
        goal: t(
          'Explain the selected edit and what needs to be confirmed. If only summary data is selected, stay at that level.',
          '解释勾选的这处变动，列出待确认事项。如果只选了摘要，请仅说明整体变化。',
        ),
      }),
    ask: () => assignment(s),
    'ask-table': () => assignment(s, { purpose: 'lookup' }),
    'lookup-range': () => {
      const form = $('dialog').querySelector('form')
      const entry = form.elements['lookup-from']
      requireThat(
        entry.value && entry.checkValidity(),
        t('Choose a valid record number.', '请选择有效的起始记录。'),
      )
      s.lookupStart = Number(entry.value) - 1
      $('send-controls').innerHTML = scopeHTML(s, 'lookup')
      form.elements.consent.checked = false
      scopeReview(s)
    },
    'filter-scope': () => {
      const form = $('dialog').querySelector('form')
      const q = form.elements['scope-query'].value.trim()
      $('send-controls').innerHTML = scopeHTML(s, form.elements.purpose.value, q)
      form.elements.consent.checked = false
      scopeReview(s)
    },
    'toggle-refs': () => {
      const checks = [...document.querySelectorAll('.ref-toggle')],
        on = !checks.every((c) => c.checked)
      for (const c of checks) c.checked = on
      $('dialog').querySelector('[name=consent]').checked = false
      scopeReview(s)
    },
    'fill-prompt': ({ id }) => {
      const n = $('dialog').querySelector('[name=goal]')
      n.value = s.prompts[id].text
      onInput(n)
    },
    'keep-prompt': async () => {
      const text = $('dialog').querySelector('[name=goal]').value.trim()
      if (!text) return
      await addMethod(s, { schema: 'arcbolt.prompt/1', name: cut(text, 16), text })
      $('dialog').querySelector('[data-do=keep-prompt] span').textContent = t('Saved locally', '已在本机保存')
    },
    'use-team': ({ id }) => {
      const team = s.teams.find((x) => x.id === id),
        who = choices(s)
      requireThat(
        team &&
          [team.primary, team.reviewer, team.fallback, ...team.parts.map((p) => p.profile)]
            .filter(Boolean)
            .every((v) => who[v]),
        t(
          'A saved connection is unavailable. Check Models & tools first.',
          '分工所需的连接已失效，请先检查「模型与工具」。',
        ),
      )
      const fields = $('dialog').querySelector('form').elements
      requireThat(
        team.mode === 'files'
          ? fields.purpose.value === 'extract'
          : team.mode === 'dual'
            ? fields.purpose.value === 'calculate'
            : team.mode !== 'cross' || ['extract', 'calculate'].includes(fields.purpose.value),
        team.mode === 'files'
          ? t('Select extraction first.', '请先选择字段提取。')
          : team.mode === 'dual'
            ? t('Select calculation first.', '请先选择列式计算。')
            : t('Select extraction or calculation first.', '请先选择字段提取或列式计算。'),
      )
      for (const key of ['mode', 'primary', 'reviewer', 'fallback', 'attempts']) fields[key].value = team[key]
      if (!team.reviewer) fields.reviewer.value = team.primary
      fields.reviewer.dataset.chosen = team.reviewer ? 'true' : ''
      fields.gate.checked = team.gate
      if (fields.attempts.value === '1') fields.recheck.checked = false
      fields.consent.checked = false
      for (let i = 0; i < 4; i++) {
        fields['part' + i].value = team.parts[i]?.task || ''
        fields['role' + i].value = team.parts[i]?.profile || team.primary
        fields['role' + i].dataset.chosen = team.parts[i]?.profile ? 'true' : ''
      }
      scopeReview(s)
    },
    'keep-team': async () => {
      const name = $('dialog').querySelector('[name=team-name]').value.trim()
      requireThat(name, t('Enter a name.', '请输入分工名称。'))
      const v = planValues(s)
      requireThat(
        v.mode !== 'custom' || v.parts.length >= 2,
        t('Add at least two assignments.', '至少填写两项分工。'),
      )
      await addMethod(s, { ...v, schema: 'arcbolt.team/1', name })
      $('dialog').querySelector('[data-do=keep-team] span').textContent = t('Saved locally', '已在本机保存')
    },
    'open-flow': ({ id }) => viewFlow(s, id),
    'stop-flow': async ({ id }) => {
      await api('flow-stop', { id })
      await viewFlow(s, id)
    },
    'delete-flow': ({ id }) =>
      confirmAction(
        t('Delete execution record?', '删除执行记录？'),
        t(
          'This deletes the stored task excerpts and outputs. Saved reports are unchanged.',
          '将删除此任务的材料摘录和模型输出，保留已保存的成果。',
        ),
        async () => {
          await api('flow-remove', { id })
          await refresh()
        },
        t('Delete', '删除'),
        true,
      ),
    'ref-detail': ({ key }) => {
      const e = s.flow.sources.find((x) => x.key === key)
      const box = $('read-ref')
      box.innerHTML = '<div class="callout">' + excerpt(e) + '</div>'
      box.scrollIntoView({ block: 'nearest' })
    },
    'dismiss-flow': async ({ id }) => {
      await api('flow-review', { id, ticket: s.flow.ticket, result: 'dismissed' })
      close()
      await refresh()
    },
    'accept-flow': async ({ id: jobId }) => {
      const flow = s.flow
      requireThat(flow?.id === jobId && flow.scope, t('Open the linked report first.', '请先打开对应成果。'))
      if (s.report?.id !== flow.scope) {
        await openReport(flow.scope)
        return viewFlow(s, jobId)
      }
      const last = flow.mode === 'files' ? groupedExtraction(flow) : chosenStep(flow)
      const result = last.result
      if (flow.purpose === 'lookup')
        requireThat(
          s.report.revision === flow.revision && !s.dirty,
          t('The table or report has changed. Run the question again.', '表格或成果已有改动，请重新查表。'),
        )
      flow.figuresReviewed = $('dialog').querySelector('[name=checkedFigures]')?.checked === true
      requireThat(
        !['brief', 'extract', 'calculate', 'lookup'].includes(flow.purpose) ||
          !result.notes?.length ||
          flow.figuresReviewed,
        t('Review the warnings first.', '请先逐项核对提示。'),
      )
      const d = s.report,
        accepted = d.accepted || []
      let target = ''
      if (!accepted.includes(jobId) && !d.drafts.some((x) => x.id === jobId)) {
        const track = (doc) => {
          ;(doc.accepted ??= []).push(jobId)
        }
        if (result.views) {
          const replace = $('dialog').querySelector('[name=replace-views]')?.checked
          const newViews = previewSettings(d, result).map((x) => x.v)
          requireThat(
            (replace ? 0 : d.views.length) + newViews.length <= 12,
            t('Up to 12 analyses. Remove older views first.', '最多 12 张分析表，请先删除旧分析。'),
          )
          target = '#v-' + newViews[0].id
          await acceptDraft(
            flow,
            (doc) => {
              track(doc)
              doc.views = replace ? newViews : [...doc.views, ...newViews]
            },
            true,
          )
        } else if (result.items) {
          const items = newTasks(d, flow)
          requireThat(
            items.length,
            t(
              'No new tasks found. Close the draft or review the existing list.',
              '没有新的事项，可放弃草案或查看现有清单。',
            ),
          )
          requireThat(d.actions.length + items.length <= 2000, t('Action list is full.', '行动清单已满。'))
          await acceptDraft(flow, (doc) => {
            track(doc)
            doc.actions.push(...items)
          })
          target = '.actions-block'
        } else {
          const sections = result.sections.map((a) => ({
            text: result.calculation ? flow.goal + '\n' + a.text : a.text,
            formulas: a.formulas || [],
            evidence: a.refs.map((key) => {
              const e = flow.sources.find((e) => e.key === key)
              return e.ref &&
                !d.sources.some(
                  (src) =>
                    src.id === e.ref.source && (src.units || src.rows).some((r) => r.line === e.ref.line),
                )
                ? { ...e, ref: null }
                : e
            }),
          }))
          requireThat(d.drafts.length < 50, t('Remove an older draft first.', '请先删除一份旧草稿。'))
          await acceptDraft(flow, (doc) => {
            track(doc)
            doc.drafts.push({
              id: jobId,
              by:
                flow.mode === 'files'
                  ? t('Separate extraction by document', '逐份提取，每份一行')
                  : last.result.local
                    ? last.result.calculation
                      ? flow.mode === 'dual'
                        ? t('Two independent formulas', '双算式核对')
                        : t('Formula + independent estimate', '列式计算 + 独立试算')
                      : t('Two independent reads', '两次独立阅读')
                    : last.attempts.at(-1).label,
              sections,
              ungrounded: flow.purpose === 'write',
              stale: doc.updated > flow.created,
            })
          })
          target = '.draft-section'
        }
      } else
        await api('flow-review', {
          id: jobId,
          ticket: flow.ticket,
          result: 'accepted',
          figuresReviewed: flow.figuresReviewed,
        })
      close()
      await refresh()
      if (target)
        Array.from(document.querySelectorAll(target))
          .at(-1)
          ?.scrollIntoView({ block: 'start', behavior: 'instant' })
    },
    'tool-edit': ({ id }) => editTool(s, tool(id)),
    'tool-list': ({ id }) => listTools(s, tool(id)),
    'tool-config': ({ i }) => toolConfig(s, +i),
    'tool-remove': async ({ id }) => {
      await api('tool-setup', { id, remove: true })
      close()
      await refresh()
    },
    'tool-attach': async () => {
      const input = makeText(s.tool.name + ' · ' + s.pick.name, s.toolText)
      close()
      await showHome()
      s.sources = allowSources([...s.sources, input])
      await navigate('new')
    },
  }
  const forms = {
    'api-limits': async (form) => {
      await api('parallel', requestValues(form))
      close()
      await refresh()
      toast(t('Request limits saved', '已保存请求上限'))
    },
    trial: async (form) => {
      const job = await launchTrial(s, form)
      await viewFlow(s, job.id)
      await refresh()
    },
    connection: async () => {
      const x = connectionData(s)
      if (!x.key && !x.secret && !x.sessionOnly && x.url.startsWith('https:')) x.sessionOnly = true
      await api('profile', x)
      close()
      await refresh()
      toast(t('Connection saved', '已保存连接'))
    },
    launch: async () => {
      const data = planValues(s)
      const f = $('dialog').querySelector('form')
      requireThat(
        f.elements.consent.checked,
        t('Review the destinations before continuing.', '请先确认发送范围。'),
      )
      requireThat(
        !data.fallback || data.attempts > 1,
        t('A fallback needs two or more attempts.', '选择备用连接时至少允许两次尝试。'),
      )
      await save()
      requireThat(
        data.purpose === 'write' || data.sources.length,
        t('Select evidence first.', '请先勾选一份材料。'),
      )
      if (data.purpose === 'lookup') {
        requireThat(data.sources.length > 1, t('Select at least one row.', '请至少勾选一行。'))
        const from = $('dialog').querySelector('[name=lookup-from]')
        requireThat(
          !from || Number(from.value) === s.lookupStart + 1,
          t('Preview the new range before running.', '请先预览新的记录范围。'),
        )
      }
      const job = await api('flow-create', { ...data, revision: s.report.revision })
      const { primary, reviewer, fallback, mode, attempts } = data
      localSet('roles-' + s.report.id, { primary, reviewer, fallback, mode, attempts })
      await viewFlow(s, job.id)
      await refresh()
    },
    revise: (form) => checkRevision(s, form),
    resume: async (form) => {
      const job = await applyRevision(s, form)
      await viewFlow(s, job.id)
      await refresh()
    },
    tool: async (form) => {
      const v = formValues(form)
      await api('tool-setup', {
        id: s.editTool.id,
        name: v.name,
        mode: v['tool-mode'],
        url: v.target,
        command: v.target,
      })
      close()
      await refresh()
    },
    'tool-run': async (form) => {
      const result = await api('tool-use', {
        id: s.tool.id,
        target: s.tool.url || s.tool.command,
        tool: s.pick.name,
        args: formValues(form).args,
        confirm: form.elements.approve.checked,
      })
      s.toolText = result
      dialog(
        t('Tool result', '工具结果'),
        '<pre>' + esc(result) + '</pre>',
        cancel() + btn('tool-attach', 'Paperclip', t('Use as new input', '作为新材料'), { c: 'primary' }),
      )
    },
  }
  function onInput(node) {
    if (node.form?.dataset.submit === 'trial' && node.name !== 'consent') updateTrial(s, node.form, node.name)
    if (node.name === 'preset-query') $('preset-list').innerHTML = presetResults(node.value)
    if (node.name === 'model-query') $('matches').innerHTML = modelList(s, node.value)
    if (node.name === 'find-profile') {
      s.connectionQuery = node.value
      $('connection-list').innerHTML = connections(s, node.value)
    }
    if (['route-search', 'route-order'].includes(node.name)) showRoutes(s)
    if (node.form?.dataset.submit === 'connection') {
      const changed = ['url', 'protocol'].includes(node.name)
      const creds = ['key', 'secret', 'clearSecret'].includes(node.name)
      if (node.name === 'clearSecret' && node.checked) node.form.elements.secret.value = ''
      if (node.name === 'secret' && node.value && node.form.elements.clearSecret)
        node.form.elements.clearSecret.checked = false
      if (changed) {
        node.form.elements.secret.value = ''
        node.form.elements.key.value = ''
      }
      if (changed || creds || ['model', 'output'].includes(node.name)) resetProbe(s, changed || creds)
    }
    if (node.form?.dataset.submit === 'launch' && node.name !== 'consent') {
      node.form.elements.consent.checked = false
      if (/^(?:reviewer|role[0-3])$/.test(node.name)) node.dataset.chosen = 'true'
      if (node.name === 'primary') {
        for (const key of ['reviewer', 'role0', 'role1', 'role2', 'role3']) {
          const target = node.form.elements[key]
          if (!target.dataset.chosen) target.value = node.value
        }
      }
      if (node.name === 'lookup-source') {
        s.lookupFile = node.value
        s.lookupStart = 0
        $('send-controls').innerHTML = scopeHTML(s, 'lookup')
      }
      if (node.name === 'purpose') {
        if (
          (!['extract', 'calculate'].includes(node.value) && node.form.elements.mode.value === 'cross') ||
          (node.value === 'lookup' && node.form.elements.mode.value === 'custom') ||
          (node.value !== 'extract' && node.form.elements.mode.value === 'files') ||
          (node.value !== 'calculate' && node.form.elements.mode.value === 'dual')
        )
          node.form.elements.mode.value = 'solo'
        const goal = node.form.elements.goal
        if (
          goal.value === suggestedGoal(s.purpose) ||
          (node.value === 'extract' && goal.value === s.report.goal)
        )
          goal.value = suggestedGoal(node.value)
        s.purpose = node.value
        $('send-controls').innerHTML = scopeHTML(s, node.value)
      }
      if (node.name === 'recheck' && node.checked && node.form.elements.attempts.value === '1')
        node.form.elements.attempts.value = '2'
      if (node.name === 'attempts' && node.value === '1') node.form.elements.recheck.checked = false
      if (node.name === 'fallback' && node.value && node.form.elements.attempts.value === '1')
        node.form.elements.attempts.value = '2'
      scopeReview(s)
    }
  }
  return { actions, forms, onInput }
}
