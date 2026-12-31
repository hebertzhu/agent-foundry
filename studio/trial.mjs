import { t, esc, fmt, timestamp, requireThat } from './common.mjs'
import { $, dialog, btn, field, label, select, check, cancel, submit, formValues } from './ui.mjs'
import { routeName, modelNotice, issueName } from './observations.mjs'
import { api } from './storage.mjs'
import { download } from './delivery.mjs'

const index = (n) => String(n).padStart(2, '0')
export const trialName = (n) => t('Order trial ', '订单试跑 ') + index(n)
const names = () => [
  t('Old units', '原数量'),
  t('New units', '新数量'),
  t('Old total', '原总额'),
  t('New total', '新总额'),
  t('Change', '总变化'),
  t('From volume', '数量影响'),
  t('From price', '单价影响'),
]
const efforts = () => ({
  off: t('Off', '关'),
  low: t('Low', '低'),
  high: t('High', '高'),
  max: t('Max', '最高'),
})
export const supportsEffort = (p) =>
  p?.protocol === 'chat' && /^https:\/\/api\.deepseek\.com(?:\/|$)/i.test(p.url || '')
const orderInfo = (row) => {
  const [a, b, n, extra, mode, old, now] = row
  const rule = {
    ceil: t('Round up', '向上取整'),
    floor: t('Round down', '向下取整'),
    round: t('Round half up', '四舍五入'),
  }[mode]
  return `<div class="trial-order"><div><small>${t('Stores', '门店数')}</small><strong>${fmt(a)} → ${fmt(b)}</strong></div>
    <div><small>${t('Price per unit · USD', '单价 · 美元')}</small><strong>${esc(old)} → ${esc(now)}</strong></div>
    <div><small>${t('Per store + reserve', '每店数量和预留')}</small><strong>${fmt(n)} + ${esc(extra)}%</strong></div>
    <p>${rule}${t(' once for the whole order. Round each bill to cents.', '，整单只取整一次。每笔金额按美分四舍五入。')}</p></div>`
}
function preview({ row, goal, sources }) {
  return (
    orderInfo(row) +
    `<details class="trial-evidence"><summary>${t('Read the assignment and inputs', '查看英文任务与两份输入')}</summary>
    <p lang="en">${esc(goal)}</p>
    ${sources.map((s) => `<strong>${esc(s.key)} · ${s.key === 'S1' ? t('Order parameters', '订单参数') : t('Calculated by Arcbolt', '本机复算明细')}</strong><pre lang="en">${esc(s.text)}</pre>`).join('')}
    </details>`
  )
}

export async function startTrial(s, choices, again = false) {
  const all = Object.keys(choices)
  const title = t('Try my model', '用我的模型试跑')
  if (!all.length)
    return dialog(
      title,
      `<p>${t('Add an API connection or set up a supported local CLI to run this public order.', '先添加一个 API 连接，或配置可用的本机命令行，就能试跑公开订单。')}</p>`,
      cancel() + btn('connection', 'Plus', t('Add connection', '添加连接'), { c: 'primary' }),
    )
  const prior = again ? s.flow : null
  const primary = [prior?.nodes[0]?.profile, s.info.preferred, all[0]].find((x) => all.includes(x))
  const order = prior?.order || 2
  const revision = s.info.routeRevision
  const cases = await api('trial-preview', {})
  if (revision !== s.info.routeRevision)
    throw Error(t('Connections changed. Open the trial again.', '连接已变化，请重新打开试跑。'))
  s.trialCases = cases
  dialog(
    title,
    field('routeRevision', revision, 'type="hidden"') +
      `<div class="trial">
    <p>${t('Can the same model deliver a correct purchase order with and without help? Compare seven values, formatting and sources.', '同一个模型，自己算和先用工具算，交付会差在哪？逐项核对七个数、格式和引用。')}</p>
    <div class="trial-pick">
    ${label(t('Connection', '连接'), select('primary', choices, primary))}
    ${label(t('Public order', '公开订单'), select('order', Object.fromEntries(cases.map((c) => [c.number, index(c.number) + ' / ' + cases.length])), order))}
    </div>
    <div id="trial-effort" hidden>${label(t('DeepSeek reasoning', 'DeepSeek 推理'), select('effort', efforts(), prior?.trial.effort || 'off'))}</div>
    <div id="trial-preview"></div>
    <div class="trial-paths">
      <div><strong>${t('Model alone', '模型独算')}</strong><p>${t('Only order parameters (S1). One attempt.', '只给原始参数 S1，尝试一次。')}</p></div>
      <div><strong>${t('With Arcbolt', '本机复算后交给模型')}</strong><p>${t('Also gets the calculated values (S2) and format checks. One retry allowed.', '加上已算好的 S2 和格式要求，最多重试一次。')}</p></div>
    </div>
    <p class="muted">${t('Only this example is sent. No project or personal files. Each CLI invocation can make several requests.', '工作台只发送本例，不附带项目和个人文件。命令行内部可能多次请求。')}</p>
    <div class="trial-route" id="trial-dest"></div>
    ${check('consent', t('Allow up to 3 calls to this connection. Charges may apply.', '同意向此连接发起最多 3 次调用，可能产生费用。'), false, 'required')}
  </div>`,
    cancel() + submit(t('Run both', '开始对照'), 'Play'),
    { form: 'trial', c: 'medium' },
  )
  updateTrial(s, $('dialog').querySelector('form'))
}

export function updateTrial(s, form, changed) {
  const { primary, order, effort, consent } = form.elements
  const p = s.info.profiles.find((p) => p.id === primary.value)
  const reasoning = supportsEffort(p)
  consent.checked = false
  if (changed === 'primary') effort.value = 'off'
  $('trial-effort').hidden = !reasoning
  $('trial-dest').textContent =
    routeName(p?.route) + (reasoning ? ' · ' + t('Reasoning ', '推理') + efforts()[effort.value] : '')
  if (!changed || changed === 'order')
    $('trial-preview').innerHTML = preview(s.trialCases[Number(order.value) - 1])
}

export async function launchTrial(s, form) {
  const { primary, effort, order, routeRevision } = formValues(form)
  requireThat(form.elements.consent.checked, t('Check the destination first.', '请先核对发送范围。'))
  const p = s.info.profiles.find((p) => p.id === primary)
  return api('trial-start', {
    primary,
    order,
    routeRevision,
    effort: supportsEffort(p) ? effort : 'off',
    confirm: true,
  })
}

const yes = (x) => (x ? t('Pass', '通过') : t('Check', '需核对'))
const short = (arm) => (arm === 'direct' ? t('Alone', '独算') : t('Assisted', '辅助'))
function cells(receipt) {
  const fields = names()
  const score = (arm) => receipt[arm].score
  const got = (arm, i) => {
    const item = score(arm)
    const text = item?.values[i]
    const correct = item?.fields[i]
    if (text == null) return '<td>—</td>'
    const mark = !item ? '' : !correct ? '× ' : text !== receipt.expected[i] ? '≈ ' : ''
    return `<td class="${!item ? '' : !correct ? 'trial-warn' : mark ? 'trial-note' : ''}">${mark}${esc(text ?? '—')}</td>`
  }
  const blank = (item, key) => (!item ? '—' : yes(item[key]))
  return `<table class="trial-result">
  <caption>${t('Quantities and USD amounts', '数量与金额（美元）')}</caption>
  <thead><tr><th scope="col">${t('Field', '字段')}</th><th scope="col">${t('Local', '本机')}</th><th scope="col">${short('direct')}</th><th scope="col">${short('guided')}</th></tr></thead>
  <tbody>${fields.map((name, i) => `<tr><th scope="row">${name}</th><td>${esc(receipt.expected[i])}</td>${got('direct', i)}${got('guided', i)}</tr>`).join('')}
  ${[
    ['format', t('Format', '格式')],
    ['cited', t('Sources', '引用')],
  ]
    .map(
      ([k, label]) =>
        `<tr><th scope="row">${label}</th><td>—</td>${['direct', 'guided'].map((arm) => `<td class="${score(arm) && !score(arm)[k] ? 'trial-warn' : ''}">${blank(score(arm), k)}</td>`).join('')}</tr>`,
    )
    .join('')}
  </tbody></table>`
}

function summary(receipt, arm, status) {
  const { score, calls, state, ms } = receipt[arm]
  const pass = score?.pass
  const label = score
    ? pass
      ? t('Ready', '全部符合')
      : !score.readable
        ? t('Check format', '核对格式')
        : score.numeric
          ? t('Check delivery', '核对格式或引用')
          : t('Check values', '核对数字')
    : null
  return `<div class="trial-grade"><strong>${short(arm)}</strong>
    <span>${label ? `<b class="${pass ? 'trial-pass' : 'trial-warn'}">${label}</b>` : status(state)}</span>
    <p>${score ? (!score.aligned ? t('No seven-column row', '未按七列交付') : !score.readable ? t('Unreadable fields', '部分值无法识别') : fmt(score.fields.filter(Boolean).length) + t(' of 7 values match', ' / 7 项数值一致')) : ' '}</p>
    <small>${fmt(calls.length)}${t(calls.length === 1 ? ' call' : ' calls', ' 次调用')}${ms != null ? ' · ' + fmt(ms) + ' ms' : ''}</small></div>`
}

function unstructured(job, n) {
  const score = job.trial[n.id].score
  if (!score || score.readable) return ''
  return `<div class="trial-prose"><strong>${short(n.id)} · ${t('Original answer', '原回答')}</strong>
  <p>${esc(n.result.sections.map((sec) => sec.text).join('\n'))}</p>
  <small>${t('Unclear fields are left blank. Check the wording against the local figures.', '无法按列识别的数字留空，可对照本机结果逐项阅读。')}</small></div>`
}

function trace(job, n, status) {
  const arm = job.trial[n.id]
  return `<details data-arm="${esc(n.id)}"><summary>${short(n.id)} · ${t('Responses and usage', '回答与用量')}</summary>
    ${
      n.attempts
        .map((a, i) => {
          const reply = a.previous || (a.state === 'done' && i === n.attempts.length - 1 ? n.result : null)
          const text = reply?.sections
            .map((sec) => esc(sec.text) + ' [' + esc(sec.refs.join(', ')) + ']')
            .join('\n')
          const cost = Number.isFinite(a.cost) ? ' · $' + fmt(a.cost, 6) : ''
          const tokens =
            a.input != null && a.output != null
              ? fmt(a.input) + ' / ' + fmt(a.output) + ' tokens'
              : t('Usage unknown', '用量未知')
          return `<div class="trial-trace"><div class="row wrap">${i + 1} · ${a.recheck ? t('Revision', '修订') : t('Attempt', '尝试')} ${status(a.state)}
        ${a.ms != null ? fmt(a.ms) + ' ms · ' : ''}${tokens}${cost}</div>
        ${text ? `<pre>${text}</pre><small>${arm.calls[i].score?.pass ? t('Meets all requirements', '全部符合') : t('Does not meet every requirement', '未完全符合')}</small>` : ''}
        ${a.issue ? `<p>${esc(issueName(a.issue))} · ${esc(a.error)}</p>` : ''}
        </div>`
        })
        .join('') || esc(n.error || t('Not yet run', '未执行'))
    }
    ${n.revisionIssue ? t('Revision failed. The first answer was retained.', '修订失败，已保留第一份回答。') : ''}
  </details>`
}

function conclusion({ direct: a, guided: b, state }) {
  if (!a.score || !b.score)
    return ['running', 'queued', 'stopping'].includes(state)
      ? t('Waiting for both answers…', '正在等两份回答…')
      : t('Incomplete trial. See each attempt below.', '未收齐两份回答，请查看各次尝试。')
  if (a.score.pass && b.score.pass)
    return t('Both passed. The extra step was unnecessary here.', '两份都合格，这一笔可以直接交给模型。')
  if (a.score.pass)
    return t(
      'Only the model alone passed. Inspect the assisted answer.',
      '只有独算合格，请检查辅助后的回答。',
    )
  if (b.score.pass && !a.score.readable)
    return t(
      'Only the assisted answer was ready to import. Check the original wording below.',
      '辅助后可以入表，独算需要人工读数。',
    )
  if (b.score.pass)
    return a.score.numeric
      ? t(
          'The figures already matched. Assistance fixed the delivery.',
          '独算的数字已经全对，辅助后格式和引用也合格了。',
        )
      : t('Only the assisted answer met every requirement.', '有了本机计算和格式要求，这次才全部合格。')
  return t('Neither passed. Compare the values and requirements.', '两份都未完全符合，请核对数字和交付要求。')
}

export function viewTrial(s, active, update, status) {
  const job = s.flow,
    receipt = job.trial
  const prior = update ? [...$('dialog').querySelectorAll('details')].map((d) => d.open) : []
  const scroll = update ? $('dialog').querySelector('.dlg-body').scrollTop : 0
  const route = job.routes[job.nodes[0].profile]
  const heading = trialName(receipt.order)
  const related = s.info.workflows.filter((j) => j.id !== job.id && j.order === receipt.order).slice(0, 6)
  dialog(
    heading,
    `<div class="trial" id="flow-state">
    <div class="row between wrap"><strong>${esc(job.title)}${receipt.effort ? ' · ' + t('Reasoning ', '推理') + efforts()[receipt.effort] : ''}</strong>${status(job.state === 'closed' ? 'done' : job.state)}</div>
    <p class="trial-outcome" role="status">${conclusion(receipt)}</p>
    <div class="trial-paths">${['direct', 'guided'].map((arm) => summary(receipt, arm, status)).join('')}</div>
    ${job.nodes.map((n) => unstructured(job, n)).join('')}
    ${cells(receipt)}
    <small>${t('× Different · ≈ Same value, different notation · — Cannot compare', '× 不同　≈ 数值相等但写法不同　— 无法按列核对')}</small>
    <p class="muted">${t('The assisted model saw the calculated values. The local column needs no model. Times sum the calls in each run.', '辅助模型看到了复算结果。本机一列无需调用模型。耗时是各自的调用时间之和。')}</p>
    ${job.nodes.map((n) => trace(job, n, status)).join('')}
    <details><summary>${t('Order, inputs and connection', '本笔订单、输入和连接')}</summary>
    ${preview({ ...job, row: receipt.row })}<p class="trial-route">${esc(routeName(route))}</p><p class="muted">${modelNotice()}</p></details>
    ${related.length ? `<details><summary>${t('Other runs for this order', '同一笔订单的其他试跑')}</summary>${related.map((j) => btn('open-flow', '', timestamp(j.updated) + ' · ' + j.title, { c: 'textual', data: { id: j.id } })).join('')}</details>` : ''}
    <small>${t('Receipts omit addresses, profile names and free text. This order cannot rank models.', '导出只含试跑数据，省略地址、连接名与自由文本。单笔订单无法判定模型排名。')}</small>
  </div>`,
    active
      ? btn('stop-flow', 'Square', t('Stop', '停止'), { c: 'danger', data: { id: job.id } })
      : btn('save-trial', 'Download', t('Save JSON', '导出 JSON')) +
          btn('repeat-trial', 'Play', t('Try again…', '再试一轮…'), { c: 'primary' }),
    { c: 'medium' },
  )
  if (update) {
    $('dialog')
      .querySelectorAll('details')
      .forEach((d, i) => (d.open = !!prior[i]))
    $('dialog').querySelector('.dlg-body').scrollTop = scroll
  }
}
export function saveTrial(job) {
  download(
    'Arcbolt-order-' + index(job.trial.order) + '.json',
    new Blob([JSON.stringify(job.trial, null, 2) + '\n'], { type: 'application/json' }),
  )
}
