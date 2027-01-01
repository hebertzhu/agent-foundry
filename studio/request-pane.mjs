import { esc, t, cut, cleanFileName, tidy, requireThat } from './common.mjs'
import {
  btn,
  dialog,
  close,
  label,
  area,
  external,
  downloads,
  formValues,
  submit,
  cancel,
  toast,
  $,
} from './ui.mjs'
import { pasted, allowSources } from './inputs.mjs'
import { download } from './delivery.mjs'
import { goalPanel } from './bridge.mjs'
import { local } from './storage.mjs'

export function codeRequest(s) {
  if (local) return goalPanel(s, { goal: s.prompt.trim() })
  dialog(
    t('Coding task draft', '代码任务草稿'),
    '<p>' +
      t(
        'The desktop app can open a Git project, run tests and show the changes. This page keeps your request without running it.',
        '本机版可以打开 Git 项目、运行测试并检查改动。网页会保留这份要求，没有执行命令。',
      ) +
      '</p>' +
      label(t('Instructions', '要求'), area('code-goal', s.prompt, 'rows="6" maxlength="16000" autofocus')) +
      '<p class="muted">' +
      t(
        'Copy this into the desktop app and choose the project and checks.',
        '可将草稿复制到本机版，再选择项目和验收方式。',
      ) +
      '</p>',
    btn('code-download', 'Download', t('Save as text', '下载草稿')) +
      external(downloads, t('Get desktop', '下载本机版'), 'ArrowUpRight') +
      btn('code-copy', 'Copy', t('Copy draft', '复制要求'), { c: 'primary' }),
    { form: 'close' },
  )
}
export function requestPanel(s, info, ai) {
  s.requestingAI = ai
  const missing = info.path === 'missing'
  const text = '<p class="objective">' + esc(cut(s.prompt, 340)) + '</p>'
  const writing = local && ai
  const source = btn('use-source', 'FileText', t('Treat as original text', '这段就是原文'), { c: 'quiet' })
  const request = !s.template
    ? btn(
        'use-request',
        writing ? 'Sparkles' : 'SquarePen',
        writing ? t('Draft with AI', '按要求起草') : t('Keep as a request', '保存要求'),
        { c: missing ? 'quiet' : 'primary' },
      )
    : ''
  const files = btn('request-files', 'Paperclip', t('Add files', '添加文件'), { c: 'primary' })
  dialog(
    missing
      ? t('Add the material to work from', '还需要原始材料')
      : t('Is this a request or source material?', '这段文字是要求还是原文？'),
    text +
      (missing
        ? '<p>' +
          t(
            'Your request is saved here. Add the documents or paste the passages to compare. Separate files keep separate references.',
            '要求会保留在输入框。请添加要分析的材料，也可以逐份粘贴，让每条引用都能回到原文。',
          ) +
          '</p>' +
          '<div class="row wrap">' +
          files +
          btn('request-paste', 'Clipboard', t('Paste a source', '粘贴一份材料'), { c: 'outline' }) +
          btn('request-example', 'BookOpen', t('Try two interviews', '试用两份访谈示例'), { c: 'textual' }) +
          '</div>'
        : '<p>' +
          t(
            'Use a note, message or table as a source. A request becomes a draft without any claims or citations.',
            '纪要、消息或表格可以直接作为材料处理。保存要求会打开空白文稿，等待你补充内容。',
          ) +
          '</p>'),
    source + request + (missing ? '' : files),
  )
}
export function requestEvents(s, { start, composeHint, showExample }) {
  const draft = () => tidy(document.querySelector('[name=code-goal]')?.value ?? s.prompt)
  return {
    actions: {
      'code-copy': async () => {
        try {
          await navigator.clipboard.writeText(draft())
          toast(t('Draft copied', '已复制要求'))
        } catch {
          document.querySelector('[name=code-goal]')?.select()
        }
      },
      'code-download': () =>
        download(
          cleanFileName(t('Coding task', '代码任务')) + '.txt',
          new Blob([draft()], { type: 'text/plain;charset=utf-8' }),
        ),
      'request-files': () => {
        close()
        s.fileTarget = false
        $('files').click()
      },
      'request-paste': () =>
        dialog(
          t('Paste a source', '粘贴一份材料'),
          label(
            t('Original text or table', '原文或表格'),
            area('material', '', 'rows="8" maxlength="2000000" autofocus required'),
          ) +
            '<small>' +
            t(
              'Your request stays separate. Add a second source if needed.',
              '不会改动原来的要求，可以继续加第二份材料。',
            ) +
            '</small>',
          cancel() + submit(t('Keep as source', '添加材料')),
          { form: 'paste-material' },
        ),
      'request-example': () => showExample('interview'),
      'use-source': () => start(!!s.requestingAI, 'source'),
      'use-request': () => start(!!s.requestingAI, 'request'),
    },
    forms: {
      'paste-material': (form) => {
        const { material } = formValues(form)
        requireThat(tidy(material), t('Paste the original material first.', '请先粘贴材料。'))
        const source = pasted(material, t('Source ', '材料 ') + (s.sources.length + 1), s.kind)
        s.sources = allowSources([...s.sources, source])
        close()
        composeHint()
        $('prompt').focus()
      },
    },
  }
}
