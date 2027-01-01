import { t, cut, requireThat } from './common.mjs'
import { dialog, label, area, select, cancel, submit, formValues } from './ui.mjs'
import { local, storage } from './storage.mjs'
import { makeText, allowSources } from './inputs.mjs'
import { draft, History } from './report.mjs'

export function goalPanel(s, { id, goal = '' }) {
  if (!local) return
  const d = s.report
  const part = d && [...d.actions, ...d.notes, ...d.drafts].find((x) => x.id === id)
  const selected = part?.sections?.map((x) => x.text).join('\n\n') || part?.text
  const text = goal || selected || [d?.title, d?.body].filter(Boolean).join('\n\n')
  const projects = Object.fromEntries((s.info.projects || []).map((p) => [p.id, p.name + ' · ' + p.root]))
  const pick = Object.keys(projects).length
  dialog(
    t('Create a coding task', '转为代码任务'),
    (pick
      ? label(t('Git project', 'Git 项目'), select('project', projects, localStorage.getItem('project')))
      : '') +
      label(
        t('Task draft', '任务草稿'),
        area('goal', text, 'rows="8" maxlength="16000" required autofocus'),
        t(
          'Review these instructions. Only this text moves to the coding workspace. Files, credentials and comments stay here.',
          '请先核对要求。只带走框内文字，原文件、配置和批注留在这里。',
        ),
      ) +
      '<p class="muted">' +
      (pick
        ? t(
            'Existing instructions will be preserved. Choose an agent and checks before starting.',
            '已有草稿会保留。请在代码页选择代理和验收命令，再开始。',
          )
        : t(
            'Add a Git project on the next page to use this draft.',
            '请在下一页添加 Git 项目，再使用这份草稿。',
          )) +
      '</p>',
    cancel() + submit(t('Open draft', '打开草稿'), 'SquareTerminal'),
    { form: 'to-code' },
  )
}

export async function sendGoal(form, s, save) {
  if (!local) return
  const { goal, project } = formValues(form)
  requireThat(
    goal.trim() && goal.length <= 16000,
    t('Enter up to 16,000 characters.', '请输入要求，最多 16,000 字。'),
  )
  await save()
  sessionStorage.setItem('pending-goal', goal.trim())
  sessionStorage.setItem('compose', '1')
  if (s.report) sessionStorage.setItem('report-back', s.report.id)
  else sessionStorage.removeItem('report-back')
  sessionStorage.removeItem('run')
  sessionStorage.setItem('pending-project', project || '')
  if (project) localStorage.setItem('project', project)
  location.href = '/code'
}

export function receiveChecks(s) {
  if (!local) return
  const data = JSON.parse(sessionStorage.getItem('check-draft') || 'null')
  if (!data?.body) return
  sessionStorage.removeItem('check-draft')
  s.checkDraft = data
  const targets = {
    new: t('New report', '新建成果'),
    ...Object.fromEntries(
      s.info.documents.map((d) => [d.id, d.title + ' · ' + new Date(d.updated).toLocaleString()]),
    ),
  }
  dialog(
    t('Add coding evidence', '加入代码验收记录'),
    label(
      t('Destination', '保存到'),
      select('target', targets, sessionStorage.getItem('report-back') || 'new'),
    ) +
      label(
        t('Summary to add', '要加入的正文'),
        area('body', data.body, 'rows="8" required autofocus maxlength="16000"'),
        t(
          'You can edit the summary. The original check summary is kept as a source. No code or command output is copied.',
          '可编辑要加入的正文。原验收摘要会另存为依据，不含源代码与命令输出。',
        ),
      ) +
      '<details><summary>' +
      t('Original check summary', '查看原验收摘要') +
      '</summary>' +
      area('source', data.source, 'rows="7" readonly aria-label="' + t('Check summary', '验收摘要') + '"') +
      '</details>',
    cancel() + submit(t('Add to report', '加入成果'), 'FileText'),
    { form: 'from-code' },
  )
}

export async function addChecks(form, s, openReport, changed, draw) {
  const { target, body } = formValues(form)
  const { source, title, id } = s.checkDraft
  const file = makeText('Arcbolt-' + id.slice(0, 8) + '.txt', source)
  const fresh = target === 'new'
  const doc = fresh ? draft([file], '', 'brief', cut(title, 130)) : await storage.open(target)
  const next = [doc.body, body.trim()].filter(Boolean).join('\n\n')
  requireThat(
    body.trim() && next.length <= 50000,
    t(
      'Enter a summary that fits within 50,000 report characters.',
      '请填写摘要，合并后正文不能超过 50,000 字。',
    ),
  )
  if (fresh) {
    doc.notes = []
    doc.body = next
    await openReport(doc, true)
  } else {
    allowSources([...doc.sources, file])
    await openReport(doc)
    doc.sources.push(file)
    s.history = new History()
    s.history.capture(doc)
    doc.body = next
    changed()
    draw(true)
  }
  s.checkDraft = null
}
