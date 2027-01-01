import { api, local } from './storage.mjs'
import { esc, t, requireThat } from './common.mjs'
import { $, btn, dialog, close, toast, confirmAction, problem } from './ui.mjs'
import { documents } from './findings.mjs'
import { passages } from './evidence.mjs'

export function rankOption(s) {
  if (!local || s.bySource) return ''
  const ready =
    s.boardRanking?.get(s.focusTopic)?.values().next().value?.query ===
    s.report.board.items.find((q) => q.id === s.focusTopic)?.query
  return btn(
    'rank-open',
    'ArrowLeftRight',
    ready ? t('Ranked locally', '已按英语语义重排') : t('Rank English text', '英语排序'),
    { c: 'textual' },
  )
}

export function rankEvents(s, { draw }) {
  let current
  const show = async () => {
    const report = s.report,
      topic = s.focusTopic
    const model = await api('rank-info')
    if (s.report !== report || s.focusTopic !== topic) return
    const q = report.board.items.find((item) => item.id === topic)
    const cells = documents(report.sources)
      .map((doc) => ({ doc, entries: passages(doc, q.query) }))
      .filter((c) => c.entries.length > 1)
    current = { report, q, cells }
    const count = cells.reduce((n, c) => n + c.entries.length, 0)
    const applied = s.boardRanking?.get(topic)?.values().next().value?.query === q.query
    const hint = model.installed
      ? t('Installed and verified. Runs on this computer.', '已安装并通过校验，在本机运行。')
      : model.damaged
        ? t(
            'Model files incomplete or damaged. Download again to repair.',
            '模型文件缺失或损坏，可重新下载修复。',
          )
        : t(
            'Download 23.9 MB from Hugging Face on request. Your text and questions stay on this computer.',
            '点击下载会从 Hugging Face 获取 23.9 MB 文件。资料和问题只在本机处理。',
          )
    dialog(
      t('Rank English passages', '英语原文排序'),
      `<p class="question">${esc(q.title)}</p>
      <p>${count ? t('Reorder ', '将 ') + count + t(' candidates with MiniLM and term scores. Only the order changes. Your selections stay put.', ' 条候选按 MiniLM 与词语得分重新排序。不会修改原文和已选内容。') : t('Each source needs at least two matching passages to rank.', '每份材料至少需要两条匹配原文才能排序。')}</p>
      <p class="hint">${esc(hint)}</p>
      <details class="rank-details"><summary>${t('Source and limits', '来源与范围')}</summary>
      <p>${t('English only. Up to six passages per source. Each pair uses the first 260 characters of the question, a passage up to 540 characters and up to 256 tokens combined. Only this view changes.', '面向英语问题与原文，每份材料最多 6 条。问题取开头 260 字，每段最多 540 字，两者合计最多 256 个词元。只影响本次查看。')}</p>
      <a href="https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2/tree/233902d25c440f23af6f7d6e94d2946bac0bee0a" target="_blank" rel="noreferrer">cross-encoder/ms-marco-MiniLM-L6-v2 · Apache-2.0</a>
      <p class="muted">${esc(model.where)}</p>
      ${model.installed || model.damaged ? btn('rank-remove', 'Trash2', t('Remove model', '移除模型'), { c: 'outline' }) : ''}
      </details>`,
      (applied ? btn('rank-terms', 'RotateCcw', t('Use term order', '恢复按词排序'), { c: 'quiet' }) : '') +
        (model.installed
          ? btn('rank-run', 'ArrowLeftRight', t('Reorder locally', '在本机重新排序'), {
              c: 'primary',
              disabled: !count,
            })
          : btn('rank-install', 'Download', t('Download and verify', '下载并校验'), { c: 'primary' })),
    )
  }
  async function operation(method, rows) {
    const installing = method === 'rank-install'
    const active = current
    dialog(
      installing ? t('Downloading MiniLM', '正在下载 MiniLM') : t('Ranking locally', '正在本机排序'),
      '<p id="rank-progress" role="status">' +
        (installing
          ? t(
              'The existing results are available while the model is being verified.',
              '下载后会逐一校验模型文件，当前结果会保留。',
            )
          : t('Only the order will change.', '仅更新候选顺序。')) +
        '</p>',
      btn('rank-stop', 'Square', t('Stop', '停止'), { c: 'outline' }),
    )
    const element = $('rank-progress')
    const dlg = $('dialog')
    const cancel = () => {
      if (element.isConnected) api('rank-stop').catch(() => {})
    }
    dlg.addEventListener('cancel', cancel)
    try {
      const result = await api(method, { rows })
      if (!element.isConnected || current !== active || active.report !== s.report) return
      if (installing) {
        requireThat(result.installed, t('Check the download and try again.', '请检查下载后重试。'))
        return await show()
      }
      const { cells, q } = active
      const orders = new Map()
      for (const [i, cell] of cells.entries()) {
        const indices = result[i]
        requireThat(
          indices?.length === cell.entries.length &&
            new Set(indices).size === indices.length &&
            indices.every((k) => Number.isInteger(k) && cell.entries[k]),
          t('Could not reorder these passages.', '这些原文暂时无法重排。'),
        )
        orders.set(cell.doc.id, { query: q.query, order: indices.map((k) => cell.entries[k]) })
      }
      s.boardRanking ||= new Map()
      s.boardRanking.set(q.id, orders)
      close()
      draw(true)
      toast(t('English passages reordered on this computer.', '已在本机重新排序。'))
    } catch (e) {
      if (element.isConnected) {
        close()
        problem(e)
      }
    } finally {
      dlg.removeEventListener('cancel', cancel)
    }
  }
  const actions = {
    'rank-open': show,
    'rank-stop': async () => {
      await api('rank-stop')
      close()
    },
    'rank-install': () => operation('rank-install'),
    'rank-run': () =>
      operation(
        'rank-local',
        current.cells.map((c) => ({
          question: current.q.query,
          entries: c.entries.map(({ text, score }) => ({ text, score })),
        })),
      ),
    'rank-terms': () => {
      s.boardRanking?.delete(s.focusTopic)
      close()
      draw(true)
    },
    'rank-remove': () =>
      confirmAction(
        t('Remove the English model?', '移除英语模型？'),
        t(
          'Delete the three downloaded files. All quotations and work files stay here.',
          '删除已下载的三个文件，保留引文和工作文件。',
        ),
        async () => {
          await api('rank-remove')
          s.boardRanking = null
          draw(true)
          toast(t('Model removed.', '模型已移除。'))
        },
        t('Remove', '移除'),
        true,
      ),
  }
  return {
    actions,
    reset: () => {
      current = null
    },
  }
}
