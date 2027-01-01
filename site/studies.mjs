import { t, fmt, esc } from '../studio/common.mjs'
import { icon as i } from '../web/icons.mjs'
import topics from './assets/topics.json' with { type: 'json' }
import table from '../records/5/table-answers.json' with { type: 'json' }
import receipts from '../records/5/cord.json' with { type: 'json' }
import coding from '../records/5/coding.json' with { type: 'json' }

// Generate a small static scorecard from the saved runs. No service is contacted.
function sameQuestions() {
  const a = table.deep.filter((q) => q.arm === 'direct').sort((x, y) => x.index - y.index)
  const matched = new Map(table.deep.filter((q) => q.arm === 'arcbolt').map((q) => [q.id, q]))
  if (a.length !== table.planned || matched.size !== a.length) throw Error('Incomplete Flash comparison')
  return a.map((x) => {
    const y = matched.get(x.id)
    if (!y || y.index !== x.index) throw Error('Incorrect question pair')
    const [cn, en, path] = topics[x.id]
    if (!/^csv\/\d+-csv\/\d+\.csv$/.test(path)) throw Error('Missing source table')
    return {
      id: x.id,
      subject: t(en, cn),
      path,
      direct: x.score,
      workspace: y.score,
      calls: y.attempts.length,
      rows: y.refs || [],
    }
  })
}
function numbers(label, value, total) {
  return `<div class="tally"><span>${label}</span><b>${value} / ${total}</b>
 <meter min="0" max="${total}" value="${value}" aria-label="${label}"></meter></div>`
}
export function trialPanel(record) {
  const set = sameQuestions()
  const counts = (code) =>
    set.filter((q) => Number(q.direct === 'hit') * 2 + Number(q.workspace === 'hit') === code)
  const gains = counts(1),
    losses = counts(2),
    both = counts(3),
    neither = counts(0)
  const stat = receipts.runs['deepseek-flash']
  const mem = coding.additionalCheck.followUp
  const group = (list, label) =>
    `<optgroup label="${label}">${list.map((q) => `<option value="${q.id}" data-first="${q.direct}" data-last="${q.workspace}" data-calls="${q.calls}" data-rows="${q.rows.join(', ')}" data-table="${q.path}">${esc(q.subject)}</option>`).join('')}</optgroup>`
  const link = (slug, text) =>
    `<a class="text-link" href="${record(slug)}">${text} ${i('arrow-up-right', 16)}</a>`
  return `<section id="proof" aria-label="WikiTableQuestions">
   <div class="trial-results">
    <div><h3>DeepSeek Flash</h3>
     ${numbers(t('Direct answer', '直接回答'), both.length + losses.length, set.length)}
     ${numbers(t('With Arcbolt', '加入 Arcbolt'), both.length + gains.length, set.length)}
     <p>${t(gains.length + ' improved, ' + losses.length + ' regressed, ' + both.length + ' both right, ' + neither.length + ' both missed.', '新增答对 ' + gains.length + ' 题，丢掉 ' + losses.length + ' 题。两边都对 ' + both.length + ' 题，都错 ' + neither.length + ' 题。')}</p>
    </div>
    <div>
     <label for="pairing">${t('Inspect a question', '逐题检查')}<select id="pairing">${group(gains, t('Only with Arcbolt', '只有工作台正确'))}${group(losses, t('Only direct', '只有直答正确'))}${group(both, t('Both right', '都对'))}${group(neither, t('Both missed', '都错'))}</select></label>
     <p class="pair-picks"><button data-pair="nu-413">${t('Where it helped', '看改善')}</button><button data-pair="nu-3076">${t('A regression', '看退步')}</button><button data-pair="nu-2573">${t('Right row, wrong value', '行对了，值错了')}</button></p>
     <div id="one-pair" role="status"></div>
     <a id="raw-pair" class="text-link" href="https://github.com/ppasupat/WikiTableQuestions/tree/${table.revision}" data-base="https://github.com/ppasupat/WikiTableQuestions/blob/${table.revision}/">${t('Original table', '查看原表')} · <span></span>${i('arrow-up-right', 15)}</a>
    </div>
   </div>
   <div class="trial-note"><p>${t('On the 70 questions with replies from all four routes, assisted Flash got 47, the third-party gateway got 60 directly and 58 with assistance. Its model identity is unverified. Another 22 questions were never attempted on the gateway.', '四路都有回复的 70 题中，Flash 辅助后答对 47 题，第三方网关直答 60 题，辅助后 58 题。网关实际模型未核实，另有 22 题未在网关测试。')}</p>
   ${link('17-table-results', t('Method and costs', '方法与用量'))}</div>
  </section>
  <div class="studies">
   <a href="${record('16-cord-results')}"><span>CORD v2</span><div><h3>${t('100 receipts · ' + stat.direct.tab.score + ' to ' + stat.arcbolt.tab.score + ' fields correct', '100 张收据，从 ' + stat.direct.tab.score + ' 项正确到 ' + stat.arcbolt.tab.score + ' 项')}</h3><p>${t('Flash extracted 496 scorable fields from text. Sixteen improved and three regressed. No OCR was tested.', 'Flash 读取收据文字，496 项可评分。多对 16 项，丢了 3 项。未测试图片识别。')}</p></div>${i('arrow-up-right', 20)}</a>
   <a href="${record('13-retrieval')}"><span>QASPER</span><div><h3>${t('Finding evidence in 831 research questions', '831 个论文问题，能找到多少出处？')}</h3><p>${t('In the top three passages, 4.0 excerpts hit 99 references, keyword search 423 and local reranking 455. This tests retrieval only.', '前三段含标注证据的题数从旧版摘录的 99 增至按词检索的 423，可选本机重排达到 455。只测定位。')}</p></div>${i('arrow-up-right', 20)}</a>
   <a href="${record('21-coding-results')}"><span>Python</span><div><h3>${t('Paging · ' + fmt(mem.before) + ' bytes to ' + fmt(mem.after), '翻页额外内存峰值，从 ' + fmt(mem.before) + ' 降到 ' + fmt(mem.after) + ' 字节')}</h3><p>${t('A new memory limit led to one more Flash round. Local Codex already used 224 bytes. Both passed the functional checks.', '追加内存限制后，Flash 接手重做了一轮。Codex 起初为 224 字节。两者都通过了功能检查。')}</p></div>${i('arrow-up-right', 20)}</a>
  </div>`
}
