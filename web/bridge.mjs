import { baselineNote, finalChecks } from './panels.mjs'
import { el, t, toast, names, action, esc, active } from './ui.mjs'

export function pendingGoal(s) {
  const input = document.querySelector('form[data-form="start"] [name="goal"]')
  const goal = sessionStorage.getItem('pending-goal')
  const target = sessionStorage.getItem('pending-project')
  if (!goal || !input || (target && target !== s.project)) return
  const notice = document.createElement('div')
  notice.className = 'task-transfer'
  if (!input.value.trim()) {
    input.value = goal
    input.dispatchEvent(new Event('input', { bubbles: true }))
    dropGoal()
    notice.textContent = t(
      'Draft from your report. Review before starting.',
      '已带入成果中的要求，请核对后再开始。',
    )
  } else {
    notice.innerHTML = `<p>${t('Keep the existing draft and append this request?', '保留已有草稿，追加这段要求？')}</p><pre>${esc(goal)}</pre>${action('append-goal', 'plus', t('Append to draft', '加入草稿'))}${action('drop-goal', 'x', t('Dismiss', '忽略'))}`
  }
  input.closest('label').before(notice)
}
export function dropGoal() {
  sessionStorage.removeItem('pending-goal')
  sessionStorage.removeItem('pending-project')
  document.querySelector('.task-transfer')?.remove()
}

export function appendGoal() {
  const input = document.querySelector('form[data-form="start"] [name="goal"]')
  const goal = [input.value, sessionStorage.getItem('pending-goal')].filter(Boolean).join('\n\n')
  if (goal.length > 16000)
    return toast(
      t('Shorten the existing draft or copy only what you need.', '请先精简已有草稿，或只复制需要的部分。'),
      true,
    )
  input.value = goal
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.focus()
  input.setSelectionRange(goal.length, goal.length)
  dropGoal()
}

export function reportChecks(r) {
  if (active(r.status)) return
  const checked = r.verified && r.verified === r.change?.hash
  const label = r.sample
    ? t('Scripted example', '预设示例')
    : r.replay
      ? t('Saved patch replay', '存档补丁复验')
      : r.agent
  const result = t('Task status', '任务状态') + ' · ' + names[r.status]
  const files = t('Changed files', '变更文件数') + ' · ' + (r.change?.files.length ?? 0)
  const check =
    r.baseline && !r.round
      ? ''
      : checked
        ? t('Checks passed for this exact patch.', '该版本补丁已通过所选验收。')
        : t('No passing checks for this patch.', '当前补丁没有通过验收的记录。')
  const attempts = r.history.filter((h) => h.agent !== 'Check')
  const lastHandoff = attempts.findLast((h) => h.handoff)?.handoff
  const recovery = lastHandoff
    ? t('Last handoff', '最近接力') + ' · ' + lastHandoff.from + ' → ' + lastHandoff.to
    : ''
  const info = finalChecks(r)
  const recent = info.at(-1)?.counts
  const counts =
    recent && !recent.passed && !recent.failed
      ? t('No tests ran', '未实际执行测试')
      : recent
        ? t('Tests passed', '测试通过') + ' · ' + recent.passed + '/' + (recent.passed + recent.failed)
        : ''
  const body = [r.title, result + ' · ' + label, baselineNote(r), check, counts, files, recovery]
    .filter(Boolean)
    .join('\n')
  const details = r.checks
    .filter((c) => c.kind === 'check' || c.kind === 'baseline')
    .map((c) => {
      const a = c.counts
      const counts = a
        ? `${a.passed} ${t('passed', '通过')} · ${a.failed} ${t('failed', '失败')} · ${a.skipped || 0} ${t('skipped', '跳过')}`
        : ''
      return [
        c.kind === 'baseline'
          ? t('Original', '原版')
          : c.early
            ? t('Early check', '提前验收')
            : t('Round ', '轮次 ') + c.round,
        'exit ' + c.code,
        c.rejection ? t('Check rejected', '验收未通过') + ' · ' + c.rejection : '',
        counts,
      ]
        .filter(Boolean)
        .join(' · ')
    })
  const source = [
    body,
    new Date().toISOString(),
    'Base · ' + r.base,
    r.change?.hash ? 'Patch · ' + r.change.hash : '',
    ...attempts
      .slice(-24)
      .map((h) =>
        [
          t('Round ', '第 ') + h.round + t('', ' 轮'),
          h.agent,
          names[h.status] || h.status,
          h.interrupted ? t('Early stop', '提前停止') : '',
        ]
          .filter(Boolean)
          .join(' · '),
      ),
    ...details,
  ]
    .filter(Boolean)
    .join('\n')
  sessionStorage.setItem('check-draft', JSON.stringify({ id: r.id, title: r.title, body, source }))
  location.href = '/'
}
