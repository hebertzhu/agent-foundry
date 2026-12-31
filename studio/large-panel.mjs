import { zh, t, esc, fmt, cut, requireThat, locationLabel } from './common.mjs'
import { $, btn, close, dialog, field, select, submit, toast } from './ui.mjs'
import { operations } from './compare.mjs'
import { renderSetup } from './match-panel.mjs'
import { loadFeature } from './inputs.mjs'
import { download } from './delivery.mjs'

const title = () => t('Compare large CSV files', '大表比较')
const stopLabel = () => btn('big-stop', 'X', t('Stop', '停止'), { c: 'quiet' })
const wait = (message) => dialog(title(), '<p role="status">' + esc(message) + '</p>', stopLabel())
const prompt = () =>
  t(
    'Choose two CSV or TSV files, with headers in the first row. Up to 350,000 rows, 256 columns, 1.5 million cells and 16 MiB per file.',
    '选择两份首行为表头的 CSV 或 TSV 文件。每份最多 35 万行、256 列、150 万格、16 MiB。',
  )
const reminder = () =>
  t(
    'Works in memory only. Closing this window clears both files. Download changes first.',
    '只在内存中对照，不加入成果库。请在关闭窗口前下载变化明细。',
  )
const labelCount = (key, n) => operations()[key] + ' ' + fmt(n)
const button = (key, text, disabled = false) =>
  btn('large-page', '', text, { c: 'quiet', disabled, data: { by: key } })
function showPage(state, { found, total }) {
  const { counts: c, title: head, ms } = state.data
  const { offset, tab, pair, q } = state
  const n = c.added + c.removed + c.uncertain + c.changed
  const list = Object.fromEntries(
    ['added', 'removed', 'changed', 'uncertain', 'same']
      .filter((k) => c[k])
      .map((k) => [k, labelCount(k, c[k])]),
  )
  const line = (a, n) => (n ? locationLabel(a, n) : '—')
  const html = `<div class="match-title"><span>${esc(cut(pair[0].name, 40))} · ${fmt(pair[0].n)} → ${esc(cut(pair[1].name, 40))} · ${fmt(pair[1].n)}</span>${btn('large-reset', 'SlidersHorizontal', t('Edit rules', '调整规则'), { c: 'textual' })}</div>
    <h3>${esc(head)}</h3><p class="faint">${t('Unchanged ', '一致 ') + fmt(c.same)} · ${t('Comparison time ', '对照用时 ') + fmt(ms / 1000, 3)} s</p>
    <div class="row wrap"><div class="expand">${select('large-tab', { changes: t('All changes ', '全部变化 ') + fmt(n), ...list }, tab, 'aria-label="' + t('Filter by type', '按变化类型筛选') + '"')}</div>
    <div class="expand">${field('large-query', q, 'type="search" maxlength="120" placeholder="' + t('Find text or ID', '输入文字或编号') + '" aria-label="' + t('Search', '查找') + '"')}</div>${submit(t('Find', '查找'), 'Search', 'outline')}</div>
    <div class="review-lines">${found.map((row) => `<button type="button" class="review-line" data-do="big-row" data-id="${row.id}"><span class="delta-tag tag-${row.type}">${operations()[row.type]}</span><b>${esc(row.name)}</b><span class="diff-brief">${esc(row.value || '')}</span><small>${line(pair[0], row.old)} → ${line(pair[1], row.now)}</small></button>`).join('') || '<p class="empty">' + t('No matching records', '没有符合条件的记录') + '</p>'}</div>
    <div class="review-pager"><span>${total ? fmt(offset + 1) + '–' + fmt(offset + found.length) + ' / ' + fmt(total) : ''}</span>${total > 25 ? button(-25, t('Back', '上一页'), !offset) + button(25, t('Next', '下一页'), offset + found.length >= total) : ''}</div>`
  dialog(
    title(),
    html,
    '<small class="expand">' +
      reminder() +
      '</small>' +
      btn('big-save', 'Download', t('All changes · CSV', '全部变化 · CSV'), { c: 'primary' }),
    { form: 'big-search', c: 'match-dialog' },
  )
}
function showRow(x, e) {
  const side = (src, row) =>
    row
      ? `<section><small>${esc(src.name)} · ${locationLabel(src, row.line)}</small><dl>${src.headers.map((h, i) => '<div><dt>' + esc(h) + '</dt><dd>' + esc(row.cells[i]) + '</dd></div>').join('')}</dl></section>`
      : '<section>—</section>'
  dialog(
    operations()[e.type],
    '<div class="diff-detail">' + side(x.pair[0], e.from) + side(x.pair[1], e.to) + '</div>',
    btn('big-back', 'ArrowLeft', t('Back to results', '返回结果'), { c: 'primary' }),
    { c: 'match-dialog' },
  )
}
export function largeEvents(s) {
  let current = null
  function end() {
    if (current?.worker) current.worker.terminate()
    if (s.pairing?.large) s.pairing = null
    current = null
  }
  $('dialog').addEventListener('close', () => {
    if (!$('dialog').open) end()
  })
  function send(kind, extra = {}) {
    current.worker.postMessage({ kind, ...extra })
  }
  function list() {
    send('page', { offset: current.offset, q: current.q, tab: current.tab })
  }
  function showError(message) {
    end()
    dialog(
      title(),
      '<p>' + esc(message) + '</p>',
      btn('big-pick', 'FileUp', t('Choose files', '重新选择文件'), { c: 'primary' }),
    )
  }
  function onData(x, m) {
    if (x !== current || !$('dialog').open) return
    if (m.kind === 'progress') wait(m.label)
    if (m.kind === 'error') return showError(m.message)
    if (m.kind === 'setup') {
      Object.assign(x, {
        originals: m.pair,
        pair: [...m.pair],
        rule: m.rule,
        large: true,
        run: (rule) => {
          wait(t('Checking records…', '正在核对…'))
          send('run', { rule })
        },
      })
      s.pairing = x
      renderSetup(x)
    }
    if (m.kind === 'result') {
      Object.assign(x, {
        data: m,
        q: '',
        offset: 0,
        tab: m.counts.same === x.pair[0].n && m.counts.same === x.pair[1].n ? 'same' : 'changes',
      })
      list()
    }
    if (m.kind === 'page') showPage(x, m)
    if (m.kind === 'row') showRow(x, m.entry)
    if (m.kind === 'download') {
      download('Arcbolt-changes.csv', m.blob)
      list()
    }
  }
  async function begin(files) {
    requireThat(files.length === 2, t('Choose two files together.', '请一次选中两份文件。'))
    end()
    const x = (current = {})
    wait(t('Preparing local comparison…', '准备本地比较…'))
    try {
      let url = 'big.js'
      if (location.protocol === 'file:') {
        await loadFeature('big-inline')
        if (current !== x || !$('dialog').open) return
        url = URL.createObjectURL(new Blob([globalThis.ArcBigSource], { type: 'text/javascript' }))
      }
      try {
        x.worker = new Worker(url)
      } finally {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      }
      x.worker.onmessage = ({ data }) => onData(x, data)
      x.worker.onerror = () => {
        if (current === x)
          showError(
            t(
              'Could not run this comparison. Try a smaller selection.',
              '无法完成本次大表对照，请缩小范围。',
            ),
          )
      }
      send('open', { files, zh })
    } catch (e) {
      if (current === x) showError(e.message)
    }
  }
  function offer(files) {
    end()
    current = { files }
    const list = files?.map((file) => '<p>' + esc(file.name) + '</p>').join('') || ''
    dialog(
      title(),
      '<p>' + prompt() + '</p><p>' + reminder() + '</p>' + list,
      btn('big-pick', 'FileUp', t('Choose two files', '选择两份文件'), { c: files ? 'outline' : 'primary' }) +
        (files ? btn('big-begin', 'ArrowRight', t('Compare', '比较这两份'), { c: 'primary' }) : ''),
    )
  }
  return {
    offer,
    begin,
    actions: {
      'big-start': () => offer(),
      'big-pick': () => $('big-files').click(),
      'big-begin': () => begin(current.files),
      'big-stop': () => {
        end()
        close()
        toast(t('Comparison stopped', '已停止比较'))
      },
      'large-reset': () => renderSetup(current),
      'large-page': ({ by }) => {
        current.offset = Math.max(0, current.offset + Number(by))
        list()
      },
      'big-row': ({ id }) => send('row', { id: +id }),
      'big-back': () => list(),
      'big-save': () => {
        wait(t('Preparing all changed fields…', '正在导出全部变化…'))
        send('save')
      },
    },
    forms: {
      'big-search': (form) => {
        const data = new FormData(form)
        current.offset = 0
        current.q = String(data.get('large-query'))
        current.tab = data.get('large-tab')
        list()
      },
    },
  }
}
