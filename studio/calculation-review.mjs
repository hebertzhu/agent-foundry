import { workingTable } from './adjustments.mjs'
import { analyze, matchFilter, tests, excludes } from './analysis.mjs'
import { t, requireThat, tidy, esc, id, fmt } from './common.mjs'
import { dialog, label, select, field, submit, btn, check } from './ui.mjs'

export function reviewCalculation(s, report, gaps, ai) {
  const table = workingTable(report, report.views[0].source)
  s.checkPlan = { report, gaps, ai, table }
  const columns = Object.fromEntries(table.headers.map((h, i) => [i, h]))
  const choose = (name, title, skip) =>
    label(
      title,
      select(
        name,
        {
          '': t('Choose a column…', '请选择一列…'),
          ...columns,
          ...(skip
            ? {
                skip: t(
                  'Leave this condition out and flag it in the report',
                  '明确不使用此条件，在结果中标注',
                ),
              }
            : {}),
        },
        '',
        'required',
      ),
    )
  const section = (g, i) => {
    const msg = '<strong>' + esc(g.text) + '</strong>'
    const col = choose('col-' + i, t('Column', '对应列'), g.kind === 'filter')
    if (g.kind === 'filter') {
      return (
        '<p>' +
        t('Could not match this condition to a single column and value.', '没找到唯一匹配的列和值。') +
        ' ' +
        msg +
        '</p>' +
        col +
        '<div class="pair">' +
        label(t('Condition', '筛选方式'), select('test-' + i, tests(), g.exclude ? 'ne' : 'eq')) +
        label(
          t('Value', '匹配值'),
          field('value-' + i, g.text, 'maxlength="300" list="candidates-' + i + '"'),
        ) +
        '</div><datalist id="candidates-' +
        i +
        '"></datalist><small role="status" id="match-' +
        i +
        '"></small>'
      )
    }
    if (g.kind === 'ratio')
      return (
        '<p>' +
        msg +
        '</p><div class="pair">' +
        choose('col-' + i, t('Numerator', '分子')) +
        choose('base-' + i, t('Denominator', '分母')) +
        '</div>'
      )
    if (g.kind === 'measure' || g.kind === 'group') return '<p>' + msg + '</p>' + col
    return (
      '<p>' +
      msg +
      '</p>' +
      check(
        'skip-' + i,
        t('Continue without this item and note the omission.', '本次跳过此项，并在结果中标注。'),
        false,
        'required',
      )
    )
  }
  dialog(
    t('Check the request before calculating', '有些要求还不能计算'),
    '<p class="objective">' +
      esc(report.goal) +
      '</p>' +
      gaps.map((g, i) => '<section class="plan-gap">' + section(g, i) + '</section>').join('') +
      '<p class="muted">' +
      t(
        'Change the rules here, or go back to edit the request and files.',
        '可以在这里改条件，也可以返回修改需求或更换文件。',
      ) +
      '</p>',
    btn('close', 'ArrowLeft', t('Back to input', '返回修改')) +
      submit(t('Confirm and calculate', '确认后计算')),
    { form: 'check-plan', c: 'medium' },
  )
}
export function refreshCondition(s, form, target) {
  const i = target.name.split('-')[1]
  const row = s.checkPlan.gaps[i]
  if (row?.kind !== 'filter') return
  const { table } = s.checkPlan
  const column = form.elements['col-' + i].value
  const test = form.elements['test-' + i],
    value = form.elements['value-' + i]
  test.disabled = column === 'skip'
  value.disabled = test.disabled || ['empty', 'present'].includes(test.value)
  const status = form.querySelector('#match-' + i)
  status.textContent = ''
  if (!column || test.disabled) return
  if (target.name.startsWith('col-')) {
    const values = new Set(table.rows.slice(0, 1500).map((r) => r.cells[+column]))
    form.querySelector('#candidates-' + i).innerHTML = [...values]
      .slice(0, 80)
      .map((v) => '<option value="' + esc(v) + '">')
      .join('')
  }
  const f = { test: test.value, value: value.value }
  const total = table.rows.length
  const n = table.rows.reduce((k, r) => k + Number(matchFilter(f, r.cells[+column])), 0)
  status.textContent =
    t('This condition keeps ', '单独使用这条条件，将保留 ') + fmt(n) + ' / ' + fmt(total) + t(' rows', ' 行')
}
export function acceptCalculation(s, form) {
  const { report, table, gaps, ai } = s.checkPlan
  const d = { ...report, views: structuredClone(report.views), caveats: [] }
  const vals = new FormData(form)
  for (const [i, g] of gaps.entries()) {
    const column = vals.get('col-' + i)
    if (column === 'skip' || vals.has('skip-' + i)) {
      d.caveats.push(
        t('Not applied · ', '未执行 · ') +
          (g.kind === 'filter' ? (g.exclude ? t('Exclude ', '排除') : t('Keep only ', '仅保留')) : '') +
          g.text,
      )
      continue
    }
    requireThat(column !== '' && column != null, t('Choose a column.', '请先选择要使用的列。'))
    const col = +column
    if (g.kind === 'filter') {
      const f = { col, test: vals.get('test-' + i), value: tidy(vals.get('value-' + i)) }
      if (!['present', 'empty'].includes(f.test))
        requireThat(f.value, t('Enter the filter value.', '请填写匹配值。'))
      const hits = table.rows.some((r) => matchFilter(f, r.cells[col]) !== excludes(f.test))
      requireThat(
        hits,
        t(
          'No rows match that value. Check the column or go back.',
          '这列没有匹配该条件的行。请检查值或返回修改。',
        ),
      )
      for (const v of d.views) v.filters.push({ ...f })
    }
    if (g.kind === 'ratio') {
      const first = d.views[0]
      d.views = [
        { ...first, id: id(), op: 'ratio', metric: col, denominator: +vals.get('base-' + i) },
        ...d.views.filter((v) => !['count', 'sum', 'share'].includes(v.op)),
      ]
    }
    if (g.kind === 'measure')
      for (const v of d.views) if (!['count', 'distinct', 'ratio'].includes(v.op)) v.metric = col
    if (g.kind === 'group') for (const v of d.views) v.key = col
  }
  for (const v of d.views) analyze(table, v)
  return { d, ai }
}
