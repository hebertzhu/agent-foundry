import { excerpt } from './planning.mjs'
import {
  esc,
  t,
  fmt,
  displayName,
  refLabel,
  original,
  id,
  cut,
  ranked,
  timestamp,
  titleFor,
} from './common.mjs'
import {
  icon,
  mini,
  btn,
  field,
  label,
  area,
  check,
  cancel,
  dialog,
  submit,
  localGet,
  kindIcon,
  external,
  downloads,
  guide,
  $,
} from './ui.mjs'
import { local, storage } from './storage.mjs'
import { sampleGrid } from './start.mjs'
import { samples } from './examples.mjs'
import { decisionNotes } from './meeting.mjs'
import { actionFrom, noteFrom } from './organize.mjs'

export function help(s) {
  const lines = [
    [
      t('Daily work', '日常整理'),
      t(
        'Drop files or paste text. Check the suggested fields, click a bar for source rows, then export. The built-in organizer uses rules, not AI.',
        '拖入文件或粘贴原文。检查建议的列，点条形图回看原始行，确认后导出。本地整理基于规则。',
      ),
    ],
    [
      t('Files', '文件'),
      t(
        'CSV, TSV, XLSX, JSON records, plain text, Markdown, DOCX, PPTX and PDF text. 16 MiB per file. Scan images need OCR first.',
        '支持 CSV、TSV、XLSX、JSON 记录、文本、Markdown、DOCX、PPTX 和文字 PDF。单文件 16 MiB，扫描图片需要先识别。',
      ),
    ],
    [
      t('Privacy', '隐私'),
      storage.volatile
        ? t(
            'Only this session is available. Download a project to keep your work.',
            '当前仅本页面有效，关闭前请导出交接文件。',
          )
        : local
          ? t(
              'Projects and execution snapshots are stored on this computer. AI sends the selected evidence, request and intermediate drafts. Only use trusted tools.',
              '成果和运行快照保存在本机。AI 会处理选中片段、任务要求和中间草稿。只运行受信工具。',
            )
          : t(
              'Pages and assets load from the website. Files are processed here. Projects stay in this browser until deleted or site data is cleared.',
              '网站提供页面和程序。文件在浏览器内处理，成果留在此浏览器，直至删除或清空网站数据。',
            ),
    ],
    [
      t('Shortcuts', '快捷键'),
      t(
        'Ctrl / ⌘ K to search, Ctrl / ⌘ Enter to start, Escape to close.',
        'Ctrl / ⌘ K 搜索，Ctrl / ⌘ Enter 开始，Escape 关闭。',
      ),
    ],
    [
      t('Moving work', '交接'),
      t(
        'Export a project file with its sources, drafts and review notes. Open it as a new copy on another device.',
        '导出交接文件会带上已读取的材料、草稿和批注。另一台设备打开后生成独立副本。',
      ),
    ],
  ]
  dialog(
    t('Help & privacy', '帮助与隐私'),
    lines.map(([h, p]) => '<h3>' + h + '</h3><p>' + p + '</p>').join('') +
      (local ? '<p class="path">' + esc(s.info.home) + '</p>' : '') +
      '<small>Arcbolt 3.0 · MIT</small>',
    external(guide(), t('Read guide', '阅读指南')) +
      btn('close', 'Check', t('Done', '完成'), { c: 'primary' }),
  )
}
export function exportsPanel(s) {
  const options = [
    ['docx', 'FileText', 'Word', t('Editable text, tables and references', '可编辑文稿、表格和引用')],
    [
      'xlsx',
      'FileSpreadsheet',
      'Excel',
      t('All analyses, tasks and source register', '全部分析、清单和来源目录'),
    ],
    [
      'pptx',
      'Presentation',
      'PowerPoint',
      t('Editable bars, trends and pie charts with tables', '可编辑条形图、趋势图、饼图和表格'),
    ],
    ['md', 'Braces', 'Markdown', t('Text and tables with source locations', '含来源位置的文本和表格')],
    ['csv', 'Table2', 'CSV', t('First analysis, action list or notes', '首张分析表、行动清单或笔记')],
    [
      'arcbolt',
      'Boxes',
      t('Handoff file', '交接文件'),
      t('Includes extracted source material, drafts and comments', '包含提取的原材料、草稿与批注'),
    ],
  ]
  dialog(
    t('Export', '导出成果'),
    (s.report.comparison
      ? '<p class="muted">' +
        t(
          'Summary by default. For the change log and both lists in Excel, include the original rows. You can also use the CSV and budget buttons on the comparison.',
          '默认导出变化摘要。需要 Excel 变化明细与两边清单时，请勾选附带原始行。也可使用对照页的 CSV 和预算按钮。',
        ) +
        '</p>'
      : s.report.outputTable
        ? '<p class="muted">' +
          t(
            'Excel and CSV include the combined table. Final copy excludes it.',
            'Excel、CSV 含处理后的明细表。勾选交付版会省略这张表。',
          ) +
          '</p>'
        : '') +
      '<div class="exports">' +
      options
        .map(
          ([ext, ico, name, hint]) =>
            `<button type="button" data-do="download" data-ext="${ext}">${icon(ico, 21)}<span><b>${name}</b><small>${hint}</small></span>${icon('Download', 16)}</button>`,
        )
        .join('') +
      '</div>' +
      check(
        'finished',
        t('Final copy · selected results and follow-up', '交付版 · 正文、分析、清单和已选成品'),
      ) +
      '<small class="muted">' +
      t(
        'Final copies leave out the request, source list, private notes, AI drafts and comments. Decisions and any visible follow-up are included. Handoff files include the original materials.',
        '交付版省略需求、来源目录、私人笔记、AI 草稿和批注。保留会议决定和已展示的跟进稿。交接文件包含原始材料。',
      ) +
      '</small>' +
      check(
        'evidence',
        t(
          'Include original rows, correction details and quoted passages in Excel',
          'Excel 额外附带原始行、修正明细与引用段落',
        ),
      ) +
      '<p class="muted">' +
      t(
        'Review the contents before sharing. Source names may be visible. An export never sends your files.',
        '分享前请核对内容和原文件名。导出只保存文件，不会对外发送。',
      ) +
      '</p>',
    btn('copy', 'Copy', t('Copy Markdown', '复制 Markdown')) +
      btn('print', 'FileText', t('Print current view', '打印当前视图')),
  )
}
export function sources(s) {
  const html = s.report.sources
    .map(
      (
        src,
      ) => `<div class="source-line"><div class="row between"><strong>${esc(displayName(src))}</strong><span>${fmt((src.rows || src.units).length)} ${src.kind === 'table' ? t('rows', '行') : t('blocks', '段')}</span></div>
  ${src.warnings.map((w) => '<p class="muted">' + esc(w) + '</p>').join('')}
  <div class="toolbar wrap">${btn('read-src', 'Eye', t('Inspect', '浏览'), { data: { src: src.id } })}${src.kind === 'table' && !s.report.comparison && !s.report.outputTable ? btn('header', 'Table2', t('Header row', '修改表头'), { data: { src: src.id } }) : ''}</div></div>`,
    )
    .join('')
  dialog(
    t('Materials', '原始材料'),
    html +
      '<p class="muted">' +
      t(
        'Only extracted values are stored. Source files are never overwritten.',
        '仅保存已提取的内容，不会覆盖源文件。',
      ) +
      '</p>',
    btn('search-sources', 'Search', t('Search', '查找原文')) +
      btn('more-input', 'Paperclip', t('Add file', '追加文件'), { c: 'primary' }),
    { c: 'medium' },
  )
}
export function commentPanel(s, target = 'summary') {
  const doc = s.report
  const name = (k) =>
    k === 'summary'
      ? t('Report', '整份成果')
      : s.stats.get(k)?.headline ||
        [...doc.actions, ...doc.notes].find((n) => n.id === k)?.text ||
        t('Removed item', '已移除内容')
  s.target = target
  const comments = doc.comments.filter((c) => target === 'summary' || c.target === target)
  const html = comments
    .map(
      (
        c,
      ) => `<div class="message ${c.done ? 'resolved' : ''}"><div class="row between"><small>${esc(c.author || t('Reviewer', '审阅人'))} · ${timestamp(c.when)}</small>${mini('drop-comment', 'Trash2', t('Delete comment', '删除批注'), { id: c.id })}</div>
    <strong>${esc(cut(name(c.target), 60))}</strong><p>${esc(c.body)}</p>${btn('resolve', c.done ? 'RotateCcw' : 'Check', c.done ? t('Reopen', '重新打开') : t('Resolve', '标记解决'), { data: { id: c.id }, c: 'textual' })}</div>`,
    )
    .join('')
  dialog(
    t('Comments', '批注'),
    html +
      label(
        t('Comment on ', '批注对象 · ') + cut(name(target), 55),
        area('comment-body', '', 'required maxlength="5000" rows="3" autofocus'),
      ) +
      label(t('Your name (optional)', '署名（可选）'), field('author', '', 'maxlength="64"')),
    cancel() + submit(t('Add comment', '添加批注'), 'MessageCircle'),
    { form: 'comment' },
  )
}
export function editItem(s, key, type, prepared = null) {
  const item = [...s.report.actions, ...s.report.notes].find((x) => x.id === key)
  const a = item || prepared || (type === 'task' ? actionFrom('') : noteFrom({ text: '' }, 'note'))
  s.edit = a
  const task = a.owner !== undefined
  const html =
    label(
      task ? t('Task', '事项') : t('Text', '内容'),
      area('text', a.text, 'rows="5" required autofocus maxlength="30000"'),
    ) +
    (task
      ? '<div class="pair">' +
        label(t('Owner', '负责人'), field('owner', a.owner, 'maxlength="300"')) +
        label(t('Due', '截止时间'), field('due', a.due, 'maxlength="300"')) +
        '</div>' +
        check('done', t('Complete', '已完成'), a.done)
      : s.report.kind === 'actions'
        ? check(
            'decision',
            t('Include as a decision in the report', '列入可交付的会议决定'),
            decisionNotes(s.report).some((n) => n.id === a.id),
          )
        : '') +
    (a.ref
      ? '<details><summary>' +
        esc(refLabel(s.report.sources, a.ref)) +
        '</summary><p class="pre">' +
        esc(original(s.report.sources, a.ref)) +
        '</p></details>'
      : '')
  dialog(
    task ? t('Action', '行动事项') : t('Note', '笔记'),
    html,
    (item ? mini('drop-item', 'Trash2', t('Remove', '删除'), { id: item.id }) : '') +
      cancel() +
      submit(t('Save', '保存')),
    { form: 'item' },
  )
}
export function editDraft(s, id) {
  const d = s.report.drafts.find((x) => x.id === id)
  s.edit = d
  dialog(
    t('Edit draft', '编辑草案'),
    d.sections
      .map((v, i) =>
        label(
          v.evidence.map((e) => e.key).join(' · '),
          area('sec' + i, v.text, 'rows="4" maxlength="6000" required'),
        ),
      )
      .join('') +
      '<p class="muted">' +
      t('Check the original references after editing.', '修改后请重新核对原始引用。') +
      '</p>',
    cancel() + submit(t('Save', '保存')),
    { form: 'draft', c: 'medium' },
  )
}
export function claim(s, { id, index, k }) {
  const draft = s.report.drafts.find((x) => x.id === id)
  const e = draft.sections[+index].evidence[+k]
  const a = e.view && s.stats.get(e.view)
  const i = a && e.group ? a.groups.findIndex((g) => g.key === e.group) : -1
  const jump = e.ref
    ? btn('source', 'Quote', t('Open original', '查看原文'), {
        data: { src: e.ref.source, line: e.ref.line },
        c: 'primary',
      })
    : a
      ? btn('evidence', 'Table2', t('Inspect current rows', '查看当前原始行'), {
          data: { id: e.view, ...(i >= 0 ? { index: i } : {}) },
          c: 'primary',
        })
      : ''
  dialog(e.key + ' · ' + t('Evidence at the time', '生成时的依据'), excerpt(e), cancel() + jump)
}
export function morePanel(s) {
  const list = [
    ...(local ? [['to-code', 'SquareTerminal', t('Create a coding task', '转为代码任务')]] : []),
    ['copy-report', 'Copy', t('Save as a new copy', '另存副本')],
    ...(!s.report.comparison && !s.report.outputTable
      ? [['save-method', 'Bookmark', t('Save as template', '存为模板')]]
      : []),
    ['sources', 'Paperclip', t('Source material', '原始材料')],
    ['comments', 'MessageCircle', t('Comments', '批注')],
    ['copy', 'Clipboard', t('Copy Markdown', '复制 Markdown')],
    ['print', 'FileText', t('Print or save PDF', '打印或存为 PDF')],
    ['delete', 'Trash2', t('Delete this project', '删除这份成果')],
  ]
  dialog(
    t('Report options', '成果操作'),
    list
      .map(([key, ico, title]) => btn(key, ico, title, { data: { id: s.report.id }, c: 'option' }))
      .join(''),
  )
}
export function methods(s) {
  const rows = s.recipes
    .map(
      (
        o,
      ) => `<div class="list-row"><button class="fill" data-do="apply-recipe" data-id="${o.id}">${icon('Bookmark', 20)}<div><strong>${esc(o.name)}</strong><small>${esc(titleFor(o.kind))} · ${o.views.length ? esc(o.views.map((v) => [v.key, v.metric, v.denominator && '÷ ' + v.denominator].filter(Boolean).join(' / ')).join(' · ')) : t('Use with new materials', '替换新材料即可使用')}</small></div></button>
  ${mini('download-recipe', 'Download', t('Export template', '导出模板'), { id: o.id })}${mini('remove-recipe', 'Trash2', t('Delete', '删除'), { id: o.id })}</div>`,
    )
    .join('')
  const prompts = Object.entries(s.prompts)
    .map(
      ([id, o]) =>
        `<div class="list-row"><div class="expand"><strong>${esc(o.name)}</strong><small>${esc(o.text)}</small></div>${mini('remove-prompt', 'Trash2', t('Delete', '删除'), { id })}</div>`,
    )
    .join('')
  const teams = s.teams
    .map(
      (o) =>
        `<div class="list-row"><div class="expand"><strong>${esc(o.name)}</strong><small>${esc(o.parts.map((p) => p.task).join(' · ') || t('Saved workflow', '已保存的分工'))}</small></div>${mini('remove-prompt', 'Trash2', t('Delete', '删除'), { id: o.id })}</div>`,
    )
    .join('')
  return `<section class="pane"><div class="row between wrap"><h1>${t('Templates', '我的模板')}</h1>${btn('portable', 'Upload', t('Import template', '导入模板'))}</div>
  <p class="muted">${t('Keep a format and calculation rules. Each run uses fresh material. Templates include titles, groups, filters and column names, but no original rows.', '保存成果形式和计算方法，下次换材料即可重用。模板含标题、列名、分组对照与筛选条件，不含原始数据行。')}</p>
  <div class="list">${rows || '<div class="empty">' + t('Open a report and select Save template.', '打开一份成果后，选择「保存模板」。') + '</div>'}</div>
  ${teams ? '<h2>' + t('AI workflows', 'AI 分工') + '</h2><div class="list">' + teams + '</div>' : ''}
  ${prompts ? '<h2>' + t('Local prompts', '本地提示词') + '</h2><div class="list">' + prompts + '</div>' : ''}</section>`
}
export function palette(s, query = '') {
  const actions = [
    ['new', 'SquarePen', t('New task', '新任务')],
    ['library', 'Folder', t('My work', '我的成果')],
    ['methods', 'Bookmark', t('Templates', '我的模板')],
    ['examples', 'Library', t('Examples', '示例库')],
    ['portable', 'FolderOpen', t('Open handoff file', '打开交接文件')],
    ['help', 'CircleHelp', t('Help', '帮助')],
  ]
  if (local)
    actions.push(
      ['providers', 'SlidersHorizontal', t('Models & tools', '模型与工具')],
      ['code', 'SquareTerminal', t('Code projects', '代码项目')],
      ['flows', 'Workflow', t('AI tasks', 'AI 任务')],
    )
  if (s.report)
    actions.unshift(
      ['export', 'Download', t('Export', '导出')],
      ['search-sources', 'Search', t('Find evidence', '查找原文')],
    )
  const groups = [
    [t('Actions', '操作'), actions.map(([act, ico, title]) => ({ act, ico, title }))],
    [
      t('Reports', '成果'),
      s.info.documents.map((d) => ({
        act: 'open',
        ico: kindIcon(d.kind),
        title: d.title,
        sub: d.files.join(' · '),
        data: { id: d.id },
      })),
    ],
    [
      t('Code', '代码'),
      s.info.runs.map((r) => ({
        act: 'code-run',
        ico: 'GitBranch',
        title: r.title,
        sub: r.agent,
        data: { id: r.id },
      })),
    ],
    [
      t('Templates', '模板'),
      s.recipes.map((r) => ({ act: 'apply-recipe', ico: 'Bookmark', title: r.name, data: { id: r.id } })),
    ],
    [
      t('Examples', '示例'),
      samples().map((x) => ({ act: 'example', ico: 'Play', title: x.name, data: { key: x.key } })),
    ],
  ]
  const html = groups
    .map(([name, items]) => {
      const found = ranked(items, query, (x) => x.title + ' ' + (x.sub || ''), 20)
      return found.length
        ? '<h3>' +
            name +
            '</h3>' +
            found
              .map((x) =>
                btn(x.act, x.ico, x.title, {
                  c: 'option',
                  data: x.data || {},
                  after: x.sub ? '<small>' + esc(x.sub) + '</small>' : '',
                }),
              )
              .join('')
        : ''
    })
    .join('')
  return html || '<p class="empty">' + t('No matches', '没有匹配项') + '</p>'
}
export function examplesView() {
  return (
    '<section class="pane"><h1>' +
    t('Examples', '示例库') +
    '</h1><p class="muted">' +
    t(
      'Try a complete project. Only the penguin observations use real data.',
      '打开即可计算、修改与导出。企鹅示例采用真实观测，其余为练习材料。',
    ) +
    '</p>' +
    sampleGrid(true) +
    '</section>'
  )
}
