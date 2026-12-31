import { t, esc, cleanFileName, requireThat, refLabel, ranked, displayName } from './common.mjs'
import { workingTable } from './adjustments.mjs'
import { btn, check, label, select } from './ui.mjs'
import { passage } from './extraction.mjs'
import { loadFeature } from './inputs.mjs'
import { download } from './delivery.mjs'

export function digitsField() {
  return (
    '<div id="decimal-picker" hidden>' +
    label(
      t('Decimal places in the answer', '结果保留几位小数'),
      select('digits', Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i, i])), 2),
      t(
        'Ask for one result, e.g. “By what percentage did March revenue grow from February?”',
        '一次算一个结果。例如「3 月的销售额比 2 月增长百分之几？」',
      ),
    ) +
    '</div>'
  )
}

// Never send a worksheet behind the scenes. Each heading or row has its
// own box in the send preview. Show corrected values and mark them as such.
export function calculationScope(report, raw, q) {
  const heads = [],
    rows = []
  let omitted = 0,
    total = raw.total
  for (const s of report.sources.filter((x) => x.kind === 'table')) {
    const table = workingTable(report, s.id)
    const title = displayName(s)
    const header = JSON.stringify(table.headers)
    total += table.rows.length + 1
    if (header.length > 2000) {
      omitted += table.rows.length + 1
      continue
    }
    heads.push({ text: header, where: title + t(' · headers', ' · 列名') })
    for (const row of table.rows) {
      if (!q && rows.length >= 60) break
      const text = JSON.stringify(row.cells)
      if (text.length > 2000) {
        omitted++
        continue
      }
      rows.push({ text, ref: { source: s.id, line: row.line }, corrected: !!row.updates })
    }
  }
  const selected = q ? ranked(rows, q, (r) => r.text, 60, false) : rows
  const selectedRows = selected.map(({ text, ref, corrected }) => ({
    text,
    ref,
    where: refLabel(report.sources, ref) + (corrected ? t(' · corrected', ' · 含修正') : ''),
  }))
  const list = [...heads, ...selectedRows.slice(0, 30), ...raw.entries, ...selectedRows.slice(30)]
  return {
    entries: list.slice(0, 60).map((x, i) => ({ ...x, key: 'S' + (i + 1) })),
    total: q ? list.length + omitted : total,
    omitted,
  }
}

export function chosenStep(job) {
  return job.purpose === 'calculate' && job.chosenFormula
    ? job.nodes.find((n) => n.id === job.chosenFormula && n.result?.calculation) || job.nodes.at(-1)
    : job.nodes.at(-1)
}
function comparisonLabel(node) {
  if (node.role === 'formula') return t('Initial formula', '首次列式')
  if (node.role === 'second') return t('Independent formula', '独立列式')
  if (node.role === 'estimate') return t('Estimate only', '独立试算，仅供参考')
  return t('After review', '复核后')
}
function comparison(job, last) {
  if (last.role !== 'resolve' || !['dual', 'cross'].includes(job.mode)) return ''
  const selected = chosenStep(job)
  const double = job.mode === 'dual'
  const local = last.result.local
  const heading = local
    ? double
      ? t('Matching sources and formulas', '两份取数和算式一致')
      : t('Agreement at the selected precision', '按所选精度核对一致')
    : t('Review the alternatives', '复核前后对照')
  const note = local
    ? t(
        'Agreement can still hide a shared mistake. Check the source figures and units.',
        '双方可能选错同一组数字，请核对依据和单位。',
      )
    : job.state === 'review'
      ? t(
          'Switch without sending another request. Only the selected calculation goes into the report. Check it again after switching.',
          '可以切换算式，无需再请求模型。只有所选版本会加入成果。切换后请重新核对。',
        )
      : t('The full comparison is preserved here.', '此处保留完整对照记录。')
  const rows = job.nodes
    .filter((n) => !local || n !== last)
    .map((n) => {
      const picked = n === selected || (local && n === job.nodes[0])
      const detail = n.result.sections[0]
      const select = n.result.calculation && !local && !picked && job.state === 'review'
      const content =
        detail.formulas?.map((line) => '<p class="arithmetic">' + esc(line) + '</p>').join('') || ''
      const inputs = n.result.calculation?.inputs.map((x) => x.id + ' [' + x.ref + ']').join(' · ')
      const flag = picked && !local ? t('Selected', '已选') : ''
      return (
        '<div class="formula-alternative' +
        (picked ? ' chosen' : '') +
        '"><div class="row between wrap"><span>' +
        comparisonLabel(n) +
        '</span><strong>' +
        esc(detail.text) +
        '</strong></div>' +
        (content && !local
          ? '<details><summary>' +
            t('Formula and inputs', '查看算式和取数') +
            '</summary>' +
            content +
            '<small>' +
            esc(inputs) +
            '</small></details>'
          : '') +
        (select
          ? btn(
              'choose-formula',
              'ArrowLeftRight',
              t(
                n.role === 'formula'
                  ? 'Use initial formula'
                  : n.role === 'second'
                    ? 'Use independent formula'
                    : 'Use reviewed formula',
                '选择' + comparisonLabel(n),
              ),
              {
                data: { step: n.id },
                c: 'textual',
                size: 14,
              },
            )
          : flag
            ? '<small>' + flag + '</small>'
            : '') +
        '</div>'
      )
    })
    .join('')
  return (
    '<div class="callout" id="formula-compare"><strong>' +
    heading +
    '</strong>' +
    rows +
    '<small>' +
    note +
    '</small></div>'
  )
}
export function calculationView(job, node) {
  const final = node === job.nodes.at(-1)
  const { calculation: c, sections } = (final ? chosenStep(job) : node).result
  const pair = comparison(job, node)
  if (c.value === null) return pair + '<p class="warning">' + esc(sections[0].text) + '</p>'
  const allow =
    node === job.nodes.at(-1) &&
    (job.state === 'review' || (job.state === 'closed' && job.resolution === 'accepted'))
  return (
    pair +
    '<section class="plan-output extracted-field"><small>' +
    t('Computed on this device', '本机计算结果') +
    '</small><strong class="pre">' +
    esc(sections[0].text) +
    '</strong>' +
    sections[0].formulas.map((x) => '<p class="arithmetic">' + esc(x) + '</p>').join('') +
    '<small>' +
    t(
      'Rounded once at the end. An approximation sign marks a shortened display.',
      '最后一步统一四舍五入。≈ 表示中间值仅缩短显示。',
    ) +
    '</small></section>' +
    c.inputs
      .map(
        (x) =>
          '<div class="plan-output extracted-field"><strong class="pre">' +
          esc(x.id + ' · ' + x.raw) +
          (x.raw !== x.value ? ' → ' + esc(x.value) : '') +
          (x.percent ? t(' (percentage points)', '（百分数值）') : '') +
          '</strong>' +
          passage({ ...x, value: x.raw }, job.sources) +
          '</div>',
      )
      .join('') +
    (allow
      ? '<div class="row wrap">' +
        btn('save-calculation', 'Download', t('Save calculation as Excel', '导出计算明细'), { c: 'quiet' }) +
        '<small>' +
        t(
          'Includes the question, formulas, source numbers and their locations.',
          '含问题、计算步骤、取值和来源位置。',
        ) +
        '</small></div>'
      : '')
  )
}

export function checkCalculation(last) {
  const empty = last.result.calculation.value === null
  return (
    '<div class="callout" id="figure-check"><strong>' +
    (empty ? t('No calculation', '这次没有列式') : t('Verify the choice of numbers', '请核对取数和单位')) +
    '</strong><p>' +
    (empty
      ? t(
          'Change the question or add evidence. You can keep the gap as a note.',
          '可以换个问法或补充材料，也可把缺口留作备注。',
        )
      : t(
          'Check each period, sign, scale and operation. The model suggests the unit. The label does not convert amounts.',
          '请检查时间、正负号、计量单位和运算方向。单位由模型建议，添加单位不会换算数值。',
        )) +
    '</p>' +
    btn('fix-figures', 'RefreshCcw', t('Revise this step', '修订这一步'), { c: 'textual' }) +
    check(
      'checkedFigures',
      empty
        ? t('Keep this result blank', '我选择保留空白结果')
        : t('I checked the numbers, calculation and units', '已检查取数、算式和单位'),
      false,
    ) +
    '</div>'
  )
}

export async function saveCalculation(job, reviewed) {
  const c = job && chosenStep(job)?.result?.calculation
  requireThat(
    c?.value != null && (job.state === 'review' || (job.state === 'closed' && job.resolution === 'accepted')),
    t('Open a completed calculation.', '请先打开已完成的计算。'),
  )
  requireThat(
    reviewed || job.figuresReviewed,
    t('Verify the inputs before exporting.', '请先核对取数与单位。'),
  )
  const evidence = c.inputs.map((v) => {
    const s = job.sources.find((x) => x.key === v.ref)
    requireThat(
      s?.text.slice(v.start, v.start + v.raw.length) === v.raw,
      t('Reopen this result to check the source.', '请重新打开结果核对出处。'),
    )
    return [v.id, v.raw, v.value, s.key, s.where, v.start + 1]
  })
  const file = {
    language: t('en', 'zh'),
    sheets: [
      {
        name: t('Result', '结果'),
        header: [
          t('Question', '问题'),
          t('Result', '数值'),
          t('Unit', '单位'),
          t('Decimal places', '保留小数位'),
        ],
        rows: [[job.goal, c.value, c.unit, c.digits]],
        widths: [60, 24, 16, 19],
      },
      {
        name: t('Steps', '步骤'),
        header: [
          t('ID', '编号'),
          t('Operation', '算式'),
          t('Inputs in order', '依次取自'),
          t('Shown value', '显示值'),
          t('Shortened display', '近似显示'),
        ],
        rows: c.rows.map((r) => [
          r.id,
          r.formula,
          r.sources.join(', '),
          r.shown,
          r.approx ? t('Yes', '是') : t('No', '否'),
        ]),
        widths: [12, 52, 32, 24, 22],
      },
      {
        name: t('Inputs', '取数'),
        header: [
          t('ID', '编号'),
          t('As written', '原文'),
          t('As used', '取值'),
          t('Excerpt', '片段'),
          t('Location', '出处'),
          t('Start (UTF-16, 1-based)', '起始位（UTF-16，从 1 算起）'),
        ],
        rows: evidence,
        widths: [12, 24, 24, 12, 54, 26],
      },
    ],
  }
  if (['cross', 'dual'].includes(job.mode)) {
    const selected = chosenStep(job)
    file.sheets.push({
      name: t('Comparison', '版本对照'),
      header: [
        t('Stage', '环节'),
        t('Result', '结果'),
        t('Unit', '单位'),
        t('Selected', '是否选用'),
        t('Calculation', '算式'),
        t('Source IDs', '取数位置'),
      ],
      rows: job.nodes
        .filter((n) => !n.result.local)
        .map((n) => {
          const c = n.result.calculation,
            a = c || n.result.estimate
          const picked = selected === n || (selected.result.local && n === job.nodes[0])
          return [
            comparisonLabel(n),
            a.value ?? '',
            a.unit,
            picked ? t('Yes', '是') : t('No', '否'),
            n.result.sections[0].formulas?.join('\n') || '',
            c?.inputs.map((v) => v.id + ' [' + v.ref + ']').join(', ') || '',
          ]
        }),
      widths: [24, 24, 16, 16, 60, 44],
    })
  }
  await loadFeature('publish')
  download(
    cleanFileName(job.title.slice(0, 60)) + '-calculation.xlsx',
    await globalThis.ArcPublish.create('xlsx', file),
  )
}
