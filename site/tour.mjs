import { t, esc, fmt } from '../studio/common.mjs'
import { icon as i } from '../web/icons.mjs'
import { workExample, amounts, kinds } from '../studio/work-examples.mjs'
import { makeDelivery, deliver, download } from '../studio/delivery.mjs'
import { loadFeature } from '../studio/inputs.mjs'
import { source, evaluate, firstTry, fixed } from '../web/tickets.mjs'

const examples = () => ({
  channels: [
    'rows-2',
    t('Sales', '订单核对'),
    t('After the refund, what did we earn?', '剔除退款，实际卖了多少？'),
  ],
  minutes: [
    'list-checks',
    t('Meeting', '会议跟进'),
    t('Who still needs a reminder?', '事情做完了，还要提醒谁？'),
  ],
  voices: [
    'messages-square',
    t('Interviews', '访谈对照'),
    t('What did both teams ask for?', '两次访谈都提到了什么？'),
  ],
  tickets: [
    'square-terminal',
    t('Code', '代码验收'),
    t('Can one person get two tickets?', '同一个人，怎么拿了两张票？'),
  ],
})
const fileTag = (name, ico) => `<div class="file-tag">${i(ico, 17)}${esc(name)}</div>`
const cash = (v) => t('$', '¥') + v
export function demoPanel(app) {
  const tabs = examples()
  return `<section class="shell space" id="demo" data-app="${app}">
    <div class="tour-head"><div class="caption">${i('play', 15)} ${t('Try it here', '直接试试')}</div>
     <div class="tour-options" role="tablist" aria-label="${t('Examples', '示例')}">${Object.entries(tabs)
       .map(
         ([k, [ico, label]], n) =>
           `<button type="button" aria-controls="tour" role="tab" id="task-${k}" data-task="${k}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${i(ico, 18)}${label}</button>`,
       )
       .join('')}</div>
    </div>
    <div id="tour" role="tabpanel" aria-labelledby="task-channels">
     <h2 id="ask">${tabs.channels[2]}</h2>
     <div class="bench"><div id="material">${sourceView('channels', workExample('channels', false))}</div>
     <div class="outbox">
       <div id="answer" aria-live="polite" aria-atomic="true"></div>
       <div class="tour-cta">
        <button id="apply" type="button" class="primary" aria-pressed="false"></button>
        <a href="${app}&amp;example=channels" id="continue" class="text-link">${t('Open report', '打开周报')}${i('arrow-right', 16)}</a>
       </div>
     </div></div>
     <div class="tour-foot"><span>${i('shield-check', 16)}${t('Sample data. Runs in your browser without AI.', '虚构示例，浏览器内处理，不调用模型。')}</span>
      <span id="save-state" role="status"></span>
      <button id="example-file" type="button" class="text-link"></button>
     </div>
     <noscript><a class="text-link" href="${app}&amp;example=channels">${t('Enable JavaScript to run the example.', '请启用 JavaScript 后试用。')}</a></noscript>
    </div>
   </section>`
}
function sourceView(k, m) {
  if (k === 'channels')
    return `<div class="order-head">${fileTag(m.file.name, 'files')}<button id="defaults" type="button">${i('rotate-ccw', 14)}${t('Reset', '重置')}</button></div>
  <table class="invoice"><caption class="sr">${t('Sample orders. Edit amounts to recalculate.', '示例订单，修改金额后重新计算。')}</caption>
   <thead><tr>${m.file.headers.map((name, j) => `<th scope="col">${esc(name)}${j === 3 ? ' ' + i('square-pen', 13) : ''}</th>`).join('')}</tr></thead>
   <tbody>${m.file.rows.map(({ cells: [id, channel, status, amount] }, idx) => `<tr ${idx === 1 ? 'id="refund"' : ''}><th scope="row">${id}</th><td>${channel}</td><td>${status}</td><td><input inputmode="numeric" autocomplete="off" type="text" maxlength="6" pattern="[1-9][0-9]{0,5}" data-price="${idx}" aria-label="${t('Order ' + id + ' amount', '订单 ' + id + ' 金额')}" value="${amount}" required></td></tr>`).join('')}</tbody></table>
  <p class="bench-note">${t('Edit an amount to update the report.', '点金额可以修改，周报会跟着变。')}</p>`
  if (k === 'minutes')
    return (
      fileTag(m.report.sources[0].name, 'file-text') +
      `<p class="memo">${t('Decision · Move the pilot to January 15.', '决定 · 试点推迟到 1 月 15 日。')}</p>
  <ul class="memo-list">${m.report.actions.map((a) => `<li class="${a.done ? 'complete' : ''}">${i(a.done ? 'circle-check' : 'square', 17)}<span>${esc(a.text)}</span><b>${esc(a.owner || t('Unassigned', '待分配'))}</b><small>${esc(a.due || t('Date open', '时间未定'))}</small></li>`).join('')}</ul>`
    )
  if (k === 'voices')
    return m.quotes
      .map(
        (q, j) =>
          `<figure class="soundbite">${fileTag(m.report.sources[j].name + t(' · line ', ' · 第 ') + q.ref.line + t('', ' 行'), 'file-text')}<blockquote>“${esc(q.text)}”</blockquote></figure>`,
      )
      .join('')
  const checks = [
    t('The first person gets the seat', '第一位候补拿到票'),
    t('No second ticket for the same person', '同一人不能再次拿票'),
    t('An empty line releases the seat', '无人候补时释放座位'),
  ]
  return (
    fileTag(t('Returned ticket · local tests', '退票候补 · 本地验收'), 'square-terminal') +
    `<p class="memo">${t('In line · Mia, Mia, Noah', '候补顺序 · 小米、小米、阿诺')}</p><ul class="memo-list">${m.checks.map((pass, j) => `<li class="${pass ? 'test-ok' : 'test-fail'}">${i(pass ? 'circle-check' : 'circle-alert', 18)}<span>${checks[j]}</span><b>${pass ? t('Passed', '通过') : t('Failed', '未通过')}</b></li>`).join('')}</ul>`
  )
}
function answer(k, m, on) {
  if (k === 'channels') {
    const refund = cash(fmt(+m.file.rows[1].cells[3]))
    return [
      on
        ? t('Collected · 4 paid orders', '实际到账 · 4 笔已支付')
        : t('Order total · 5 orders', '订单合计 · 5 笔订单'),
      cash(m.total),
      on
        ? t(
            'Order 002 excluded · ' + cash(m.gross) + ' − ' + refund,
            '已扣第 002 笔退款 · ' + cash(m.gross) + ' − ' + refund,
          )
        : t(
            'Order 002 was refunded. Its ' + refund + ' is still in the total.',
            '第 002 笔已退款，' + refund + ' 还在合计里。',
          ),
      on ? t('Restore the refund', '恢复原合计') : t('Subtract ' + refund, '扣除 ' + refund + ' 退款'),
      t('Open report', '打开周报'),
      t('Download Excel', '下载 Excel'),
      'xlsx',
      `<div class="fractions">${m.byChannel.map((row) => `<div><span>${row.label}</span><b>${cash(row.amount)}</b><span>${fmt(row.share * 100)}%</span><meter min="0" max="1" value="${row.share}" aria-label="${esc(row.label)}"></meter></div>`).join('')}</div>`,
    ]
  }
  if (k === 'minutes')
    return [
      t('Draft email', '跟进邮件草稿'),
      t(m.mail.open + ' tasks left', m.mail.open + ' 项待落实'),
      on
        ? t(
            'Mina is done. Only Noah gets a reminder. The artwork still needs an owner.',
            '小梁已完成。只提醒小乔，另列设计稿等人认领。',
          )
        : t('Remind Mina and Noah. Ask who can take the artwork.', '提醒小梁和小乔，确认谁负责设计稿。'),
      on ? t('Reopen the task', '恢复待办') : t('Mark budget done', '标记预算已完成'),
      t('Read email', '看完整邮件'),
      t('Download the draft', '下载跟进稿'),
      'txt',
    ]
  if (k === 'voices')
    return [
      t('Topic found in both files', '两份材料均提到'),
      t('Row numbers', '导出的行号'),
      on
        ? t('Both quotes are selected for the brief.', '两条原话已选用，可随简报交付。')
        : t('Both teams want to keep row numbers when exporting.', '两份材料都提到，希望导出后能保留行号。'),
      on ? t('Clear selection', '取消选用') : t('Keep both quotes', '选用两条原话'),
      t('Check quotes', '核对原文'),
      on ? t('Download Word', '下载 Word') : '',
      'docx',
    ]
  return [
    t('Prewritten code · runs here', '本页执行预设代码'),
    t(m.checks.filter(Boolean).length + ' of 3 passed', m.checks.filter(Boolean).length + ' 项通过'),
    on
      ? t('Mia gets the seat. Noah is next.', '小米拿到票，下一位是阿诺。')
      : t(
          'Mia joined twice. She could get the next ticket, too.',
          '小米重复登记了。第一张给了她，下一张还可能给她。',
        ),
    on ? t('Undo fix', '撤回修复') : t('Remove duplicates & run', '去重后再验收'),
    t('Compare two fixes', '对比两份方案'),
    t('Download JavaScript', '下载示例代码'),
    'mjs',
  ]
}
export function attachTour(get) {
  const root = get('demo'),
    apply = get('apply'),
    open = get('continue'),
    file = get('example-file')
  const choices = [...root.querySelectorAll('[data-task]')]
  const activated = {},
    defaults = workExample('channels', false).file.rows.map((r) => r.cells[3])
  let values = defaults.slice(),
    k = 'channels',
    current,
    generation = 0,
    busy = false
  const origin = root.dataset.app
  const hero = get('refund-now')
  const callout = hero.querySelector('span')
  let edited = false
  function state() {
    const key = k === 'tickets' ? 'code' : k
    const active = kinds.filter((n) => activated[n]).join(',')
    const list = values.map((v) => (/^[1-9]\d{0,5}$/.test(v) ? v : '')).join(',')
    return (
      '#' + key + (active ? '&after=' + active : '') + (list === defaults.join(',') ? '' : '&values=' + list)
    )
  }
  function notify() {
    edited = true
    root.dispatchEvent(new Event('tourchange'))
  }
  const done = () => !!activated[k]
  const fields = () => [...root.querySelectorAll('[data-price]')]
  const valid = () => k !== 'channels' || !!amounts(values)
  function draw(whole = false) {
    const on = done()
    const m = workExample(k, on, values)
    current = m
    generation++
    if (whole || k !== 'channels') {
      get('material').innerHTML = sourceView(k, m)
      if (k === 'channels') {
        fields().forEach((input, index) => {
          input.value = values[index]
        })
        get('defaults').onclick = () => {
          values = defaults.slice()
          activated.channels = false
          fields().forEach((input, n) => (input.value = values[n]))
          draw()
          notify()
        }
      }
    }
    get('save-state').textContent = ''
    if (k === 'channels') {
      const amount = fmt(+m.file.rows[1].cells[3])
      callout.textContent = !valid()
        ? t('Check the order amounts', '检查订单金额')
        : on
          ? t('View the report after the refund', '查看扣除退款后的周报')
          : t('Try subtracting a $' + amount + ' refund', '试着扣掉一笔 ' + amount + ' 元退款')
      get('refund').classList.toggle('subtracted', on)
      fields().forEach((input) => input.setAttribute('aria-invalid', String(!input.validity.valid)))
    }
    const [cap, total, note, cta, label, save, ext, chart = ''] = answer(k, m, on)
    apply.setAttribute('aria-pressed', String(on))
    apply.innerHTML =
      i(on ? 'rotate-ccw' : k === 'channels' ? 'minus' : k === 'tickets' ? 'play' : 'check', 17) + cta
    file.hidden = !save
    file.innerHTML = i('download', 16) + save
    file.dataset.ext = ext
    apply.disabled = !valid()
    file.disabled = !valid() || busy
    open.innerHTML = label + i('arrow-right', 16)
    if (!valid()) {
      open.hidden = true
      apply.innerHTML = t('Check amounts', '请先检查金额')
      get('answer').innerHTML =
        `<strong>${t('Check the amount', '请检查金额')}</strong><p>${t('Use a whole amount from 1 to 999999 for each order.', '每笔请输入 1 至 999999 的整数。')}</p>`
      return
    }
    open.hidden = false
    open.href =
      k === 'tickets'
        ? '#tickets'
        : origin +
          '&example=' +
          k +
          '#state=' +
          (on ? 'after' : 'before') +
          (k === 'channels' ? '&values=' + values.join(',') : '')
    get('answer').innerHTML = `<span>${cap}</span><strong>${total}</strong><p>${note}</p>${chart}`
  }
  function choose(key, focus = false) {
    if (!kinds.includes(key)) return
    k = key
    for (const tab of choices) {
      const yes = tab.dataset.task === k
      tab.setAttribute('aria-selected', String(yes))
      tab.tabIndex = yes ? 0 : -1
      if (yes && focus) tab.focus({ preventScroll: true })
    }
    get('tour').setAttribute('aria-labelledby', 'task-' + k)
    get('ask').textContent = examples()[k][2]
    draw(true)
    if (focus) notify()
  }
  choices.forEach((tab, n) => {
    tab.onclick = () => choose(tab.dataset.task, true)
    tab.onkeydown = (e) => {
      if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const pos =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? choices.length - 1
            : (n + (e.key === 'ArrowLeft' ? -1 : 1) + choices.length) % choices.length
      choose(choices[pos].dataset.task, true)
    }
  })
  root.oninput = (e) => {
    if (e.target.matches('[data-price]')) {
      values = fields().map((el) => el.value)
      draw()
      notify()
    }
  }
  apply.onclick = () => {
    if (!valid()) return
    activated[k] = !done()
    draw()
    notify()
  }
  file.onclick = async () => {
    if (!valid() || busy) return
    const mark = generation
    const active = () => mark === generation
    busy = true
    file.disabled = true
    try {
      if (k === 'tickets') {
        const code =
          source(done() ? fixed : firstTry) +
          '\nconst checks = (' +
          String(evaluate) +
          ')(release)\nconsole.log(checks)\nif (!checks.every(Boolean)) process.exitCode = 1\n'
        download(
          'ticket-' + (done() ? 'fixed' : 'first') + '.mjs',
          new Blob([code], { type: 'text/javascript' }),
        )
      } else {
        const { report } = current
        const doc = makeDelivery(report, false, true, report.title)
        const ext = file.dataset.ext
        get('save-state').textContent = t('Preparing…', '正在生成…')
        if (ext !== 'txt') await loadFeature('publish', true)
        await deliver(doc, ext, false, undefined, active)
      }
      if (active()) get('save-state').textContent = t('Download started', '已开始下载')
    } catch (error) {
      if (active()) get('save-state').textContent = error.message
    } finally {
      busy = false
      file.disabled = !valid()
    }
  }
  hero.onclick = () => {
    activated.channels = !!amounts(values)
    choose('channels')
    if (valid()) open.focus({ preventScroll: true })
    else
      fields()
        .find((el) => !el.validity.valid)
        ?.focus({ preventScroll: true })
    notify()
  }
  const task = (at) => (at === 'code' ? 'tickets' : kinds.includes(at) && at !== 'tickets' ? at : null)
  const follow = () => {
    const [at, ...rest] = location.hash.slice(1).split('&')
    const key = task(at)
    if (!key) return
    const params = new URLSearchParams(rest.join('&'))
    const saved = params.get('values')
    if (saved && /^(?:\d{0,6},){4}\d{0,6}$/.test(saved)) values = saved.split(',')
    if (params.has('after')) for (const n of kinds) activated[n] = params.get('after').split(',').includes(n)
    choose(key)
    root.scrollIntoView()
  }
  addEventListener('hashchange', follow)
  choose('channels')
  follow()
  return (id) =>
    task(id.split('&')[0]) || id === 'demo' || (edited && (!id || id === 'top')) ? state() : location.hash
}
