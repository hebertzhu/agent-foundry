// Pure strings shared by the file and code workspaces. No service addresses,
// prompts or credentials are shown by the queue counters.
export function apiState(info, t) {
  const q = info.requests
  if (!q) return ''
  return [
    q.active || q.pending
      ? t(q.active + ' sending · ' + q.pending + ' queued', q.active + ' 条发送中 · ' + q.pending + ' 条等候')
      : t('Idle', '当前空闲'),
    q.limit === 1
      ? t('One at a time', '逐条发送')
      : t('Up to ' + q.limit + ' at once', '最多同时 ' + q.limit + ' 条'),
    q.interval > 0 ? t(q.interval + 's after each response', '每次回复后等 ' + q.interval + ' 秒') : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function waiting(info, id, t) {
  const q = info.requests
  if (!q || !id) return ''
  if (q.activeIds.includes(id)) return t('API request in progress', '正在等待模型回复')
  if (q.waitingIds.includes(id)) return t('Waiting for an API slot', '排队中，尚未发送')
  return ''
}
export function blocked(p, t) {
  if ([401, 403].includes(p.restriction?.status))
    return t('Paused · check credentials and retest', '已暂停，请检查凭证并重新测试')
  const end = p.restriction?.until
  if (end > Date.now()) {
    const date = new Date(end)
    return (
      t('Rate limited until ', '限流至 ') +
      (Number.isFinite(date.getTime()) ? date.toLocaleString() : t('provider reset', '服务恢复'))
    )
  }
  return ''
}
export function limitsFields(info, t) {
  const q = info.requests || { limit: 1, interval: 0 }
  const list = (name, value) =>
    `<select name="${name}">${[1, 2, 3, 4].map((n) => '<option value="' + n + '" ' + (Number(value) === n ? 'selected' : '') + '>' + n + '</option>').join('')}</select>`
  return `<div class="api-fields">
    <label>${t('Parallel tasks per workspace', '每个工作区的任务并发')}${list('value', info.parallel)}</label>
    <label>${t('Shared API slots', '共用 API 并发')}${list('limit', q.limit)}</label>
    <label>${t('Pause after a response (seconds)', '收到回复后间隔（秒）')}<input type="number" min="0" max="600" name="interval" value="${q.interval}" required></label>
    </div><p class="note">${t('Choose one API slot to add a pause. Files, built-in Pi, connection tests and model lists share this limit. It cannot throttle separate apps or external CLIs.', '设置间隔时请选择单路。文档、内置 Pi、连接测试和模型列表共用 API 限额。其他应用和命令行工具内部的请求由各自管理。')}</p>`
}
export function requestValues(form) {
  const v = Object.fromEntries(new FormData(form))
  return { value: Number(v.value), requests: { limit: Number(v.limit), interval: Number(v.interval) } }
}
