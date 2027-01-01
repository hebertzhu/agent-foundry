import { blocked } from '../web/request-limits.mjs'
import { observation, routeName, issueName } from './observations.mjs'
import { t, esc, fmt, timestamp, ranked } from './common.mjs'
import { $, btn, mini, icon, field, label, select, dialog } from './ui.mjs'
import { aliases, apiNames, presets } from './presets.mjs'
import { api } from './storage.mjs'

export const host = (p) => (p.url ? new URL(p.url).host : t('CLI on this device', '本机命令行'))
export const amount = (n) =>
  n == null ? t('Unknown', '未知') : n > 0 && n < 0.00001 ? '<$0.00001' : '$' + n.toFixed(5)
const match = (p) => [p.name, p.model, p.kind, host(p), apiNames[p.protocol], aliases(p.name)].join(' ')
const ready = (p) =>
  p.available
    ? p.kind === 'gateway'
      ? t('Configured', '已配置')
      : t('Installed', '已检测')
    : t('Not ready', '未就绪')

export function connections(s, q = '') {
  const all = s.info.profiles
  const profiles = ranked(all, q, match, all.length, false)
  return (
    profiles
      .map((p) => {
        const gateway = p.kind === 'gateway'
        const pinned = s.info.preferred === p.id
        const favorite = pinned
          ? t('Clear default writer', '取消默认主笔')
          : t('Default writer for new reports', '设为新成果默认主笔')
        const details = [p.model, host(p), p.temporary ? t('Session key', '临时密钥') : p.key]
          .filter(Boolean)
          .join(' · ')
        return `<div class="list-row profile">
  <div class="prefix">${icon(gateway ? 'Network' : 'SquareTerminal', 20)}</div>
  <div class="expand"><strong>${esc(p.name)} <small>${esc(gateway ? apiNames[p.protocol || 'chat'] : p.kind)}</small></strong>
    <small title="${esc(details)}">${esc(details)}</small>${observation(p, s)}
  </div>
  <span class="status ${p.available ? 's-done' : 's-pending'}">${esc(blocked(p, t) || ready(p))}</span>
  <div class="toolbar">
    ${(p.available && p.kind !== 'acp') || pinned ? btn('prefer', 'Star', favorite, { hidden: true, c: 'quiet' + (pinned ? ' favorite' : ''), data: { id: p.id }, extra: ' aria-pressed="' + pinned + '"' }) : ''}
    ${gateway ? mini('edit-connection', 'Pencil', t('Edit or test', '编辑或测试'), { id: p.id }) + mini('duplicate-connection', 'Copy', t('Copy configuration without credentials', '复制配置，不含凭证'), { id: p.id }) + mini('export-connection', 'Download', t('Export without credentials', '导出无凭证设置'), { id: p.id }) : mini('code-settings', 'Settings', t('CLI settings', '命令行配置'))}
  </div></div>`
      })
      .join('') || '<p class="empty">' + t('No matching connections.', '没有匹配的连接。') + '</p>'
  )
}
export function directory(s) {
  const labelText = t('Search connections by name, model or host', '搜索连接名、模型或域名')
  return `<div class="connection-search">${field('find-profile', s.connectionQuery || '', 'type="search" maxlength="200" aria-label="' + labelText + '" placeholder="' + labelText + '"')}
  ${btn('hf-routes', 'Globe', t('Browse Hugging Face', '浏览 Hugging Face'), { tip: t('Fetch the public catalog without a key', '不带密钥读取公开模型目录') })}</div>
  <div class="list" id="connection-list">${connections(s, s.connectionQuery)}</div>`
}
export function ledger(s, status) {
  const rows = s.info.usage || []
  if (!rows.length) return ''
  const total = (k) => rows.reduce((n, r) => n + r[k], 0)
  const tries = total('tries'),
    known = total('priced')
  return `<div class="row between wrap"><h2>${t('Document task usage', '文档任务用量')}</h2>
  ${btn('flows', 'History', t('View tasks', '查看任务'), { c: 'textual' })}</div>
  <div class="usage-list">
  <div class="usage-head"><strong>${t('Attempts', '尝试')} ${fmt(tries)} · ${t('Failed', '失败')} ${fmt(total('failed'))}</strong>
  <span>${t('Estimated', '已知预估')} ${esc(amount(known ? total('cost') : null))} · ${fmt(tries - known)} ${t('unpriced', '次费用未知')}</span></div>
  ${rows
    .map(
      (r) => `<div class="usage-row">
  <div><strong>${esc(r.label)}</strong><small class="receipt-line">${esc(routeName(r.route))}</small><small>${r.issue ? esc(issueName(r.issue)) + ' · ' : ''}${t('Complete', '完成')} ${r.done} / ${r.tries} · ${t('Failed', '失败')} ${r.failed}</small></div>
  <div><strong>${r.measured ? fmt(r.input) + ' / ' + fmt(r.output) : '—'}</strong><small>${t('Input / output tokens', '输入 / 输出 token')} · ${r.measured}/${r.tries}</small></div>
  <div><strong>${esc(amount(r.priced ? r.cost : null))}</strong><small>${t('Priced', '可估算')} ${r.priced}/${r.tries}</small></div>
  <div><button type="button" class="usage-link" data-do="open-flow" data-id="${esc(r.job)}">${status(r.state)}${icon('ChevronRight', 14)} </button>
   <small>${timestamp(r.last)}${Number.isFinite(r.ms) ? ' · ' + fmt(r.ms / 1000) + ' s' : ''}</small></div>
  </div>`,
    )
    .join('')}</div>
  <p class="muted usage-note">${t('Counts saved document steps, including retries. A CLI step can make multiple requests. Tokens and cost use reported usage and your rates only. A failed attempt may still be billed. Tests, coding and deleted tasks are excluded. Select a status to open the latest attempt.', '统计保留的文档任务与重试。一次命令行执行可能请求多次。只汇总已返回的用量，按填写的费率估算，失败也可能计费。不含测试、编程和已删除的任务。点状态查看最近一次任务。')}</p>`
}

export function connectionProblem(e, catalog = false) {
  const raw = String(e?.message || '')
  const code = /HTTP (\d{3})/.exec(raw)?.[1]
  const message =
    code === '401' || code === '403' || /Provide a key/.test(raw)
      ? t(
          'Check the key, its permissions and its issuing host.',
          '请检查密钥、模型权限和签发密钥的服务地址。',
        )
      : code === '429'
        ? t(
            'Request limit or quota reached. Check the quota and retry later.',
            '触发限流或额度不足。请检查额度，稍后再试。',
          )
        : code === '404'
          ? t(
              'Check the base path and model ID. Remove /chat/completions from the base URL.',
              '请核对模型 ID 和根地址。根地址不应包含 /chat/completions。',
            )
          : code === '400' || code === '422'
            ? t('Check the protocol, model ID and output limit.', '请核对协议、模型 ID 和输出上限。')
            : code?.startsWith('5')
              ? t(
                  'The service is unavailable. Retry later or choose another connection.',
                  '服务暂不可用。稍后重试或换个连接。',
                )
              : /time(d| )?out|fetch failed/i.test(raw)
                ? t(
                    'Could not reach this host. Check the network, address and local service.',
                    '未能连接服务。请检查网络、地址和本机服务。',
                  )
                : /no text/i.test(raw)
                  ? t(
                      'No text returned. Check the protocol or try a chat model.',
                      '模型没有返回文字。请核对协议或换用对话模型。',
                    )
                  : /environment variable/i.test(raw)
                    ? t(
                        'Use the environment variable name, not the key. See the examples above.',
                        '环境变量栏请填变量名，密钥请填在上方密码框中。',
                      )
                    : t(
                        'Check the connection name, URL, credentials and model ID.',
                        '请核对连接名称、地址、凭证和模型 ID。',
                      )
  return (
    (code ? 'HTTP ' + code + ' · ' : '') +
    message +
    (catalog ? ' ' + t('You can also type a model ID.', '也可直接填写模型 ID。') : '')
  )
}

export async function hubDirectory(s) {
  const order = {
    context: t('Most context', '上下文最长'),
    input: t('Lowest input cost', '输入价最低'),
    output: t('Lowest output cost', '输出价最低'),
    speed: t('Highest throughput', '吞吐量最高'),
  }
  dialog(
    'Hugging Face',
    `<p class="muted">${t('Public routes for tool-enabled models. Prices are in USD per million input and output tokens. Confirm current rates before use.', '公开目录中的在线工具调用模型。报价单位为美元 / 百万输入、输出 token。使用前请核实费率。')}</p>
 <div class="pair">${label(t('Model or provider', '模型或供应商'), field('route-search', '', 'type="search" autofocus'))}${label(t('Order', '排序'), select('route-order', order, 'context'))}</div>
 <div id="route-count" role="status">${t('Loading the public catalog…', '正在读取公开目录…')}</div>
 <div id="route-list"></div>`,
    '',
    { c: 'medium' },
  )
  const ref = $('route-count')
  s.routes = []
  try {
    const data = await api('hub')
    if (!ref.isConnected) return
    s.routes = data.flatMap((m) => m.routes.map((p) => ({ ...p, model: m.id })))
    showRoutes(s)
  } catch (e) {
    if (ref.isConnected) ref.textContent = connectionProblem(e, true)
  }
}
export function showRoutes(s) {
  const form = $('dialog').querySelector('form')
  const q = form.elements['route-search'].value.trim().toLowerCase()
  const sort = form.elements['route-order'].value
  const matches = s.routes
    .map((p, index) => ({ ...p, index }))
    .filter((p) => (p.model + ' ' + p.name + ' ' + p.id).toLowerCase().includes(q))
  matches.sort((a, b) =>
    ['input', 'output'].includes(sort)
      ? (a[sort] ?? Infinity) - (b[sort] ?? Infinity)
      : (b[sort] || 0) - (a[sort] || 0),
  )
  const take = matches.slice(0, 100)
  $('route-count').textContent =
    take.length +
    ' / ' +
    matches.length +
    ' ' +
    t('routes. Refine your search to narrow the list.', '条线路。可搜索模型或供应商缩小范围。')
  const price = (n) => (Number.isFinite(n) ? '$' + fmt(n, 6) : '—')
  $('route-list').innerHTML = take
    .map(
      (
        m,
      ) => `<div class="route-result"><div><strong>${esc(m.model)}</strong><small>${esc(m.name)} · ${m.context ? fmt(m.context) : '—'} · ${price(m.input)} / ${price(m.output)}${m.speed ? ' · ' + fmt(m.speed) + ' tok/s' : ''}</small></div>
 ${btn('route-use', 'Plus', t('Use', '选用'), { data: { index: m.index } })}</div>`,
    )
    .join('')
}
export function routeValues(r) {
  return {
    ...presets.find((p) => p.name === 'Hugging Face'),
    name: ('HF · ' + r.name).slice(0, 56),
    model: r.model + ':' + r.id,
    priceIn: r.input,
    priceOut: r.output,
  }
}
