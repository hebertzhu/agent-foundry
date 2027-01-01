import { t, titleFor, esc, fmt, cut, tidy, displayName, requireThat } from './common.mjs'
import { btn, dialog, $, label, field, check, select, icon, close, toast } from './ui.mjs'
import { handoff, makeDelivery, firstSheet, formats, markdown, deliver, citedNames } from './delivery.mjs'
import { canAttach, columnChoices, rowChoices } from './row-attachment.mjs'
import { difference } from './revisit.mjs'
import { renderValue } from './analysis.mjs'
import { sheetFormat } from './precision.mjs'

const fileTypes = () => ({
  xlsx: ['FileSpreadsheet', 'Excel'],
  docx: ['FileText', 'Word'],
  pptx: ['Presentation', 'PowerPoint'],
  md: ['Braces', 'Markdown'],
  txt: ['Mail', t('Follow-up', '跟进稿')],
  csv: ['Table2', 'CSV'],
})
const modes = () => ({
  final: t('For sharing', '交付版'),
  review: t('For review', '内部复核'),
  work: t('Continue later', '工作交接'),
})
const titles = () => ({
  final: t('Export results', '导出成果'),
  review: t('Export for review', '导出复核版'),
  work: t('Save editable work', '保存工作文件'),
})

function previewTable(doc, idx = 0, offset = 0) {
  const sheet = doc.sheets[idx]
  const limit = 8
  const end = Math.min(sheet.rows.length, offset + limit)
  const go = (count, ico, text, disabled) =>
    btn('sheet-page', ico, text, { data: { offset: count }, hidden: true, disabled, c: 'quiet' })
  const val = (v, i, j) => {
    if (typeof v !== 'number') return v
    const { percent, places } = sheetFormat(sheet, i, j)
    return percent || places != null ? renderValue(v, percent, places) : v
  }
  return `<div class="export-pager"><span>${sheet.rows.length ? fmt(offset + 1) + '–' + fmt(end) + ' / ' + fmt(sheet.rows.length) : t('Empty', '空表')}</span>
    ${go(offset - limit, 'ChevronLeft', t('Previous rows', '上一组'), offset === 0)}${go(offset + limit, 'ChevronRight', t('Next rows', '下一组'), end === sheet.rows.length)}</div>
    <div tabindex="0" class="export-table" role="region" aria-label="${esc(sheet.name)}"><table>
    <thead><tr>${sheet.header.map((h) => '<th scope="col">' + esc(h) + '</th>').join('')}</tr></thead>
    <tbody>${sheet.rows
      .slice(offset, end)
      .map(
        (r, i) =>
          '<tr>' + r.map((v, j) => '<td>' + esc(val(v, offset + i, j) ?? '') + '</td>').join('') + '</tr>',
      )
      .join('')}</tbody></table></div>`
}

function preview(doc) {
  const names = Object.fromEntries(
    doc.sheets.map((s, i) => [
      i,
      s.name + ' · ' + fmt(s.rows.length) + t(s.rows.length === 1 ? ' row' : ' rows', ' 行'),
    ]),
  )
  return `<details class="export-preview"><summary>${icon('Eye', 16)}${t('Check contents', '查看内容')} · ${fmt(doc.sheets.length)}${t(doc.sheets.length === 1 ? ' sheet' : ' sheets', ' 张工作表')}</summary>
  ${label(t('Excel sheet', 'Excel 工作表'), select('export-sheet', names, 0))}
  <div id="export-table">${previewTable(doc)}</div>
  <p class="muted">${t('Bar charts show up to eight groups. Excel has the full list.', '条形图最多展示前八组。完整数据请看 Excel。')}</p>
  <details><summary>${t('Read Markdown', '查看 Markdown 全文')}</summary><pre id="export-markdown" tabindex="0"></pre></details></details>`
}
function workPanel(d) {
  return `<div class="export-intro">${icon('Boxes', 20)}<div><b>${esc(d.title)}</b>
    <p>${t('Reopen this .arcbolt.json file on another device to keep editing.', '在另一台设备打开 .arcbolt.json 文件，就能继续编辑。')}</p></div></div>
    <div class="export-privacy">${t('Includes the request, imported content, drafts, comments, corrections and any previous summary. Connection settings and keys are excluded. Share only with someone you trust.', '包含需求、已导入的材料、草稿、批注、修正及已有的上版摘要。不带连接配置和密钥。请只交给可信任的人。')}</div>
    ${d.sources.map((s) => '<div class="export-source">' + icon('File', 16) + esc(displayName(s)) + '</div>').join('')}
    <p class="muted">${t('Contains the text and cells Arcbolt read, not the original file layout.', '交接内容为已读取的文字和单元格，原文件排版请另行保留。')}</p>`
}
function analysisFields(s, selection) {
  const d = s.report
  const pick = Array.isArray(selection) ? null : selection
  const view = d.views.find((v) => v.id === pick?.view) ?? d.views[0]
  const stats = s.stats.get(view.id)
  const source = d.sources.find((x) => x.id === view.source)
  const names = Object.fromEntries(
    d.views.map((v, i) => {
      const a = s.stats.get(v.id)
      const name = i + 1 + ' · ' + (a.title || a.label) + ' · ' + a.axis
      return [v.id, name]
    }),
  )
  const reason = pick?.reason || ''
  const choices = rowChoices(stats)
  const columns = pick?.columns || []
  const legend = columns.length
    ? choices[reason] + t(' rows · ', ' 行 · ') + columns.length + t(' fields', ' 列')
    : t('Summary only', '仅摘要')
  return `<details class="export-fields" ${pick ? 'open' : ''}><summary>${t('Choose rows and fields', '选行选列交付')} · ${esc(legend)}</summary>
   <p class="muted">${t('Selected fields go into an extra Excel sheet and the optional CSV. Values include corrections. Check the preview before sharing.', '勾选的列会单独放在 Excel 明细表中，也可另附 CSV。使用修正后的值，请预览后再分享。')}</p>
   ${label(t('Use rows from', '按哪项分析选行'), select('attach-view', names, view.id), displayName(source))}
   ${label(t('Rows to share', '附带哪些行'), select('attach-rows', choices, reason))}
   ${
     reason
       ? `<div>${columnChoices(source)
           .map(({ index, title }) =>
             check('attach-column', title, columns.includes(index), 'value="' + index + '"'),
           )
           .join('')}</div>`
       : ''
   }
  </details>`
}

const archiveButton = () =>
  btn('download', 'Download', t('Download ZIP', '打包下载 ZIP'), { data: { ext: 'zip' }, c: 'primary' })
export function exportsPanel(
  s,
  mode = 'final',
  extra = false,
  publicTitle = '',
  selected = [],
  named = false,
) {
  const d = s.report,
    finished = mode === 'final',
    work = mode === 'work'
  const title = tidy(publicTitle).slice(0, 130) || titleFor(d.kind)
  let doc,
    warning = ''
  if (!work)
    try {
      doc = makeDelivery(d, extra, finished, title, selected, named)
    } catch (e) {
      warning = e.message
    }
  const nav = `<div class="export-modes" role="group" aria-label="${t('File contents', '文件内容')}">${Object.entries(
    modes(),
  )
    .map(([key, name]) =>
      btn('export-as', '', name, { data: { mode: key }, extra: 'aria-pressed="' + (mode === key) + '" ' }),
    )
    .join('')}</div>`
  let body = '',
    footer = ''
  if (work) {
    body = workPanel(d)
    footer = btn('download', 'Download', t('Save handoff file', '保存交接文件'), {
      data: { ext: 'arcbolt' },
      c: 'primary',
    })
  } else {
    body = finished
      ? `<div class="export-title">${label(t('Public title', '对外标题'), field('public-title', title, 'maxlength="130"'))}${btn('work-title', '', t('Use work title', '沿用工作标题'), { c: 'quiet' })}</div>
      <p class="export-safe">${icon('ShieldCheck', 16)}${t('Omits requests, source lists, notes, drafts, comments and unselected rows.', '不附需求、来源目录、私人笔记、AI 草稿、批注和未选明细。')}</p>
      <p class="muted">${t('Review names, selected quotes, task owners and values in your results before sharing.', '正文、分组、选用引文和负责人会保留，请核对其中的敏感信息。')}</p>`
      : `<div class="export-privacy">${t('Includes the request, file names, private notes, AI drafts and their supporting excerpts. Keep this copy internal.', '包含需求、原文件名、私人笔记、AI 草稿及其依据。仅供内部复核。')}</div>
      ${check('evidence', t('Add row details, corrections and cited passages to Excel', '在 Excel 附带明细行、修正记录和引用原文'), extra)}`
    const names = finished ? citedNames(d) : []
    if (names.length)
      body +=
        check(
          'citation-names',
          t(
            'Show file names and locations beside quotes, decisions and tasks',
            '在引文、决定和事项中标明文件名与位置',
          ),
          named,
        ) +
        (named
          ? '<p class="export-privacy" role="status">' +
            t('Check these names before sharing · ', '分享前请核对文件名 · ') +
            esc(names.join(t(', ', '、'))) +
            '</p>'
          : '')
    if (finished && canAttach(d)) body += analysisFields(s, selected)
    if (d.outputTable && finished) {
      const result = d.sources.find((x) => x.id === d.outputTable)
      body += `<details class="export-fields" ${selected.length ? 'open' : ''}><summary>${t('Choose columns to share', '选列交付')} · ${selected.length ? t('All rows, ', '全部行，已选 ') + fmt(selected.length) + t(' of ', ' / ') + fmt(result.headers.length) + t(' columns', ' 列') : t('Summary only', '仅摘要')}</summary>
      <p class="muted">${t('Excel and the optional CSV include all rows of checked columns. Leave sensitive fields unchecked.', 'Excel 和选配的 CSV 将包含勾选列的全部行。请跳过不应分享的列。')}</p>
      <div>${result.headers.map((name, i) => check('export-field', name, selected.includes(i), 'value="' + i + '"')).join('')}</div></details>`
    }
    if ((d.outputTable && !finished) || d.comparison)
      body +=
        '<p class="muted">' +
        (extra && !finished
          ? t('Detailed records included.', '已附带明细记录。')
          : t(
              'Summary only. Select the row option in For review for details.',
              '当前仅含摘要。需要明细时请在内部复核中勾选附带明细行。',
            )) +
        '</p>'
    const mismatch = difference(d)
    if (mismatch) body += '<p class="export-privacy" role="alert">' + esc(mismatch) + '</p>'
    if (d.previous && !d.previous.reviewed)
      body +=
        '<p class="export-privacy">' +
        t(
          'This update is awaiting review. Check the differences before sharing.',
          '本次更新还没复核，请在分享前确认变化。',
        ) +
        '</p>'
    if ([...s.stats.values()].some((a) => a.issues.unmatched))
      body +=
        '<p class="export-privacy">' +
        t(
          'An exclusion matched no rows. Check the values before sharing.',
          '有排除条件未匹配任何行，请确认本次确实没有这些记录。',
        ) +
        '</p>'
    if (warning) body += '<p class="export-privacy" role="alert">' + esc(warning) + '</p>'
    if (doc) {
      const types = fileTypes()
      body += `<div class="export-files"><div><b>${t('In the ZIP', '压缩包内')}</b><span>${formats(doc)
        .map((ext) => '<span>' + types[ext][1] + '</span>')
        .join(' · ')}</span></div>
      ${check('bundle-csv', t('Also include CSV · ', '另附 CSV · ') + firstSheet(doc).name)}</div>
      ${preview(doc)}
      <div class="export-single"><span>${t('Download one file', '单独下载')}</span><div>${formats(doc, true)
        .map((ext) =>
          btn('download', ...types[ext], {
            data: { ext },
            tip: ext === 'csv' ? firstSheet(doc).name : '',
            c: 'quiet',
          }),
        )
        .join('')}</div></div>`
      footer = btn('copy', 'Copy', t('Copy Markdown', '复制 Markdown'), { c: 'quiet' }) + archiveButton()
    }
  }
  dialog(titles()[mode], nav + body, `<span id="export-progress" role="status"></span>` + footer, {
    c: 'medium outbound',
    form: 'outbound',
  })
  const form = $('dialog').querySelector('form')
  const choose = (m, raw = false) => {
    exportsPanel(s, m, raw, form.elements['public-title']?.value ?? publicTitle)
    $('dialog')
      .querySelector(m === mode ? '[name="evidence"]' : '[data-mode="' + m + '"]')
      ?.focus({ preventScroll: true })
  }
  const refresh = () => {
    if (!finished || !doc) return
    doc.title = tidy(form.elements['public-title'].value) || titleFor(d.kind)
    doc.sheets[0].rows[0][1] = doc.title
    if ($('export-markdown').parentElement.open) $('export-markdown').textContent = markdown(doc)
    if (+form.elements['export-sheet'].value === 0) $('export-table').innerHTML = previewTable(doc)
  }
  const focusSheet = (offset) => {
    const i = +form.elements['export-sheet'].value
    $('export-table').innerHTML = previewTable(doc, i, offset)
  }
  if (doc && finished && !Array.isArray(selected) && selected?.columns?.length) {
    form.elements['export-sheet'].value = '1'
    focusSheet(0)
  }
  if (doc)
    $('export-markdown').parentElement.ontoggle = (e) => {
      if (e.currentTarget.open) $('export-markdown').textContent = markdown(doc)
    }
  form.oninput = (e) => {
    if (e.target.name === 'public-title') refresh()
  }
  form.onchange = (e) => {
    if (e.target.name === 'evidence') choose(mode, e.target.checked)
    if (e.target.name === 'export-sheet') focusSheet(0)
    if (e.target.name === 'citation-names') {
      const saved = form.elements['bundle-csv']?.checked || false
      exportsPanel(s, mode, false, form.elements['public-title'].value, selected, e.target.checked)
      const panel = $('dialog')
      const box = panel.querySelector('[name=bundle-csv]')
      if (box) box.checked = saved
      panel.querySelector('[name=citation-names]')?.focus()
    }
    if (['attach-view', 'attach-rows', 'attach-column', 'export-field'].includes(e.target.name)) {
      const changed = e.target
      const saved = form.elements['bundle-csv']?.checked || false
      const pickColumns = (name) =>
        [...form.querySelectorAll('[name=' + name + ']:checked')].map((c) => Number(c.value))
      // Changing a metric or subset invalidates permission for every field.
      const next =
        changed.name === 'export-field'
          ? pickColumns('export-field')
          : {
              view: form.elements['attach-view'].value,
              reason: changed.name === 'attach-view' ? '' : form.elements['attach-rows'].value,
              columns: changed.name === 'attach-column' ? pickColumns('attach-column') : [],
            }
      exportsPanel(s, mode, false, form.elements['public-title'].value, next, named)
      const panel = $('dialog')
      const box = panel.querySelector('[name=bundle-csv]')
      if (box) box.checked = saved
      panel.querySelector('.export-fields').open = true
      const selector =
        '[name="' +
        changed.name +
        '"]' +
        (changed.type === 'checkbox' ? '[value="' + changed.value + '"]' : '')
      panel.querySelector(selector)?.focus()
    }
  }
  form.onclick = async (e) => {
    const b = e.target.closest('button[data-do]')
    if (!b) return
    e.stopPropagation()
    const { do: act, mode: next, ext, offset } = b.dataset
    if (b.disabled || form.hasAttribute('aria-busy')) return
    if (act === 'export-as') return next === mode ? undefined : choose(next)
    if (act === 'work-title') {
      form.elements['public-title'].value = cut(d.title, 130)
      refresh()
      return form.elements['public-title'].focus()
    }
    if (act === 'sheet-page') {
      focusSheet(+offset)
      return $('export-table').querySelector('.export-table').focus()
    }
    if (!['download', 'copy'].includes(act)) return
    $('dlg-error').hidden = true
    form.setAttribute('aria-busy', 'true')
    const controls = [...form.querySelectorAll('button:enabled, input:enabled, select:enabled')]
    controls.forEach((c) => (c.disabled = true))
    const available = () => form.isConnected && $('dialog').open
    const status = $('export-progress')
    status.textContent = t('Preparing…', '正在生成…')
    try {
      if (work && ext === 'arcbolt') handoff(d)
      else if (act === 'copy') await navigator.clipboard.writeText(markdown(doc))
      else {
        requireThat(doc, t('Check the contents first.', '请先核对内容。'))
        await deliver(
          doc,
          ext,
          form.elements['bundle-csv'].checked,
          (v, i, n) => {
            if (!available()) throw Error('Cancelled')
            status.textContent = i + ' / ' + n + ' · ' + v.toUpperCase()
          },
          available,
        )
      }
      if (!available()) return
      close()
      toast(act === 'copy' ? t('Copied', '已复制') : t('Download started', '已开始下载'))
    } catch (error) {
      if (available()) toast(error.message, true)
    } finally {
      controls.forEach((c) => (c.disabled = false))
      form.removeAttribute('aria-busy')
      status.textContent = ''
    }
  }
}
