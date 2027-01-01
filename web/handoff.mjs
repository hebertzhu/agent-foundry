import { formatBytes } from './format.mjs'
import { t, esc, action, small, attrs, modal, el, icon } from './ui.mjs'

function pick(name, id, label, checked = false) {
  return `<label class="carry"><input type="checkbox" name="${name}" value="${esc(id)}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`
}

export function projectNotes(p, manage = false) {
  const list = p?.lessons || []
  if (!list.length) return ''
  return `<details class="brief-group"><summary>${t('Project notes', '项目经验')} · ${list.length}</summary>
 <p class="note">${manage ? t('Removing a note does not change past runs.', '移除后不影响已有任务。') : t('Only chosen notes are sent.', '只带上你选中的经验。')}</p>
 ${list
   .map(
     (n) => `<div class="saved-note"><div>${manage ? '' : pick('lesson', n.id, n.text)}
 ${manage ? `<b>${esc(n.text)}</b>` : ''}<small>${esc(n.title)} · ${esc(n.hash.slice(0, 8))}</small></div>
 ${manage ? small('forget-lesson', 'trash-2', t('Remove note', '移除经验'), attrs('project', p.id) + ' ' + attrs('id', n.id)) : ''}</div>`,
   )
   .join('')}</details>`
}

export function saveNote(r) {
  modal(
    t('Keep a project note', '留下一条项目经验'),
    `<form class="form" data-form="remember" data-id="${r.id}" data-hash="${r.verified}">
 <p class="note">${t('Verified on', '已验收')} · ${esc(r.title)} · ${esc(r.verified.slice(0, 8))}</p>
 <label><span>${t('What should the next attempt consider?', '下次遇到同类问题，应该注意什么？')}</span>
 <textarea name="text" required maxlength="800" rows="4" autofocus placeholder="${t('A decision, constraint or test worth reusing…', '写下一条可以复用的规则、约束或验收方法…')}"></textarea></label>
 <p class="note">${t('Only this text is saved with a reference to the verified patch. You choose when to reuse it.', '仅保存这段文字及验收出处。后续任务可按需勾选。')}</p>
 <div class="form-end">${action('close', '', t('Cancel', '取消'))}<button type="submit" class="btn accent">${t('Save note', '保存经验')}</button></div></form>`,
  )
}

function chunk({ id, lines, name }) {
  const num = (a, b) => `<span class="hunk-lineno">${a ?? '·'} ${b ?? '·'}</span>`
  const range = (field, title, value) =>
    `<label>${title}<input type="number" min="1" max="${lines.length}" value="${value}" data-range="${field}"></label>`
  return `<details class="pick-hunk" data-part="${id}"><summary>${esc(name)} · ${lines[0].now ?? lines[0].old} · ${lines.length} ${t('rows', '行')}</summary>
 <div class="pick-hunk-list" tabindex="0">${lines.map(({ old, now, text }, i) => `<div class="${old == null ? 'good' : now == null ? 'bad' : ''}"><b>${i + 1}</b>${num(old, now)}<code>${old == null ? '+' : now == null ? '−' : ' '}${esc(text)}</code></div>`).join('')}</div>
 <div class="hunk-range">${pick('part', id, t('Include rows', '摘录序号'))}${range('start', t('From', '从'), 1)}${range('end', t('To', '至'), lines.length)}</div></details>`
}

export function inclusions(p, r, opts) {
  const notes = opts.notes.filter((n) => !n.resolved)
  return `<div class="include">
 <strong>${t('Include in this handoff', '这次带上什么')}</strong>
 <p class="note">${t('The goal, project instructions and working copy stay available. Prior replies are optional.', '始终保留目标、项目说明与当前副本。可选带上以下内容。')}</p>
 ${r.error ? pick('failure', 'yes', t('What failed · ', '本轮失败摘要 · ') + r.error.slice(0, 105), true) : ''}
 ${r.messages.length ? pick('last', 'yes', t('Last message · ', '上一条消息 · ') + r.messages.at(-1).text.slice(0, 96), r.mode === 'plan') : ''}
 ${notes.length ? `<details class="brief-group"><summary>${t('Line comments', '行批注')} · ${notes.length}</summary>${notes.map((n) => (n.stale ? `<p class="note">${esc(n.name)} · ${t('File changed, review again', '文件已变更，请重新审阅')}</p>` : pick('attach', n.id, n.name + ':' + n.line + ' · ' + n.text))).join('')}</details>` : ''}
 ${
   opts.parts.length || opts.omitted
     ? `<details class="brief-group" id="pick-lines"><summary>${t('Select lines from the diff', '从改动中摘取几行')}</summary>
 <p class="note">${t('Pick by row number on the left. The other numbers are source lines before and after.', '用最左侧序号选择。右边两列是改动前、后的文件行号。')}</p>
 ${opts.parts.map(chunk).join('')}${opts.omitted ? `<p class="note">${t('Large or binary changes omitted here. Review the full patch in Diff.', '此处略去超长或二进制改动，完整内容请看差异。')}</p>` : ''}</details>`
     : ''
 }
 ${projectNotes(p)}</div>`
}

function renderPreview(plan) {
  const { routes, request, rounds, verify, minutes, focus } = plan
  return `<section class="send-preview" tabindex="-1"><h3>${t('Before you send', '发送前核对')}</h3>
 ${routes.map((r, i) => `<div class="brief-route"><span>${t(i ? 'If it fails' : 'First', i ? '失败后接力' : '本次接手')}</span><div><b>${esc(r.name)}</b> · ${esc(r.model || r.kind)}${r.output ? ' · ' + t('output limit ', '输出上限 ') + r.output.toLocaleString() + ' tokens' : ''}${r.kind === 'gateway' ? '<small>' + t('Up to ' + r.turns + ' model turns per round', '每轮最多 ' + r.turns + ' 次模型调用') + ' · ' + (r.priceIn != null && r.priceOut != null ? t('USD per million input / output', '每百万输入 / 输出美元单价') + ' ' + r.priceIn + ' / ' + r.priceOut : t('Price unknown', '价格未知')) + '</small>' : ''}<small>${esc(r.url || t('Local agent · its own model settings apply', '本机代理 · 使用该工具自己的连接设置'))}</small></div></div>`).join('')}
 <p>${focus.length ? t('Edit scope · ', '限定修改 · ') + esc(focus.join(', ')) : t('Working copy · project scope', '当前副本 · 未限定修改文件')}<br>
 ${t('Up to ', '最多 ')}${rounds}${t(' rounds · ', ' 轮 · 每步 ')}${minutes}${t(' min per step', ' 分钟')}</p>
 <p class="notice">${routes[0].kind === 'gateway' ? (focus.length ? t('The selected files are included in full, even when you quote a shorter excerpt.', '限定文件会附带全文，包括只摘录了几行的文件。') : t('The initial message has a file list. Tools may request file contents later.', '首条包含部分文件目录。后续工具可以请求副本中的文件内容。')) : t('The local tool receives this instruction and can read the working copy.', '本机工具会收到下方指令，也能读取副本。')}
 ${routes.length > 1 || rounds > 1 ? t('Automatic retries may include changes and failures from this attempt.', '自动重试可能附带本次的改动与失败信息。') : ''}
 ${routes.some((r) => r.kind !== 'gateway') ? t('Local agents can run code outside the copy. Use trusted tools only.', '本机工具可能在副本外执行代码。仅使用可信工具。') : ''}
 ${routes.length > 1 && routes[1].kind === 'gateway' ? t('The backup receives the same file scope, updated after the first round.', '备用网关会按相同范围读取首轮后的文件。') : ''}</p>
 <details class="brief-group" open><summary>${t('Initial text', '首轮发送正文')} · ${(request.system.length + request.body.length).toLocaleString()} ${t('characters', '字符')} · ${formatBytes(new TextEncoder().encode(request.system + request.body).length)} UTF-8</summary>
 ${request.system ? `<pre tabindex="0">${esc(request.system)}</pre>` : ''}<pre tabindex="0">${esc(request.body)}</pre></details>
 <details class="brief-group"><summary>${t('Local checks', '本机验收')} · ${verify.length}</summary><pre tabindex="0">${esc(verify.join('\n') || t('No checks set. Applying is disabled.', '未设置验收，无法直接采用。'))}</pre></details>
 </section>`
}

export function editBrief(form) {
  form._packet = null
  form.querySelector('[data-draft]').hidden = false
  form.querySelector('[data-preview]').replaceChildren()
  form.querySelector('[data-preview]').hidden = true
  form.querySelector('[data-act=edit-brief]').hidden = true
  form.querySelector('[type=submit]').textContent = t('Preview handoff', '预览交接')
  form.elements.note.focus()
}

export async function submitBrief(api, form, values) {
  if (form._packet) {
    await api('continue', form._packet)
    return true
  }
  const fd = new FormData(form)
  const parts = [...form.querySelectorAll('[data-part]')]
    .filter((box) => box.querySelector('[name=part]').checked)
    .map((box) => ({
      id: box.dataset.part,
      start: box.querySelector('[data-range=start]').valueAsNumber,
      end: box.querySelector('[data-range=end]').valueAsNumber,
    }))
  const data = {
    ...values,
    id: form.dataset.id,
    round: Number(form.dataset.round),
    hash: form.dataset.hash,
    parts,
    notes: fd.getAll('attach'),
    lessons: fd.getAll('lesson'),
    failure: fd.has('failure'),
    last: fd.has('last'),
  }
  const plan = await api('continue-preview', data)
  if (!form.isConnected || !el('sheet').open) return false
  const view = form.querySelector('[data-preview]')
  view.innerHTML = renderPreview(plan)
  view.hidden = false
  form.querySelector('[data-draft]').hidden = true
  form._packet = { ...data, ticket: plan.ticket }
  form.querySelector('[data-act=edit-brief]').hidden = false
  form.querySelector('[type=submit]').textContent = t('Send and continue', '确认发送并继续')
  view.querySelector('section').focus()
  el('sheet').querySelector('.body').scrollTop = 0
  return false
}
