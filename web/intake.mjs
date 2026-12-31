import { t, esc, el, options, modal, icon, action, changes, download } from './ui.mjs'
import { diffLines } from './panels.mjs'

const title = t('Pick up local changes', '接手已有改动')
const stamp = (step) =>
  '<div class="intake-progress">' +
  [t('Source', '选来源'), t('Files & checks', '选文件和验收'), t('Preview', '预览确认')]
    .map(
      (label, i) =>
        '<span ' +
        (i === step ? 'aria-current="step"' : '') +
        '>' +
        (i < step ? icon('check', 14) : i + 1) +
        ' ' +
        label +
        '</span>',
    )
    .join('') +
  '</div>'
function show(step, ctx, body, cta) {
  modal(
    title,
    `<form class="form intake" data-form="intake">${stamp(step)}${body}
 <div class="form-end">${step ? action('intake-back', 'arrow-left', t('Back', '上一步')) : action('close', '', t('Cancel', '取消'))}
 <button class="btn accent" type="submit">${esc(cta)}${icon(step === 2 ? 'check' : 'arrow-right', 15)}</button></div></form>`,
    '',
    step > 0,
  )
  const form = el('sheet').querySelector('form')
  form._intake = { step, ctx }
  form.closest('.body').scrollTop = 0
  const first = form.querySelector('select, input:not([type=hidden]), textarea, [tabindex="0"]')
  first?.focus({ preventScroll: true })
}

function from(ctx) {
  const { target, trees } = ctx.list
  const choices = trees.map((tree) => [
    tree.root,
    (tree.current ? t('This project · ', '本项目 · ') : '') +
      (tree.branch || 'HEAD') +
      ' · ' +
      tree.base.slice(0, 8) +
      (tree.base === target.head ? '' : t(' · different base', ' · 基线不同')),
    tree.base !== target.head,
  ])
  choices.push(['', t('Another local Git folder…', '其他本机 Git 目录…')])
  const value = ctx.input
  show(
    0,
    ctx,
    `<div class="brief-route"><span>${t('Target', '接收项目')}</span><div><b>${esc(target.name)}</b> · ${esc(target.head.slice(0, 8))}<small>${esc(target.root)}</small></div></div>
 <label>${t('Worktree with uncommitted changes', '改动所在的工作树')}<select name="tree">${options(choices, value.tree)}</select></label>
 <label>${t('Source folder', '来源目录')}<div class="input-group">
 <input name="source" value="${esc(value.source)}" autocomplete="off" required maxlength="2000" ${value.tree ? 'readonly' : ''} placeholder="${t('Absolute Git folder path', 'Git 项目的绝对路径')}">
 ${action('intake-browse', 'folder-open', t('Choose', '选择'))}</div></label>
 <p class="note">${t('Choose a trusted Git folder at the same commit. Pick tracked text changes, including staged additions, from the working tree. Nothing is staged or committed. No agent will be called.', '选择同一提交上的可信 Git 目录。下一步可选已跟踪的文本改动，包括已暂存的新文件。以当前文件内容为准，不暂存、不提交，也不调用模型。')}</p>`,
    t('List changes', '列出改动'),
  )
}
function fileList(ctx) {
  const { source, files, untracked, excluded } = ctx.files
  const input = ctx.input
  const summary = [
    untracked ? t(untracked + ' untracked entries omitted', untracked + ' 个未跟踪项未带入') : '',
    excluded
      ? t(
          excluded + ' protected, private or unsupported files omitted',
          excluded + ' 个受保护、私密或不支持的文件已排除',
        )
      : '',
  ].filter(Boolean)
  const kinds = { M: t('Edited', '修改'), A: t('New', '新增'), D: t('Deleted', '删除') }
  const list = files
    .map(
      (file) =>
        `<label class="carry"><input type="checkbox" name="include" value="${esc(file.path)}" ${input.files.includes(file.path) ? 'checked' : ''}><span class="intake-kind">${kinds[file.kind]}</span><span class="expand">${esc(file.path)}</span>${changes(file)}</label>`,
    )
    .join('')
  const note = t(
    'Untracked files stay out. To include a new text file, stage it in the source project first.',
    '未跟踪文件不会带入。如需加入新文本文件，请先在来源项目中暂存。',
  )
  const top = `<div class="brief-route"><span>${t('Source', '来自')}</span><div><b>${esc(source.branch || source.name)}</b> · ${esc(source.head.slice(0, 8))}<small>${esc(source.root)}</small></div></div>
 ${summary.length ? '<p class="notice">' + esc(summary.join(' · ')) + '</p>' : ''}`
  if (!files.length) {
    show(
      1,
      ctx,
      top +
        '<div><h3>' +
        t('No eligible changes', '没有可接手的改动') +
        '</h3><p class="note">' +
        note +
        '</p></div>',
      t('Refresh', '刷新'),
    )
    return
  }
  show(
    1,
    ctx,
    top +
      `<fieldset class="include intake-list"><legend>${t('Files · up to 50', '选择文件 · 最多 50 个')}</legend>${list}</fieldset>
 <small>${note}</small>
 <label>${t('What should the change do?', '这些改动要解决什么问题？')}<textarea name="goal" required maxlength="16000" rows="2">${esc(input.goal)}</textarea></label>
 <label>${t('Verification commands', '验收命令')}<textarea name="verify" spellcheck="false" placeholder="node --test" maxlength="6000">${esc(input.verify)}</textarea><small>${t('One executable per line. Leave blank for review only. Applying requires a passed check.', '每行一条。留空时仅审阅，验收通过后才能采用。')}</small></label>
 <details class="config" ${input.setup ? 'open' : ''}><summary>${t('Optional setup & time limit', '准备命令与超时（可选）')}</summary>
 <label>${t('Setup in the copy', '副本准备命令')}<textarea name="setup" spellcheck="false" maxlength="6000">${esc(input.setup)}</textarea>
 <small>${t('Left blank by default. Setup can run code on your computer.', '默认留空。准备命令能在本机执行代码。')}</small></label>
 <label>${t('Minutes per step', '单步分钟上限')}<input name="minutes" type="number" min="1" max="120" value="${esc(input.minutes)}" required></label></details>`,
    t('Preview changes', '预览改动'),
  )
}
function preview(ctx) {
  const { source, target, selected, patch, setup, verify, minutes, goal } = ctx.plan
  const parts = patch.split(/^diff --git /m).slice(1)
  const command = (name, lines) =>
    lines.length ? '<div><b>' + name + '</b><pre tabindex="0">' + esc(lines.join('\n')) + '</pre></div>' : ''
  const code = selected
    .map(
      (file, i) =>
        `<details class="brief-group" ${i === 0 ? 'open' : ''}><summary>${esc(file.path)} ${changes(file)}</summary>${diffLines('diff --git ' + parts[i])}</details>`,
    )
    .join('')
  const willRun = verify.length || setup.length
  show(
    2,
    ctx,
    `<section class="send-preview">
 <h3>${esc(goal)}</h3>
 <div class="intake-path"><div><small>${t('Read from', '只读来源')}</small><strong>${esc(source.branch || source.name)}</strong><small>${esc(source.root)}</small></div>${icon('arrow-right', 17)}
 <div><small>${t('Independent copy of', '独立副本基线')}</small><strong>${esc(target.name)} · ${esc(target.head.slice(0, 8))}</strong><small>${esc(target.root)}</small></div></div>
 ${target.dirty ? '<p class="notice">' + t('You can review this copy now. Applying later requires a clean target at the same commit.', '接收项目有本地改动，仍可在独立副本中验收。之后采用时，接收项目必须干净且基线相同。') + '</p>' : ''}
 <div class="field-title"><b>${selected.length}${t(' files', ' 个文件')}</b>${action('intake-download', 'download', t('Full patch', '完整补丁'), '', 'subtle')}</div>
 ${code}${command(t('Setup', '准备命令'), setup)}${command(t('Checks', '验收命令'), verify)}
 <p class="note">${verify.length ? t('Limit per step · ', '每步限时 ') + minutes + t(' min', ' 分钟') : t('No check set. Applying stays disabled.', '尚未设置验收，无法直接采用。')} · ${t('Arcbolt will not call a model.', '工作台不会调用模型。')}</p>
 <label class="carry"><input type="checkbox" name="confirm" required><span>${willRun ? t('I reviewed the diff and trust the commands above. They can execute code on this computer outside the copy.', '我已核对改动并信任上面的命令。它们能在本机运行代码，执行范围可超出副本。') : t('I reviewed the diff. Create a separate copy for review.', '我已核对改动，同意创建独立副本供审阅。')}</span></label>
 </section>`,
    willRun ? t('Run in copy', '在副本中执行') : t('Create copy', '创建副本'),
  )
}

const alive = (form) => form.isConnected && el('sheet').open
function remember(form) {
  const { ctx } = form._intake
  const data = new FormData(form)
  for (const key of ['tree', 'source', 'goal', 'setup', 'verify', 'minutes'])
    if (data.has(key)) ctx.input[key] = data.get(key)
  if (data.has('goal')) ctx.input.files = data.getAll('include')
}
export function treeChanged(input) {
  const field = input.form.elements.source
  field.readOnly = !!input.value
  field.value = input.value
  if (!input.value) field.focus()
}
export async function intakeAction(api, button, s) {
  const act = button.dataset.act
  if (act === 'intake-open') {
    const id = button.dataset.id,
      project = s.projects.find((p) => p.id === id)
    const draft = button.closest('form')?.elements
    const list = await api('intake-trees', { project: id })
    if (!button.isConnected || el('sheet').open) return
    const tree = list.trees.find((v) => !v.current && v.base === list.target.head)?.root || list.target.root
    return from({
      list,
      input: {
        project: id,
        source: tree,
        tree,
        goal: draft?.goal?.value.trim() || t('Verify the selected local changes', '验收选中的本地改动'),
        verify: draft?.verify?.value ?? project.verify.join('\n'),
        setup: '',
        minutes: project.defaults?.minutes || 15,
        files: [],
      },
    })
  }
  const form = button.form
  const { ctx, step } = form._intake
  if (act === 'intake-browse') {
    const chosen = await api('browse-project')
    if (!chosen || !alive(form)) return
    form.elements.tree.value = ''
    treeChanged(form.elements.tree)
    form.elements.source.value = chosen
  } else if (act === 'intake-back') {
    remember(form)
    if (step === 2) fileList(ctx)
    else from(ctx)
  } else if (act === 'intake-download')
    download('arcbolt-' + ctx.plan.hash.slice(0, 10) + '.patch', ctx.plan.patch)
}
export async function submitIntake(api, form) {
  const { step, ctx } = form._intake
  remember(form)
  const { tree, ...input } = ctx.input
  if (step === 0 || !ctx.files?.files.length) {
    const info = await api('intake-files', { project: input.project, source: input.source })
    if (!alive(form)) return
    if (ctx.files?.source.root !== info.source.root)
      ctx.input.files = info.files.length === 1 ? [info.files[0].path] : []
    ctx.files = info
    fileList(ctx)
  } else if (step === 1) {
    const plan = await api('intake-preview', input)
    if (!alive(form)) return
    ctx.plan = plan
    preview(ctx)
  } else if (form.elements.confirm.checked) {
    const id = await api('intake', { ...input, confirm: true, ticket: ctx.plan.ticket })
    if (alive(form)) {
      el('sheet').close()
      return id
    }
  }
}
