import { esc, t, zh, cut, titleFor, displayName, fmt } from './common.mjs'
import {
  btn,
  mini,
  kindIcon,
  icon,
  external,
  downloads,
  guide,
  field,
  select,
  formatDate,
  check,
} from './ui.mjs'
import { local, storage } from './storage.mjs'
import { attention, promptAttention } from './attention.mjs'
import { samples } from './examples.mjs'

export function navigation(s) {
  const recent = s.info.documents
  const busy = attention(s).now.length
  const nav = (key, ico, label, params = {}) =>
    btn(key, ico, label, { c: 'rail-link ' + (s.page === key ? 'chosen' : ''), ...params })
  const rows = recent
    .slice(0, 16)
    .map((r) =>
      btn('open', kindIcon(r.kind), r.title || titleFor(r.kind), {
        c: 'rail-link recent' + (r.id === s.report?.id ? ' chosen' : ''),
        data: { id: r.id },
        tip: r.title,
      }),
    )
    .join('')
  return `<div class="identity"><button data-do="new" class="wordmark"><img src="mark.svg" alt="" height="27" width="30">Arcbolt</button>${mini('rail', 'PanelLeft', t('Toggle sidebar', '收起或展开侧栏'))}</div>
  <nav aria-label="${t('Workspace', '工作区')}">
    ${nav('new', 'SquarePen', t('New task', '新任务'), { c: 'rail-link entry' })}
    ${nav('search', 'Search', t('Find', '搜索'), { after: '<kbd>Ctrl K</kbd>' })}
    ${nav('attention', 'Inbox', t('Activity', '待处理'), { after: busy ? '<b class="badge">' + busy + '</b>' : '' })}
    ${nav('library', 'Folder', t('My work', '我的成果'))}
    ${nav('methods', 'Bookmark', t('Templates', '我的模板'))}
    ${local ? nav('code', 'SquareTerminal', t('Code projects', '代码项目')) : nav('examples', 'Library', t('Examples', '示例库'))}
  </nav>
  <div class="rail-section">${btn('collapse', '', t('Recent', '最近打开'), { c: 'micro', extra: 'aria-expanded="' + !s.fold + '"', after: icon(s.fold ? 'ChevronRight' : 'ChevronDown', 13) })}</div>
  <div class="rail-scroll" ${s.fold ? 'hidden' : ''}>${rows || '<p class="faint">' + t('Your work will appear here.', '完成第一份成果后，会在这里显示。') + '</p>'}</div>
  <div class="rail-foot">
  ${local ? nav('providers', 'SlidersHorizontal', t('Models & tools', '模型与工具')) : external(downloads, t('Get the desktop app', '下载本机版'), 'Download')}
  ${nav('help', 'CircleHelp', t('Help & privacy', '帮助与隐私'))}
  <div class="bottom-line">${icon(local ? 'HardDrive' : 'Monitor', 15)}<span>${local ? t('On this computer', '本机版') : t('Browser edition', '网页版')}</span>${mini('theme', s.dark ? 'Sun' : 'Moon', t('Change theme', '切换主题'))}${mini('language', 'Languages', t('简体中文', 'English'))}</div>
  </div>`
}
export function topbar(s) {
  const page = {
    new: t('Workspace', '工作台'),
    library: t('My work', '我的成果'),
    methods: t('Templates', '我的模板'),
    attention: t('Activity', '待处理'),
    flows: t('AI tasks', 'AI 任务'),
    providers: t('Models & tools', '模型与工具'),
    examples: t('Examples', '示例库'),
    report: titleFor(s.report?.kind),
  }[s.page]
  const report = s.page === 'report'
  return `<div class="crumb">${mini('rail', 'PanelLeft', t('Toggle sidebar', '收起或展开侧栏'), {}, 'quiet rail-switch')}${report ? mini('library', 'ArrowLeft', t('My work', '返回我的成果')) : ''}<span>${page || ''}</span>
  ${report ? '<span class="save-state" id="saved" role="status">' + esc(s.saveText) + '</span>' : ''}
  ${report && s.copyNeeded ? btn('copy-report', 'Copy', t('Save a copy', '另存副本'), { c: 'soft' }) : ''}</div>
  <div class="toolbar">${
    report
      ? mini('undo', 'Undo2', t('Undo', '撤销')) +
        mini('redo', 'Redo2', t('Redo', '重做')) +
        btn('more', 'Ellipsis', t('More actions', '更多操作'), { hidden: true }) +
        (local ? btn('ask', 'Sparkles', t('Ask AI', '请 AI 协助'), { c: 'soft hide-small' }) : '') +
        btn('export', 'Download', t('Export', '导出'), { c: 'primary' })
      : (local
          ? '<span class="privacy">' +
            icon('ShieldCheck', 15) +
            t('Local until you choose AI', '默认本机处理') +
            '</span>'
          : external('https://github.com/hebertzhu/arcbolt', 'GitHub', 'ArrowUpRight')) +
        '<button type="button" class="btn quiet lang" data-do="language">' +
        t('简体中文', 'English') +
        '</button>'
  }
  </div>`
}
const illustration = (kind) => {
  const bars = [18, 27, 21, 35, 28, 44, 37, 51, 42, 63]
  const marks = Array.from({ length: 31 }, (_, i) => {
    const group = i % 3,
      x = 25 + group * 31 + ((i * 17) % 31),
      y = 59 - group * 16 + Math.sin(i * 1.9) * 9 - (x % 13) * 0.5
    return (
      '<circle cx="' +
      x +
      '" cy="' +
      y.toFixed(1) +
      '" r="3.1" fill="' +
      ['#007A71', '#38ADA0', '#55CAC0'][group] +
      '" opacity=".86"/>'
    )
  }).join('')
  const lines = Array.from(
    { length: 3 },
    (_, i) =>
      '<g transform="translate(21 ' +
      (12 + i * 21) +
      ')"><rect width="13" height="13" rx="4" fill="' +
      (i === 0 ? '#DF7633' : '#FFFCF9') +
      '" stroke="#D97D3C" stroke-width="1.2"/>' +
      (i === 0 ? '<path d="M3.2 6.8 5.7 9.4 10 4.3" stroke="white" stroke-width="1.6" fill="none"/>' : '') +
      '<rect x="22" y="4" width="' +
      [68, 51, 78][i] +
      '" height="5.5" rx="2.75" fill="' +
      (i ? '#DA945D' : '#EBC6A7') +
      '"/></g>',
  ).join('')
  return `<svg aria-hidden="true" class="illustration" viewBox="0 0 144 83" fill="none">${
    kind === 'revenue'
      ? '<path d="M10 66H135 M10 45H135 M10 24H135" stroke="#C7D9FA" stroke-dasharray="3 3"/>' +
        bars
          .map(
            (h, i) =>
              '<rect x="' +
              (17 + i * 11) +
              '" y="' +
              (71 - h) +
              '" width="7.5" height="' +
              h +
              '" rx="2" fill="' +
              (i < 6 ? '#89AFFD' : i < 9 ? '#5289F4' : '#1C5BDB') +
              '"/>',
          )
          .join('')
      : kind === 'nature'
        ? '<path d="M16 12V70H129" stroke="#90CEC5"/>' + marks
        : kind === 'launch'
          ? lines
          : '<path d="M38 15h71v58H38z" fill="#fff"/><path d="M49 25h22M49 37h47M49 47h43M49 57h29" stroke="#906CD4" stroke-width="4" stroke-linecap="round"/>'
  } </svg>`
}
export function sampleGrid(all = false) {
  return (
    '<div class="sample-grid">' +
    samples()
      .slice(0, all ? 6 : 3)
      .map(
        (x) =>
          `<button class="sample ${x.key}" data-do="example" data-key="${x.key}"><div class="art">${illustration(x.key)}${icon('ArrowUpRight', 16)}</div><strong>${x.name}</strong><span>${x.type}</span></button>`,
      )
      .join('') +
    '</div>'
  )
}
export function chips(sources) {
  return sources
    .map(
      (src) =>
        `<div class="chip">${icon(src.kind === 'table' ? 'FileSpreadsheet' : 'FileText')}<span title="${esc(displayName(src))}">${esc(cut(displayName(src), 36))}</span><small>· ${fmt((src.rows || src.units).length)} ${src.kind === 'table' ? t('rows', '行') : t('blocks', '段')}${src.range ? t(' · selection', ' · 仅选区') : ''}</small>${mini('remove-input', 'X', t('Remove', '移除'), { id: src.id })}</div>`,
    )
    .join('')
}
export function home(s) {
  const recipe = s.template
  const title = recipe ? recipe.name : t('What are we working on?', '今天想完成什么？')
  const subtitle = recipe
    ? t('Add new files. The saved column settings will be applied.', '换一份材料，沿用已保存的列和计算口径。')
    : t(
        'Compare files, turn notes into actions or build a report you can edit.',
        '对照两份文件，整理会议待办，或从表格做一份可编辑的报告。',
      )
  return `<section class="home">
    ${s.info.recovered ? '<div class="warning" role="alert">' + t('Could not read settings.json. The original is untouched. New settings use settings.recovered.json in the same folder.', '无法读取 settings.json，原文件已保留。新配置将使用同目录的 settings.recovered.json。') + '</div>' : ''}
    <div class="home-title"><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>
    <div class="composer" id="drop">
      <div id="chips">${chips(s.sources)}</div>
      <div id="start-sheet"></div>
      <textarea rows="3" id="prompt" maxlength="2000000" spellcheck="false" aria-label="${t('Request or material', '需求或原始材料')}" placeholder="${local ? t('Drop a sheet, paste notes, or tell AI what to draft…', '拖入表格、粘贴原文，或告诉 AI 具体要写什么…') : t('Drop files or paste source text here…', '拖入文件或粘贴原文…')}">${esc(s.prompt)}</textarea>
      <div class="compose-row">${btn('add', 'Paperclip', t('Add files', '添加文件'), { c: 'quiet' })}
      <div class="kind">${recipe ? btn('detach', 'X', t('Remove template', '取消模板')) : select('kind', { auto: t('Auto', '自动识别'), compare: titleFor('compare'), table: titleFor('table'), actions: titleFor('actions'), brief: titleFor('brief'), text: t('Use as text', '当作原文') }, s.kind, 'id="kind" aria-label="' + t('Format', '成果类型') + '"')}</div>
      ${local && !recipe ? btn('start-ai', 'Sparkles', t('Ask AI', '交给 AI'), { c: 'soft start-ai' }) : ''}
      ${btn('start', 'ArrowUp', local ? t('Organize', '本机整理') : t('Start', '开始整理'), { c: 'primary start' })}</div>
      <div class="drop-hint">${icon('FileUp', 28)}${t('Release to add files', '松开即可添加材料')}</div>
    </div>
    <div class="under-composer">
      <div class="input-guide"><span id="input-hint">${t('Excel, CSV, PDF, Word, PowerPoint and text', '支持 Excel、CSV、PDF、Word、PPT 和文本')}</span><div id="pin-paste" hidden>${btn('pin-paste', 'Paperclip', t('Keep as a source', '将文字添加为材料'), { c: 'textual compact', size: 14 })}</div></div>
      <div class="row wrap">${btn('big-start', 'Table2', t('Large CSV', '大表比较'), { c: 'textual', size: 15 })}
      ${btn('portable', 'FolderOpen', t('Open project', '打开成果'), { c: 'textual', size: 15 })}</div>
    </div>
    ${recipe?.views.length ? check('match-columns', t('Match the columns before calculating', '计算前手动匹配列名'), s.reviewMapping) : ''}
    <div id="pending" class="faint" role="status"></div>
    <div id="home-attention">${promptAttention(s)}</div>
    <div class="row between examples-title"><h2>${t('Start with an example', '用一份示例试试')}</h2>${btn('examples', '', t('View all', '查看全部'), { after: icon('ArrowRight', 14), c: 'textual' })}</div>
    <button class="spotlight" data-do="example" data-key="budget">
      <span class="spot-art" aria-hidden="true"><i>−1</i><i>+3</i></span>
      <span><b>${t('The list changed. How much extra do we need?', '门店名单变了，预算要多留多少？')}</b><small>${t('Compare two lists, check the math and draft an email.', '对照两份名单，算清差额，起草通知。')}</small></span>
      <span>${t('Try it', '试一试')} ${icon('ArrowRight', 15)}</span>
    </button>
    ${sampleGrid()}
    <div class="home-foot">${
      local
        ? btn('code', 'SquareTerminal', t('Open code projects', '进入代码项目'), { c: 'textual' })
        : '<span>' +
          icon('ShieldCheck', 16) +
          t('Works in this browser. Files stay on your device.', '浏览器本地处理，文件不上传。') +
          '</span>'
    }
    </div></section>`
}
export function library(s, query = '') {
  const docs = s.info.documents.filter((r) =>
    [r.title, ...r.files].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  return `<section class="pane"><div class="row between"><h1>${t('My work', '我的成果')}</h1><div class="toolbar">${btn('portable', 'FolderOpen', t('Open', '打开'))}${btn('new', 'Plus', t('New task', '新任务'), { c: 'primary' })}</div></div><p class="muted">${storage.volatile ? t('Session storage only. Export a project before closing.', '仅本次页面可用，请先导出成果再关闭。') : local ? t('Saved on this computer. Export a project to continue elsewhere.', '保存在这台电脑。导出交接文件后可换设备继续。') : t('Saved in this browser. Clearing site data removes these copies.', '保存在当前浏览器。清除网站数据会删除这些副本。')}</p>
  ${field('filter-work', query, 'type="search" placeholder="' + t('Search titles or files', '搜索标题或文件名') + '" aria-label="' + t('Filter projects', '筛选成果') + '"')}
  <div id="list-content" class="list">${docs.map((d) => `<div class="list-row"><button class="fill" data-do="open" data-id="${d.id}">${icon(kindIcon(d.kind), 22)}<div><strong>${esc(d.title || titleFor(d.kind))}</strong><small>${esc(d.files.join(' · '))}</small></div><time>${esc(formatDate(d.updated))}</time></button>${mini('delete', 'Trash2', t('Delete', '删除'), { id: d.id })}</div>`).join('') || '<div class="empty">' + (query ? t('No matches', '没有匹配结果') : t('Add a file or try an example to get started.', '添加材料或打开示例后，成果会显示在这里。')) + '</div>'}</div></section>`
}
