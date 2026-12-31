import { esc, t, fmt } from '../studio/common.mjs'
import { icon } from '../web/icons.mjs'
import scores from '../records/4/comparisons.json' with { type: 'json' }

function tasks() {
  const direct = t('Direct answer', '直接回答')
  return {
    dual: {
      name: t('61 tables · two formulas', '61 张财报表 · 双算式'),
      labels: [direct, t('Two formulas', '两份算式')],
      text: t(
        'Two independent sessions wrote formulas. Arcbolt checked the inputs, did the math locally and sent disagreements back for review. The amount and unit both had to match.',
        '让两个独立会话各写一份算式。Arcbolt 在本机取数、复算，把分歧交回模型核对。数字和单位都对才算答对。',
      ),
      page: '23-two-formulas',
    },
    single: {
      name: t('120 tables · one formula', '120 张财报表 · 单算式'),
      labels: [direct, t('One formula', '一份算式')],
      text: t(
        'One session chose the figures and wrote a formula. Arcbolt calculated the answer. On half the questions, the model also needed the accompanying text. Units count.',
        '让模型选数列式，由 Arcbolt 计算。半数问题还需读表格旁的正文。单位答错也会失分。',
      ),
      page: '21-numbers',
    },
    estimate: {
      name: t('96 tables · second opinion', '96 张财报表 · 独立试算'),
      labels: [t('Estimate alone', '独立试算'), t('After review', '合并复核')],
      text: t(
        'One session estimated the answer while another wrote a formula. Disagreements went back for review. Both results come from one run. Its time and calls are counted once.',
        '一个会话独立试算，另一个会话列式。答案不同再复核。两项成绩取自同一次执行，只统计整次的时间和调用。',
      ),
      page: '22-independent',
    },
    reading: {
      name: t('160 questions · source text', '160 道原文问答 · 两次阅读'),
      labels: [direct, t('Two readings', '独立读两遍')],
      text: t(
        'Two sessions separately marked the source or left a blank. Disagreements went back for review. Each passage has four questions. A blank only scores if the source lacks an answer.',
        '两个会话分别标出原文或留空，意见不同时再核对。每段有 4 题，只有原文找不到答案时，主动留空才得分。',
      ),
      page: '19-cross-read',
    },
  }
}
const routes = () => ({
  'flash-high': t('High', '高推理'),
  'flash-off': t('Off', '关推理'),
  codex: t('Codex · local CLI', 'Codex · 本机'),
  astra: t('Astra · gateway', 'Astra · 网关'),
})
function options(items) {
  return Object.entries(items)
    .map(([key, name]) => `<option value="${key}">${esc(name)}</option>`)
    .join('')
}

export function comparisonPanel() {
  const names = routes()
  return `<div class="receipt">
  <div class="case-options">
    <label>${t('Choose a task', '选任务')}<select id="study">${options(Object.fromEntries(Object.entries(tasks()).map(([k, v]) => [k, v.name])))}</select></label>
    <label>${t('DeepSeek Flash reasoning', 'DeepSeek Flash 推理设置')}<select id="effort">${options({ 'flash-high': names['flash-high'], 'flash-off': names['flash-off'] })}</select></label>
    <label>${t('Compare with', '和谁比')}<select id="peer">${options({ codex: names.codex, astra: names.astra })}</select></label>
  </div>
  <div id="comparison-chart" aria-live="polite" aria-atomic="true">${chart('dual', 'flash-high', 'codex')}</div>
  </div>`
}
function countPair(a, b, n) {
  const both = a.correct.filter((id) => b.correct.includes(id)).length
  return {
    both,
    neither: n - a.correct.length - b.correct.length + both,
    onlyA: a.correct.length - both,
    onlyB: b.correct.length - both,
  }
}
export function chart(key, flash, peer) {
  const task = tasks()[key]
  const batch = scores[key]
  const n = batch.total
  const a = batch[flash],
    b = batch[peer]
  const short = peer === 'codex' ? 'Codex' : 'Astra'
  const row = (step, j) => {
    const count = step.correct.length
    const cost =
      step.calls == null
        ? t('Included below', '计入下一行')
        : t(
            step.calls + ' calls · ' + fmt(step.medianMs / 1000, 3) + ' s',
            step.calls + ' 次调用 · ' + fmt(step.medianMs / 1000, 3) + ' 秒',
          )
    return `<div class="score-line">
     <span>${task.labels[j]}</span><span class="score-track" aria-hidden="true"><span style="width:${(100 * count) / n}%"></span></span>
     <strong>${count} <small>/ ${n}</small></strong><span class="score-cost">${cost}</span></div>`
  }
  const model = (name, pair) => {
    const { onlyA, onlyB } = countPair(...pair, n)
    const change =
      onlyA && onlyB
        ? t(
            onlyB + ' newly correct · ' + onlyA + ' lost',
            '新答对 ' + onlyB + ' 题，另有 ' + onlyA + ' 题从对变错',
          )
        : onlyA
          ? t(onlyA + ' lost with no gains', '原先答对的有 ' + onlyA + ' 题丢分，没有新增得分')
          : onlyB
            ? t('Kept all correct answers and gained ' + onlyB, '保住原有得分，多答对 ' + onlyB + ' 题')
            : t('Same correct answers', '答对的题目相同')
    return `<section class="score-group"><h4>${name}<small>${change}</small></h4>${pair.map(row).join('')}</section>`
  }
  const { both, neither, onlyA, onlyB } = countPair(a[1], b[1], n)
  const shared = [
    [onlyA, t('Flash only', '仅 Flash 答对')],
    [onlyB, t(short + ' only', '仅 ' + short + ' 答对')],
    [both, t('Both correct', '双方都答对')],
    [neither, t('Both missed', '双方都失分')],
  ]
  const unit = key === 'reading' ? t('per four-question passage', '每段 4 题') : t('per question', '每题')
  const limits = t(
    'Calls are totals. Time is the median ' +
      unit +
      '. A CLI call can include several requests. Budgets differ. We cannot verify the model behind a third-party gateway.',
    '调用按整组累计，时间为' +
      unit +
      '的中位耗时。一次命令行启动可能包含多次请求。各连接预算不同，第三方网关型号无法独立核验。',
  )
  const note =
    key === 'reading' && flash === 'flash-high'
      ? t(
          'Direct Flash returned no usable result for three passages, affecting 12 questions.',
          'Flash 直问有三段未返回可用结果，涉及 12 题。',
        )
      : key === 'dual' && flash === 'flash-high'
        ? t(
            'On six questions, the two Flash formulas agreed and still missed the answer.',
            'Flash 有 6 题两份算式一致，依然失分。',
          )
        : ''
  const title = t('After the workflow · same questions', '用上同一套流程后，逐题对照')
  const summary = t(
    'With the same workflow, Flash got ' +
      a[1].correct.length +
      ' of ' +
      n +
      ' right. ' +
      short +
      ' got ' +
      b[1].correct.length +
      '.',
    '同样用「' +
      task.labels[1] +
      '」，' +
      n +
      ' 题中 Flash 答对 ' +
      a[1].correct.length +
      ' 题，' +
      short +
      ' 答对 ' +
      b[1].correct.length +
      ' 题。',
  )
  return `<p class="score-about"><strong>${summary}</strong> ${task.text}</p>
  <div class="score-lines">
   ${model('DeepSeek Flash · ' + routes()[flash], a)}${model(routes()[peer], b)}
  </div>
  <div class="score-breakdown"><h4>${title}</h4>
    <dl>${shared.map(([num, name]) => `<div><dt>${name}</dt><dd>${num}</dd></div>`).join('')}</dl>
  </div>
  <p class="meta">${note} ${limits}</p>
  <a class="text-link" href="https://github.com/hebertzhu/arcbolt/blob/main/docs/product/4/${task.page}.md">${t('Method and recorded results', '查看方法与记录')} ${icon('arrow-up-right', 16)}</a>`
}
export function mountComparison(get) {
  const study = get('study'),
    effort = get('effort'),
    peer = get('peer')
  const update = () => {
    for (const opt of peer.options) opt.disabled = !scores[study.value][opt.value]
    if (!scores[study.value][peer.value]) peer.value = 'astra'
    get('comparison-chart').innerHTML = chart(study.value, effort.value, peer.value)
  }
  study.onchange = effort.onchange = peer.onchange = update
  update()
}
