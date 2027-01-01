import { t, fmt, limits, tidy, cut, esc, requireThat, rangeInfo } from './common.mjs'
import { loadFeature, makeTable, parseFile } from './inputs.mjs'
import { dialog, label, field, select, submit, $, close, problem, cancel } from './ui.mjs'

export async function readSelection(file, force = false) {
  if (!/\.xlsx$/i.test(file.name)) return parseFile(file)
  if (!force && file.size <= limits.file) {
    try {
      return await parseFile(file)
    } catch (error) {
      if (
        !/解压内容过大|扩展内容|过大|最多|缩小|上限|expanded file|smaller table|50,000|23 MiB|at most/i.test(
          error.message,
        )
      )
        throw error
    }
  }
  requireThat(
    file.size <= 64 * 1024 * 1024,
    t('Row selection supports XLSX up to 64 MiB.', '按行读取支持不超过 64 MiB 的 XLSX。'),
  )
  await loadFeature('office')
  const name = cut(tidy(file.name), 256)
  const book = globalThis.ArcOffice.openRange(name, new Uint8Array(await file.arrayBuffer()), {
    t,
    makeTable,
  })
  const number = (title, key, n) =>
    label(title, field(key, n, 'type="number" min="1" max="1048576" step="1" required'))
  dialog(
    t('Read part of this workbook', '选取 Excel 中的一段'),
    '<p>' +
      esc(name) +
      ' · ' +
      fmt(file.size / 1048576, 1) +
      ' MiB</p><p>' +
      t(
        'Choose Excel row numbers, including hidden rows. Only this selection will be saved and used.',
        '请按 Excel 左边的行号填写，隐藏行也包含在内。仅保留和计算选中的行。',
      ) +
      '</p>' +
      '<div class="pair">' +
      label(
        t('Worksheet', '工作表'),
        select('sheet', Object.fromEntries(book.sheets.map((name, i) => [i, name])), 0),
      ) +
      number(t('Header row', '表头行号'), 'header', 1) +
      '</div><div class="pair">' +
      number(t('From row', '数据起始行'), 'from', 2) +
      number(t('Through row', '数据结束行（含）'), 'to', 10001) +
      '</div><p class="muted">' +
      t(
        'Select up to 50,000 rows and 400,000 cells. The end can exceed the last data row. Formulas use saved values.',
        '每次最多取 5 万行、40 万格。若结束行超出表尾，则读至最后一行。公式使用已保存的值。',
      ) +
      '</p><p id="range-status" role="status"></p>',
    cancel() + submit(t('Read selection', '读取选中范围')),
    { form: 'read-range' },
  )
  const modal = $('dialog')
  const form = modal.querySelector('form')
  const status = $('range-status')
  const controller = new AbortController()
  return new Promise((resolve) => {
    const stop = () => {
      controller.abort()
      resolve(null)
    }
    modal.addEventListener('close', stop, { once: true })
    form.onsubmit = async (e) => {
      e.preventDefault()
      e.stopPropagation()
      const button = form.querySelector('button[type=submit]')
      if (button.disabled) return
      const values = new FormData(form)
      const n = (k) => Number(values.get(k))
      const range = { header: n('header'), from: n('from'), to: n('to') }
      button.disabled = true
      $('dlg-error').hidden = true
      try {
        requireThat(
          range.header < range.from && range.from <= range.to,
          t(
            'Put the header above the data. Check the start and end.',
            '表头要在数据之前，结束行不能早于起始行。',
          ),
        )
        const update = (line) => {
          status.textContent = t('Reading row ', '正在读取第 ') + fmt(line) + t('…', ' 行…')
        }
        const source = await book.take(n('sheet'), range, update, controller.signal)
        if (!form.isConnected || !modal.open || controller.signal.aborted) return
        requireThat(rangeInfo(source), t('No data in this selection.', '选区没有数据。'))
        modal.removeEventListener('close', stop)
        close()
        resolve([source])
      } catch (err) {
        if (modal.open && form.isConnected && !controller.signal.aborted) problem(err)
      } finally {
        status.textContent = ''
        button.disabled = false
      }
    }
  })
}
