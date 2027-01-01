import { t, tidy, esc, cut, cleanFileName } from './common.mjs'
import { decisionNotes, followUp } from './meeting.mjs'
import {
  icon,
  btn,
  mini,
  label,
  submit,
  dialog,
  area,
  field,
  check,
  formValues,
  close,
  cancel,
  toast,
} from './ui.mjs'
import { download } from './delivery.mjs'

const title = () => t('Follow-up email', '跟进邮件')
export function decisionStrip(d, reference) {
  const items = decisionNotes(d)
  if (!items.length) return ''
  return (
    '<section class="meeting-decisions"><h2>' +
    t('Decisions', '会议决定') +
    '</h2>' +
    items
      .map(
        (n) =>
          '<div class="decision-line"><div><p>' +
          esc(n.text) +
          '</p>' +
          reference(d, n.ref) +
          (n.tag === 'edited' ? '<small>' + t('Edited', '已改写') + '</small>' : '') +
          '</div><div class="toolbar">' +
          mini('comment', 'MessageCircle', t('Comment', '批注'), { id: n.id }) +
          mini('edit-item', 'Pencil', t('Edit decision', '编辑决定'), { id: n.id }) +
          '</div></div>',
      )
      .join('') +
    '</section>'
  )
}
export function mailButton(d) {
  return btn(
    'mail-open',
    'Mail',
    d.mail?.enabled ? t('See follow-up', '看跟进稿') : t('Draft email', '写跟进邮件'),
    { c: 'soft', size: 15 },
  )
}
export function mailView(d) {
  if (!d.mail?.enabled || d.kind !== 'actions') return ''
  const mail = followUp(d)
  return (
    '<section id="follow-up" class="letter" tabindex="-1"><div class="row between wrap"><h2>' +
    icon('Mail', 19) +
    title() +
    '</h2><div class="toolbar wrap">' +
    btn('mail-edit', 'Pencil', t('Customize', '编辑邮件'), { c: 'quiet', size: 15 }) +
    btn('mail-copy', 'Copy', t('Copy email', '复制邮件'), { c: 'soft', size: 15 }) +
    mini('mail-save', 'Download', t('Save draft as text', '下载文本草稿')) +
    '</div></div><p class="muted">' +
    t(
      'Only open tasks are listed. Edits update this draft. Nothing is sent.',
      '仅提醒未完成事项，随清单更新。复制后请自行核对和发送。',
    ) +
    '</p><div class="letter-body"><strong>' +
    esc(mail.subject) +
    '</strong><p>' +
    esc(mail.body) +
    '</p></div>' +
    '<button type="button" class="btn textual" data-do="mail-hide">' +
    t('Remove email from this report', '不在本次成果里附邮件') +
    '</button></section>'
  )
}
export function followUpEvents(s, change) {
  function jump() {
    const item = document.getElementById('follow-up')
    item?.scrollIntoView({ block: 'start' })
    item?.focus({ preventScroll: true })
  }
  return {
    actions: {
      'mail-open'() {
        if (!s.report.mail?.enabled)
          change((d) => {
            d.mail = { ...d.mail, enabled: true }
          })
        jump()
      },
      'mail-hide'() {
        change((d) => {
          d.mail.enabled = false
        })
      },
      'mail-edit'() {
        const d = s.report,
          opts = d.mail || {}
        dialog(
          title(),
          label(
            t('Subject', '邮件主题'),
            field(
              'subject',
              opts.subject || '',
              'maxlength="180" autofocus placeholder="' + esc(followUp({ ...d, mail: null }).subject) + '"',
            ),
            t('Leave blank for a live count.', '留空时自动更新待办数量。'),
          ) +
            label(
              t('Greeting', '称呼'),
              field(
                'greeting',
                opts.greeting || '',
                'maxlength="200" placeholder="' + t('Hi everyone,', '大家好，') + '"',
              ),
            ) +
            label(
              t('Closing', '落款'),
              area(
                'closing',
                opts.closing || '',
                'maxlength="600" rows="3" placeholder="' + t('Thanks!', '谢谢大家！') + '"',
              ),
            ) +
            check(
              'decisions',
              t('Include the decisions shown above', '附上已列出的会议决定'),
              opts.decisions !== false,
            ) +
            '<p class="muted">' +
            t(
              'Change a task, person or date in the action list. Your draft follows it.',
              '如需修改内容、负责人或日期，请直接编辑清单，邮件会同步更新。',
            ) +
            '</p>',
          cancel() + submit(t('Update draft', '更新草稿')),
          { form: 'mail-edit' },
        )
      },
      async 'mail-copy'() {
        const { text } = followUp(s.report)
        try {
          await navigator.clipboard.writeText(text)
          toast(t('Copied. Review before sending.', '已复制。发送前请核对。'))
        } catch {
          dialog(
            t('Copy this draft', '复制这份草稿'),
            area('copy-mail', text, 'readonly autofocus rows="14"'),
            btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
          )
          document.querySelector('[name=copy-mail]').select()
        }
      },
      'mail-save'() {
        const mail = followUp(s.report)
        download(
          cleanFileName(cut(mail.subject, 80)) + '.txt',
          new Blob([mail.text], { type: 'text/plain;charset=utf-8' }),
        )
      },
    },
    forms: {
      'mail-edit'(form) {
        const f = formValues(form)
        change((d) => {
          d.mail = {
            enabled: true,
            subject: tidy(f.subject),
            greeting: tidy(f.greeting),
            closing: tidy(f.closing),
            decisions: !!f.decisions,
          }
        })
        close()
        jump()
      },
    },
  }
}
