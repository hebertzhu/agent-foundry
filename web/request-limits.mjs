// Pure strings shared by the file and code workspaces. No service addresses,
// prompts or credentials are shown by the queue counters.
export function apiState(info, t) {
  const q = info.requests
  if (!q) return ''
  if (q.storageError)
    return t(
      'API paused. Check request-pauses.json and restart.',
      'API 已暂停。请检查 request-pauses.json，再重启。',
    )
  if (q.paused)
    return (
      t('Built-in API paused', '内置 API 已暂停') +
      (q.active ? t(' · ' + q.active + ' finishing', ' · 仍有 ' + q.active + ' 条等待回复') : '')
    )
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
  if (q.waitingIds.includes(id)) {
    if (!q.active && q.interval && q.next > Date.now()) {
      const time = new Date(q.next).toLocaleTimeString()
      return t('Queued · earliest send at ' + time, '排队中，最早 ' + time + ' 发送')
    }
    return t('Waiting for an API slot', '排队中，尚未发送')
  }
  return ''
}
export function blocked(p, t) {
  const end = p.restriction?.until
  if (end > Date.now()) {
    const date = new Date(end)
    return (
      (p.restriction.status === 429
        ? t('Rate limited until ', '限流至 ')
        : t('Service paused until ', '服务暂停至 ')) +
      (Number.isFinite(date.getTime()) ? date.toLocaleString() : t('provider reset', '服务恢复'))
    )
  }
  if ([401, 403].includes(p.restriction?.status))
    return t('Paused · check credentials and retest', '已暂停，请检查凭证并重新测试')
  return ''
}
export function limitsFields(info, t) {
  const q = info.requests || { limit: 1, interval: 0 }
  const list = (name, value) =>
    `<select name="${name}">${[1, 2, 3, 4].map((n) => '<option value="' + n + '" ' + (Number(value) === n ? 'selected' : '') + '>' + n + '</option>').join('')}</select>`
  return `<div class="api-fields">
    <label class="pause-api">${t('Pause built-in API requests', '暂停内置 API')}<input type="checkbox" name="paused" ${q.paused ? 'checked' : ''}></label>
    <p class="note">${t('On save, cancel queued API requests and block new ones. Replies in progress can finish. Cancelled requests won’t restart when you resume.', '保存后停止排队的 API 请求，阻止新请求。已发出的可以接收完，解除暂停后不会补发已取消的请求。')}</p>
    <label>${t('Parallel tasks per workspace', '每个工作区的任务并发')}${list('value', info.parallel)}</label>
    <label>${t('Shared API slots', '共用 API 并发')}${list('limit', q.limit)}</label>
    <label>${t('Pause after a response (seconds)', '收到回复后间隔（秒）')}<input type="number" min="0" max="600" name="interval" value="${q.interval}" required></label>
    <button type="button" class="btn soft pace" data-act="pace" data-do="pace">${t('Use one slot and a 15s pause', '设为单路，每次回复后等 15 秒')}</button>
    </div><p class="note">${t('Save to apply. A pause requires one slot. Documents, built-in Pi, tests and model lists share this limit. Provider pauses survive a restart. Other apps and external CLIs manage their own requests.', '保存后生效。设置间隔时请选择单路。文档、内置 Pi、连接测试和模型列表共用上限。重启后保留服务端暂停。其他应用和外部命令行自行管理请求。')}</p>`
}
export function slowRequests(button) {
  const fields = button.form.elements
  fields.namedItem('limit').value = '1'
  const interval = fields.namedItem('interval')
  interval.value = '15'
  interval.focus()
}
export function requestValues(form) {
  const v = Object.fromEntries(new FormData(form))
  // Post only the changed settings. An older tab must not silently undo
  // another tab's pause, longer spacing or lower parallelism.
  const fields = form.elements
  const changed = (name) => !fields.namedItem(name).selectedOptions[0]?.defaultSelected
  const requests = {}
  if (changed('limit')) requests.limit = Number(v.limit)
  if (fields.namedItem('interval').defaultValue !== v.interval) requests.interval = Number(v.interval)
  const pause = fields.namedItem('paused')
  if (pause && pause.checked !== pause.defaultChecked) requests.paused = pause.checked
  return { ...(changed('value') ? { value: Number(v.value) } : {}), requests }
}
