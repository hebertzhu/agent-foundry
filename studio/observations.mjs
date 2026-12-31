import { t, esc, timestamp, fmt } from './common.mjs'
import { apiNames } from './presets.mjs'
export function issueName(key) {
  return (
    {
      limit: t('Rate or quota limit', '限流或配额不足'),
      stopped: t('Stopped', '已停止'),
      timeout: t('Timed out', '超时'),
      network: t('Connection failed', '无法连接'),
      request: t('Request declined', '请求被拒绝'),
      capacity: t('No capacity', '服务繁忙'),
      service: t('Service unavailable', '服务异常'),
      auth: t('Check credentials or access', '检查凭据和权限'),
      output: t('Invalid or incomplete output', '结果格式不符或截断'),
      route: t('Reconfirm destination', '需重新确认连接'),
      budget: t('Budget reached', '预算不足'),
      cap: t('Attempt limit reached', '尝试次数已用完'),
      setup: t('Check setup', '请核对设置'),
      failed: t('Attempt failed', '未完成'),
    }[key] || ''
  )
}
export const modelNotice = () =>
  t(
    'Addresses and model names describe the request. A gateway or CLI may route it elsewhere. A returned model ID is a service claim.',
    '这里只能确认请求地址和所选模型。网关或命令行可能二次转发，返回型号由服务自报。',
  )
export function routeName(r) {
  if (!r) return t('Older record · destination unavailable', '历史记录未包含地址')
  if (r.kind !== 'gateway')
    return (
      r.kind +
      ' · ' +
      (r.model || t('Default model', '默认模型')) +
      ' · ' +
      t('Local CLI · upstream unknown', '本机命令行 · 上游未知')
    )
  return [apiNames[r.protocol] || r.protocol, r.model, r.url].filter(Boolean).join(' · ')
}
export function observation(p, s) {
  const last = s.info.usage?.find(
    (a) =>
      a.id === p.id &&
      a.route &&
      ['kind', 'protocol', 'model', 'url', 'binding'].every((k) => a.route[k] === p.route?.[k]),
  )
  if (p.kind === 'acp') return ''
  const result = p.probe
  const moment =
    last?.retryAt > Date.now()
      ? t(' · recommended retry after ', ' · 建议稍后再试 ') + new Date(last.retryAt).toLocaleTimeString()
      : ''
  const record = last
    ? (issueName(last.issue) ||
        {
          done: t('Succeeded', '成功'),
          running: t('In progress', '执行中'),
          stopped: t('Stopped', '已停止'),
          interrupted: t('Interrupted', '已中断'),
        }[last.state] ||
        t('Failed', '失败')) +
      (Number.isFinite(last.ms) ? ' · ' + fmt(last.ms) + ' ms' : '') +
      moment
    : t('No task yet', '尚无任务')
  const probe = result
    ? (result.ok ? t('OK', '已连通') : issueName(result.issue)) + ' · ' + fmt(result.ms) + ' ms'
    : t('Not tested', '未测试')
  return (
    '<small class="obs">' +
    (p.kind === 'gateway' ? esc(t('Test · ', '连通测试 · ') + probe) + '　' : '') +
    esc(t('Last report step · ', '最近任务 · ') + record) +
    '</small>' +
    (result || last
      ? '<details class="obs"><summary>' +
        t('Connection history', '查看记录') +
        '</summary><p>' +
        esc(routeName(p.route)) +
        '</p>' +
        (result
          ? '<p>' +
            esc(
              t('Test this session · ', '本次启动手动测试 · ') +
                timestamp(result.at) +
                ' · ' +
                probe +
                (result.reported ? ' · ' + result.reported : ''),
            ) +
            '</p>'
          : '') +
        (last
          ? '<p>' +
            esc(
              t('Task · ', '任务 · ') +
                timestamp(last.last) +
                ' · ' +
                record +
                (last.reported ? t(' · reported ', ' · 服务自报 ') + last.reported : ''),
            ) +
            '</p>'
          : '') +
        '<p>' +
        modelNotice() +
        '</p></details>'
      : '')
  )
}
