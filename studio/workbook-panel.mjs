import { t, fmt, esc, cut, requireThat, limits, cleanFileName } from './common.mjs'
import { $, btn, cancel, check, close, dialog, label, select, submit } from './ui.mjs'
import { download } from './delivery.mjs'
import { loadFeature } from './inputs.mjs'
import { comparison, operations } from './compare.mjs'
import { workingTable } from './adjustments.mjs'

const normalize = (v) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
const sourceColumn = (v) =>
  ['source', '来源表', '来源工作表', '源表', '表名', 'sheetname', 'worksheet', 'sourcesheet'].includes(
    normalize(v),
  )
function tabChoices(x, empty) {
  const tabs = x.book.tabs.flatMap((a, i) =>
    a.blocked || (empty && a.last)
      ? []
      : [
          [
            i,
            cut(a.name, 45) +
              (a.last
                ? t(' · after row ', ' · 续写到第 ') + a.last + t('', ' 行之后')
                : t(' · empty', ' · 空白')),
          ],
        ],
  )
  requireThat(
    tabs.length,
    t(
      'No suitable target. Use an empty or plain, unprotected sheet without filters.',
      '没有可用工作表。请选择空白表，或不含保护与筛选的普通明细表。',
    ),
  )
  return Object.fromEntries(tabs)
}
function pairControls(x) {
  const choices = tabChoices(x, true)
  const keys = Object.keys(choices)
  const results = x.sets.map((v, i) =>
    label(
      operations()[v.type] + ' · ' + fmt(v.rows.length) + t(' rows', ' 行'),
      select('copy-target-' + i, { ...choices, '': t('Skip', '跳过') }, keys[i] ?? ''),
    ),
  )
  return (
    (x.unmatched
      ? '<p class="hint">' +
        t(
          fmt(x.unmatched) + ' uncertain rows are omitted. Review them before sharing.',
          '已排除 ' + fmt(x.unmatched) + ' 行不确定记录，分享前请核对。',
        ) +
        '</p>'
      : '') +
    '<p>' +
    t(
      'Choose an empty destination for each set of rows. The original column order is kept.',
      '为各组记录选择空白工作表。保留各自的原始列顺序。',
    ) +
    '</p>' +
    results.join('') +
    check('copy-head', t('Start with column headers', '第一行写入表头'))
  )
}
function mapping(x) {
  const tab = x.book.tabs[x.target]
  if (!tab.last) return check('copy-head', t('Start with column headers', '第一行写入表头'), true)
  const headers = x.table.headers
  const fields = Object.fromEntries(headers.map((h, i) => [i, cut(h, 64)]))
  const names = tab.labels
  let assigned = 0
  const controls = names
    .map((h, i) => {
      const j = h
        ? headers.findIndex((v) => normalize(v) === normalize(h) || (sourceColumn(v) && sourceColumn(h)))
        : -1
      if (j !== -1) assigned++
      const title = h || t('Column ', '列 ') + (i + 1)
      return (
        '<div class="pair mapping-line"><span>' +
        esc(cut(title, 80)) +
        '</span>' +
        select(
          'target-field-' + i,
          { ...fields, '': t('Leave blank', '留空') },
          j < 0 ? '' : j,
          'aria-label="' + esc(cut(title, 80)) + '"',
        ) +
        '</div>'
      )
    })
    .join('')
  return (
    '<p>' +
    t('Map template columns to result fields. Suggested ', '确认模板列对应的结果字段。已建议 ') +
    fmt(assigned) +
    ' / ' +
    fmt(names.length) +
    '</p>' +
    controls
  )
}
function show(x) {
  const banner =
    '<b>' +
    esc(x.name) +
    '</b><p class="muted">' +
    t(
      'The new copy includes all original sheets and hidden content. Review before sharing.',
      '新副本会保留模板内原有工作表和隐藏内容，分享前请检查。',
    ) +
    '</p>'
  const options = x.sets
    ? pairControls(x)
    : label(
        t('Append ', '追加 ') + fmt(x.table.rows.length) + t(' rows to', ' 行到'),
        select('target-sheet', tabChoices(x, false), x.target),
      ) +
      '<div id="copy-map">' +
      mapping(x) +
      '</div>'
  dialog(
    t('Fill a workbook copy', '填写工作簿副本'),
    banner + options,
    cancel() + submit(t('Download copy', '下载副本'), 'Download'),
    { form: 'copy-book', c: 'medium' },
  )
}
function buildPlans(x, form) {
  const f = new FormData(form)
  if (x.sets) {
    const plans = []
    for (const [i, item] of x.sets.entries()) {
      const tab = f.get('copy-target-' + i)
      if (tab == null || tab === '') continue
      const lines = item.rows.map((row) => row.cells)
      if (f.has('copy-head')) lines.unshift(item.headers)
      plans.push({ tab: Number(tab), matrix: lines, emptyOnly: true })
    }
    requireThat(plans.length, t('Pick at least one result.', '请至少选择一项结果。'))
    return plans
  }
  const { headers, rows } = x.table
  const target = x.book.tabs[x.target]
  if (!target.last) {
    const matrix = rows.map((r) => r.cells)
    if (f.has('copy-head')) matrix.unshift(headers)
    return [{ tab: x.target, matrix }]
  }
  const cols = target.labels.map((_, i) => f.get('target-field-' + i))
  requireThat(
    cols.some((v) => v != null && v !== ''),
    t('Match one or more fields.', '请至少对应一个字段。'),
  )
  const matrix = rows.map((r) => cols.map((v) => (v == null || v === '' ? '' : r.cells[+v])))
  return [{ tab: x.target, matrix }]
}
export function workbookEvents(s) {
  let session
  $('dialog').addEventListener('close', () => {
    if (!$('dialog').open) session = null
  })
  return {
    actions: {
      'use-workbook': () => {
        const r = s.report.comparison && comparison(s.report)
        if (r)
          requireThat(
            r.rule.keys && r.counts.added + r.counts.removed + r.counts.changed,
            t('There are no confirmed changes to export.', '没有可填入的确定变化。'),
          )
        dialog(
          t('Use an Excel template', '使用 Excel 模板'),
          '<p>' +
            t(
              'Choose a trusted .xlsx file. You will select destination sheets before downloading a new copy. The original stays intact.',
              '选择一份可信的 .xlsx 文件，确认目标工作表后下载新副本。原文件不变。',
            ) +
            '</p><p class="muted">' +
            (r
              ? t(
                  'Choose the original workbook or a template with empty sheets.',
                  '可选择原工作簿或自备空白工作表的模板。',
                )
              : t('Append rows by heading or fill an empty sheet.', '按表头追加明细，或填写空白表。')) +
            '</p>',
          cancel() + btn('pick-template', 'FileUp', t('Choose workbook', '选择工作簿'), { c: 'primary' }),
        )
      },
      'pick-template': () => $('template-file').click(),
    },
    async choose(file) {
      if (!file) return
      requireThat(
        /\.xlsx$/i.test(file.name) && file.size <= limits.file,
        t('Choose an XLSX up to 16 MiB.', '请选择 16 MiB 内的 XLSX。'),
      )
      const d = s.report
      await loadFeature('office')
      const book = globalThis.ArcOffice.openCopy(new Uint8Array(await file.arrayBuffer()), t)
      requireThat(
        s.report === d && $('dialog').open,
        t('Project changed. Try again.', '成果已切换，请重新选择。'),
      )
      const x = { name: file.name, book }
      if (d.comparison) {
        const r = comparison(d)
        x.unmatched = r.counts.uncertain
        x.sets = ['removed', 'added', 'changed']
          .filter((type) => r.counts[type] > 0)
          .map((type) => ({
            type,
            headers: (type === 'removed' ? r.before : r.after).headers,
            rows: r.entries.filter((e) => e.type === type).map((e) => e.to || e.from),
          }))
      } else {
        x.table = workingTable(d, d.outputTable)
        x.target = Number(Object.keys(tabChoices(x, false))[0])
      }
      show(x)
      session = x
    },
    target(n) {
      session.target = +n.value
      $('copy-map').innerHTML = mapping(session)
    },
    forms: {
      'copy-book': (form) => {
        const x = session
        const plans = buildPlans(x, form)
        const blob = x.book.write(plans)
        download(cleanFileName(x.name.replace(/\.xlsx$/i, '')) + '-updated.xlsx', blob)
        session = null
        close()
      },
    },
  }
}
