import { nextAction, actionLabel, hintFor, interpret } from './intent.mjs'
import { codeRequest, requestPanel, requestEvents } from './request-pane.mjs'
import { revisit, rebuild } from './revisit.mjs'
import { followUpEvents } from './follow-up.mjs'
import { readSelection } from './range-panel.mjs'
import { reviewCalculation, acceptCalculation, refreshCondition } from './calculation-review.mjs'
import { attention, inbox, promptAttention, toggleLater } from './attention.mjs'
import { largeEvents } from './large-panel.mjs'
import { workbookEvents } from './workbook-panel.mjs'
import { comparison } from './compare.mjs'
import { matchEvents, setupMatch } from './match-panel.mjs'
import { canCompare, inferComparison, withHeader } from './matching.mjs'
import { reviewEvents } from './review-pane.mjs'
import { linkVersion } from './report.mjs'
import { workingTable } from './adjustments.mjs'
import { correctionEvents, editCell, refreshEstimate } from './corrections.mjs'
import { goalPanel, sendGoal, receiveChecks, addChecks } from './bridge.mjs'
import { reviewReuse, resolveFilters, extraValue } from './reuse-filters.mjs'
import { needMapping, updateMapping, mappedTemplate } from './remap.mjs'
import { loadMethods, addMethod, removeMethod } from './methods.mjs'
import { fillGroups } from './group-editor.mjs'
import {
  t,
  zh,
  language,
  esc,
  id,
  cut,
  fmt,
  tidy,
  displayName,
  original,
  titleFor,
  requireThat,
} from './common.mjs'
import {
  $,
  localGet,
  localSet,
  dialog,
  close,
  toast,
  problem,
  confirmAction,
  btn,
  mini,
  label,
  field,
  area,
  check,
  cancel,
  submit,
  formValues,
  select,
} from './ui.mjs'
import { example } from './examples.mjs'
import { changePreview, openTryout, keyPreview, sampleCode } from './tryout.mjs'
import { kinds as tryKinds } from './work-examples.mjs'
import { allowSources, formats, makeText, pasted, reheader } from './inputs.mjs'
import {
  history as jobs,
  providers,
  agentEvents,
  connectionForm,
  refreshFlow,
  assignment,
} from './agents.mjs'
import { chooseInput, previewInput } from './sheet-picker.mjs'
import { chooseTable } from './sheets.mjs'
import { home, navigation, topbar, library, chips } from './start.mjs'
import { local, storage, subscribe, api } from './storage.mjs'
import {
  History,
  readSnapshot,
  draft,
  writeRequest,
  calculate,
  recipe,
  applyRecipe,
  serialize,
} from './report.mjs'
import { download, markdown, makeDelivery } from './delivery.mjs'
import { exportsPanel } from './export-panel.mjs'
import {
  result,
  pendingTasks,
  evidence,
  sourceDialog,
  viewEditor,
  readEditor,
  preview,
  fixEditor,
  searchMaterials,
  searchHits,
} from './results.mjs'
import { suggest, analyze } from './analysis.mjs'
import {
  help,
  sources,
  commentPanel,
  editItem,
  morePanel,
  editDraft,
  claim,
  palette,
  examplesView,
  methods,
} from './panels.mjs'
import { noteFrom, actionFrom } from './organize.mjs'

const query = new URLSearchParams(location.search)
const defaultLang = document.documentElement.dataset.language
let pref
try {
  pref = (local && sessionStorage.getItem('workspace-language')) || localStorage.getItem('language')
} catch {}
language((query.get('lang') || pref || defaultLang || navigator.language).startsWith('zh'))
function rememberWorkspaceLanguage() {
  if (local) sessionStorage.setItem('workspace-language', zh ? 'zh' : 'en')
}
rememberWorkspaceLanguage()
const standard = () => ({ documents: [], workflows: [], profiles: [], tools: [], runs: [] })
const s = {
  info: standard(),
  sources: [],
  sheetId: '',
  prompt: '',
  tryout: { key: tryKinds.includes(query.get('try')) ? query.get('try') : 'channels', values: {} },
  kind: 'auto',
  page: 'new',
  report: null,
  stats: new Map(),
  history: new History(),
  dirty: false,
  editNo: 0,
  saveText: '',
  recipes: [],
  prompts: {},
  teams: [],
  fold: localGet('fold', false),
  dark: localGet('dark', matchMedia('(prefers-color-scheme: dark)').matches),
  taskFilter: 'all',
  showCount: 30,
  unavailable: false,
}
const stage = $('workspace'),
  shell = $('studio'),
  dlg = $('dialog')
const small = () => matchMedia('(max-width: 870px)').matches
const noteSaved = () => (storage.volatile ? t('This tab only', '仅当前页面') : t('Saved', '已保存'))
const setTheme = () => (document.documentElement.dataset.theme = s.dark ? 'dark' : 'light')
setTheme()
shell.classList.toggle('collapsed', !small() && localGet('collapse', false))
let saving,
  timer,
  editing,
  refreshIndex = 0
function paintNav() {
  const scroll = $('rail').querySelector('.rail-scroll')?.scrollTop || 0
  $('rail').innerHTML = navigation(s)
  $('rail').querySelector('.rail-scroll').scrollTop = scroll
  $('top').innerHTML = topbar(s)
  for (const key of ['undo', 'redo']) {
    const b = $('top').querySelector('[data-do="' + key + '"]')
    if (b) b.disabled = !(key === 'undo' ? s.history.before : s.history.after).length
  }
}
const summarySize = new ResizeObserver(() => {
  const scroller = stage.querySelector('.answer-block .grid-scroll')
  const hint = stage.querySelector('.answer-block .scroll-hint')
  if (!scroller || !hint) return
  const overflow = scroller.scrollWidth > scroller.clientWidth + 1
  hint.hidden = !overflow
  if (overflow) scroller.tabIndex = 0
  else scroller.removeAttribute('tabindex')
})
function draw(preserve = false) {
  const scroll = preserve ? stage.scrollTop : 0
  const views = {
    new: home,
    report: result,
    providers,
    library,
    examples: examplesView,
    methods,
    flows: jobs,
    attention: inbox,
  }
  stage.innerHTML = views[s.page](s)
  summarySize.disconnect()
  const summary = stage.querySelector('.answer-block .measure-grid')
  if (summary) {
    summarySize.observe(summary)
    summarySize.observe(summary.parentElement)
  }
  stage.scrollTop = scroll
  paintNav()
  document.title = (s.report?.title ? cut(s.report.title, 48) + ' · ' : '') + 'Arcbolt'
  if (!preserve) stage.focus({ preventScroll: true })
  if (s.page === 'new') composeHint()
}
async function refresh(redraw = true) {
  const i = ++refreshIndex
  const info = await storage.overview()
  if (i !== refreshIndex) return
  s.info = info
  loadMethods(s)
  if (s.page === 'new' || s.page === 'report' || !redraw) paintNav()
  else if (!['filter-work', 'find-profile'].includes(document.activeElement.name)) draw(true)
  if ($('home-attention')) $('home-attention').innerHTML = promptAttention(s)
  if ($('pending-flows')) $('pending-flows').innerHTML = pendingTasks(s)
  await refreshFlow(s)
}
async function save() {
  clearTimeout(timer)
  if (saving) await saving
  if (!s.report || !s.dirty) return
  const d = s.report,
    current = s.editNo
  saving = storage
    .save(d)
    .then((m) => {
      d.revision = m.revision
      d.updated = m.updated
      if (s.report === d) {
        s.copyNeeded = false
        if (current === s.editNo) s.dirty = false
        s.saveText = s.dirty ? t('Editing…', '正在编辑…') : noteSaved()
        s.info.documents = [m, ...s.info.documents.filter((x) => x.id !== m.id)]
        paintNav()
      }
    })
    .catch((e) => {
      s.copyNeeded = /new(er)? version|另存副本/i.test(e.message)
      s.saveText = t('Not saved', '未保存')
      paintNav()
      throw e
    })
    .finally(() => (saving = null))
  await saving
  if (s.dirty && d === s.report) return save()
}
function changed() {
  s.editNo++
  s.saveText = t('Saving…', '保存中…')
  s.dirty = true
  paintNav()
  clearTimeout(timer)
  timer = setTimeout(() => save().catch(problem), 420)
}
function change(fn, stats = false, repaint = true) {
  const doc = s.report
  s.history.capture(doc)
  fn(doc)
  if (stats) {
    if (doc.previous) doc.previous.reviewed = false
    if (doc.comparison) {
      doc.reviewed = []
      s.difference = null
    }
    s.stats = calculate(doc)
    doc.drafts.forEach((d) => (d.stale = true))
  }
  changed()
  if (repaint) draw(true)
}
async function acceptDraft(flow, update, stats) {
  await save()
  const doc = s.report
  requireThat(doc?.id === flow.scope, t('Open the linked report first.', '请先打开对应成果。'))
  const next = structuredClone(doc)
  update(next)
  if (stats) {
    if (next.previous) next.previous.reviewed = false
    if (next.comparison) next.reviewed = []
    next.drafts.forEach((d) => (d.stale = true))
  }
  serialize(next)
  const meta = await api('flow-apply', {
    id: flow.id,
    ticket: flow.ticket,
    doc: next,
    figuresReviewed: flow.figuresReviewed === true,
  })
  if (doc !== s.report) return
  s.history.capture(doc)
  Object.assign(doc, next, { revision: meta.revision, updated: meta.updated })
  s.info.documents = [meta, ...s.info.documents.filter((x) => x.id !== meta.id)]
  s.stats = calculate(doc)
  s.difference = null
  s.saveText = noteSaved()
  draw(true)
}
function step(undo) {
  if (s.history.step(s.report, undo)) {
    s.stats = calculate(s.report)
    s.difference = null
    changed()
    draw(true)
  }
}
function renew() {
  findings.reset()
  ranker.reset()
  editing = null
  s.history = new History()
  s.difference = null
  s.outputStart = 0
  s.pairing = null
  s.stacking = null
  s.look = null
  s.stats = new Map()
  s.report = null
  s.copyNeeded = false
  s.saveText = ''
  s.showCount = 30
  s.taskFilter = 'all'
  s.filterReview = null
  s.checkPlan = null
  s.templateHint = ''
  s.flow = null
}
async function navigate(page) {
  await save()
  close()
  shell.classList.remove('open')
  renew()
  s.page = page
  draw()
}
async function showHome() {
  return navigate('new')
}
async function openReport(item, created = false) {
  await save()
  const d = typeof item === 'string' ? await storage.open(item) : item
  const stats = calculate(d)
  close()
  shell.classList.remove('open')
  renew()
  s.report = d
  s.page = 'report'
  s.stats = stats
  s.saveText = noteSaved()
  draw()
  if (created) {
    changed()
    await save()
  }
}
function composeSources() {
  const pair = !s.template && canCompare(s.sources)
  const preview = !s.template && inferComparison(s.sources, s.prompt, s.kind)
  const stack = !s.template && s.sources.filter((v) => v.kind === 'table').length > 1
  const start = document.querySelector('.compose-row [data-do="start"] span')
  if (start) start.textContent = preview ? t('Compare', '比较变化') : actionLabel(nextAction(s), local)
  const note = preview
    ? '<span>' +
      t('Check both versions and decide how to match them.', '下一步可选两份材料，确认如何对照。') +
      '</span>'
    : ''
  const shortcuts =
    pair || stack
      ? '<div class="match-shortcuts">' +
        note +
        (pair && !preview
          ? btn('start-compare', 'Columns2', t('Compare files', '比较变化'), { c: 'textual compact' })
          : '') +
        (stack ? btn('start-stack', 'Rows3', t('Combine rows', '合并明细'), { c: 'textual compact' }) : '') +
        (preview
          ? btn(
              'use-one',
              'File',
              s.sources.some((v) => v.kind === 'table')
                ? t('Use one', '只看一份')
                : t('Combine notes', '合写简报'),
              { c: 'textual compact' },
            )
          : '') +
        '</div>'
      : ''
  return shortcuts + (preview ? '' : chooseInput(s))
}
function composeHint() {
  if (!$('input-hint')) return
  const has = s.sources.length > 0
  $('chips').innerHTML = chips(s.sources)
  $('start-sheet').innerHTML = composeSources()
  const typed = s.prompt.trim()
  if ($('tryout')) $('tryout').hidden = has || Boolean(typed)
  const canStart = has || Boolean(typed)
  for (const button of $('drop').querySelectorAll('[data-do="start"],[data-do="start-ai"]'))
    button.disabled = !canStart
  const info = nextAction(s)
  $('pin-paste').hidden = !typed || ['code', 'inbox'].includes(info.path)
  $('prompt').placeholder = has
    ? t('What would you like to find out?', '想从材料里得到什么？')
    : t('Drop a file, paste notes, or describe a task…', '拖入文件、粘贴原文，或写下你想完成的事…')
  $('input-hint').textContent = hintFor(info, local)
  const ask = document.querySelector('.compose-row [data-do="start-ai"]')
  if (ask) ask.hidden = ['code', 'inbox'].includes(info.path)
}
let reading = false
async function addFiles(files, toReport = false) {
  requireThat(!reading, t('Finish reading the current files first.', '请稍等，正在读取上一批文件。'))
  reading = true
  try {
    await parseFiles(files, toReport)
  } finally {
    reading = false
    if ($('pending')) $('pending').textContent = ''
  }
}
async function parseFiles(files, toReport = false) {
  if (!files?.length) return
  const host = toReport ? s.report : s
  const startSources = host.sources
  const next = [],
    errors = []
  const pending = $('pending')
  for (const item of files) {
    if (pending) pending.textContent = t('Reading ', '正在读取 ') + item.name
    try {
      const incoming = await readSelection(item)
      if (!incoming) continue
      allowSources([...startSources, ...next, ...incoming])
      next.push(...incoming)
    } catch (e) {
      errors.push(item.name + ' · ' + e.message)
    }
  }
  if (pending) pending.textContent = ''
  if (
    !toReport &&
    !startSources.length &&
    errors.some((message) => /上限|超出|limit|超过|smaller table|23 MiB|50,000 rows/i.test(message)) &&
    files.length === 2 &&
    files.every((f) => /\.(csv|tsv)$/i.test(f.name))
  )
    return large.offer([...files])
  if (toReport) {
    requireThat(host === s.report, t('The report has changed.', '成果已切换，请重新添加。'))
    if (next.length) {
      s.report.sources.push(...next)
      s.history = new History()
      changed()
      draw(true)
      searchMaterials(s, next[0].id)
    }
  } else {
    allowSources([...s.sources, ...next])
    s.sources = [...s.sources, ...next]
    composeHint()
  }
  if (errors.length)
    dialog(
      t('Some materials need attention', '部分材料需要处理'),
      '<p class="pre">' + esc(errors.join('\n')) + '</p>',
      btn('close', 'Check', t('OK', '知道了'), { c: 'primary' }),
    )
}
async function start(useAI = false, intent = '') {
  if (s.page !== 'new') return
  requireThat(!reading, t('Files are still loading.', '请等材料读取完成。'))
  const txt = s.prompt.trim()
  requireThat(
    s.sources.length || txt,
    t('Add a file or paste some source text.', '请添加文件或粘贴原始材料。'),
  )
  const kind = s.kind === 'text' ? 'brief' : s.kind
  const info = interpret(txt, {
    hasFiles: s.sources.length > 0,
    kind: s.kind,
    template: !!s.template,
    as: intent,
  })
  if (info.path === 'code') return codeRequest(s)
  if (info.path === 'inbox') {
    s.attentionTab = 'now'
    s.attentionWeek = info.week
    s.attentionMax = 60
    return navigate('attention')
  }
  if (info.path === 'missing' || info.path === 'uncertain') return requestPanel(s, info, useAI)
  const promptOnly = info.path === 'request'
  const materials = s.sources.length
    ? s.sources
    : promptOnly
      ? []
      : [pasted(info.material || txt, undefined, s.kind)]
  const goal = info.goal || (s.sources.length || promptOnly ? txt : '')
  requireThat(
    goal.length <= 4000,
    t('Keep the request under 4,000 characters.', '请将需求控制在 4,000 字以内。'),
  )
  if (!s.template && inferComparison(materials, goal, kind) && !promptOnly)
    return setupMatch(s, { sources: materials, goal, ai: useAI })
  if (s.template && needMapping(s, materials, goal)) return
  const review = {}
  const d = promptOnly
    ? writeRequest(goal)
    : s.template
      ? applyRecipe(s.template, materials, goal)
      : draft(materials, goal, kind, '', ['auto', 'table'].includes(kind) ? s.sheetId : '', review)
  if (review.gaps) return reviewCalculation(s, d, review.gaps, useAI)
  return finishNew(d, useAI, promptOnly)
}
async function updateFromFiles(files) {
  if (!files.length) return
  const d = s.report
  requireThat(d && !reading, t('Wait for the current operation.', '请等待当前操作完成。'))
  reading = true
  try {
    const docs = []
    for (const file of files) {
      const entries = await readSelection(file)
      if (!entries) return
      docs.push(...entries)
    }
    requireThat(s.report === d, t('Project changed. Try again.', '成果已切换，请重新选择。'))
    const materials = allowSources(docs)
    if (d.comparison) {
      const base = structuredClone(d.sources.find((s) => s.id === d.comparison.after))
      const pair = allowSources([base, ...materials])
      requireThat(
        materials.some((u) => u.kind === base.kind),
        t('Add a new version of the same type.', '请添加同一类型的新版。'),
      )
      return setupMatch(s, { sources: pair, goal: '', old: d, mode: base.kind })
    }
    const template = recipe(d, d.title)
    const state = { template, reviewMapping: true }
    const tables = materials.map((u) => (u.kind === 'table' ? withHeader(u) : u))
    if (needMapping(state, tables, '')) {
      s.mapping = { ...state.mapping, previous: d }
      return
    }
    return finishNew(applyRecipe(template, tables), false, false, d)
  } finally {
    reading = false
  }
}
async function finishNew(d, useAI = false, promptOnly = false, previous = null, reviewed = false) {
  if (!reviewed && (previous || s.template) && reviewReuse(s, d, previous, useAI)) return
  s.filterReview = null
  if (previous && previous === s.report) {
    d.title = cut(previous.title + t(' · updated', ' · 新版'), 200)
    linkVersion(previous, s.stats, d)
  }
  s.mapping = null
  s.checkPlan = null
  s.reviewMapping = false
  const aim = promptOnly
    ? 'write'
    : d.kind === 'table'
      ? 'analysis'
      : d.kind === 'actions'
        ? 'actions'
        : 'brief'
  await openReport(d, true)
  s.kind = 'auto'
  s.template = null
  s.prompt = ''
  s.sources = []
  s.sheetId = ''
  if (useAI) assignment(s, { purpose: aim })
}
async function setLanguage() {
  await save()
  language(!zh)
  rememberWorkspaceLanguage()
  if (query.has('lang')) {
    query.set('lang', zh ? 'zh' : 'en')
    try {
      history.replaceState(null, '', location.pathname + '?' + query.toString() + location.hash)
    } catch {}
  }
  try {
    localStorage.setItem('language', zh ? 'zh' : 'en')
  } catch {}
  if (s.report) {
    s.stats = calculate(s.report)
    s.saveText = noteSaved()
  }
  close()
  draw(true)
}
async function portable(file) {
  if (!file) return
  requireThat(file.size <= 24 * 1024 * 1024, t('File exceeds 24 MiB.', '文件超过 24 MiB。'))
  const raw = await file.text()
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw Error(
      t('Select an Arcbolt project, connection or template file.', '请选择 Arcbolt 交接文件、连接或模板。'),
    )
  }
  if (data.schema === 'arcbolt.connection/1' && local) {
    const { name, model, url, protocol, output, turns, thinking, priceIn, priceOut } = data
    await navigate('providers')
    return connectionForm(s, {
      name,
      model,
      url,
      protocol,
      output,
      turns,
      thinking,
      priceIn,
      priceOut,
      id: '',
      kind: 'gateway',
    })
  }
  if (['arcbolt.recipe/1', 'arcbolt.recipe/2'].includes(data.schema)) {
    await addMethod(s, data)
    return navigate('methods')
  }
  const d = readSnapshot(data)
  return openReport(d, true)
}
async function leaveForCode(run = '', settings = false) {
  await save()
  if (run) {
    sessionStorage.setItem('run', run)
    sessionStorage.removeItem('compose')
  }
  if (s.report) sessionStorage.setItem('report-back', s.report.id)
  if (settings) sessionStorage.setItem('open-settings', '1')
  location.href = '/code'
}
function paletteOpen() {
  dialog(
    t('Find an action or project', '查找操作或任务'),
    field(
      'palette',
      '',
      'type="search" autofocus placeholder="' +
        t('Search by title, source or action', '搜索标题、材料或操作') +
        '" aria-label="' +
        t('Search', '搜索') +
        '"',
    ) +
      '<div id="palette">' +
      palette(s) +
      '</div>',
    '',
    { c: 'medium' },
  )
}
const large = largeEvents(s)
const workbook = workbookEvents(s)
const matches = matchEvents(s, { finishNew, change, openReport, current: () => comparison(s.report) })
const reviews = reviewEvents(s, { draw, change, editCell, editItem })
const corrections = correctionEvents(s, change)
const agents = agentEvents(s, { acceptDraft, refresh, navigate, save, showHome, openReport })
const requests = requestEvents(s, {
  start,
  composeHint,
  showExample: (key) => openReport(example(key), true),
})
import { rankEvents } from './rank-panel.mjs'
const ranker = rankEvents(s, { draw })
import { boardEvents } from './board-actions.mjs'
const findings = boardEvents(s, { change, draw })
const mail = followUpEvents(s, change)
const actions = {
  ...requests.actions,
  ...mail.actions,
  ...findings.actions,
  ...ranker.actions,
  ...large.actions,
  ...workbook.actions,
  ...matches.actions,
  ...reviews.actions,
  ...agents.actions,
  'use-one': () => {
    s.kind = s.sources.some((src) => src.kind === 'table') ? 'table' : 'brief'
    $('kind').value = s.kind
    composeHint()
  },
  revisit: () => revisit(s.report),
  'fresh-version': () =>
    dialog(
      t('Update from new material', '更新材料'),
      '<p>' +
        t(
          'Keep the original version. The new project gets a summary of previous figures and source names. Existing manual corrections, prose and approvals stay with the original.',
          '保留原版，新版只沿用做法、上版统计摘要和来源名称。手工修正、旧正文和批准都留在原版。',
        ) +
        '</p><p class="muted">' +
        (s.report.comparison
          ? t(
              'The right side becomes the starting point. Check identifier and price assumptions again.',
              '本次的新版将作为下次的原版，请重新确认识别列和价格。',
            )
          : t(
              'Choose the replacement files. You can match columns before recalculating.',
              '请选择替换材料。重新计算前可以确认列名。',
            )) +
        '</p>',
      cancel() +
        btn('copy-report', 'Copy', t('Copy current work', '另存当前副本'), { c: 'soft' }) +
        btn('fresh-files', 'FileUp', t('Select files', '选择新版文件'), { c: 'primary' }),
    ),
  'fresh-files': () => {
    close()
    $('fresh').click()
  },
  ...corrections.actions,
  rail: () => {
    if (small()) {
      shell.classList.toggle('open')
      if (shell.classList.contains('open')) $('rail').querySelector('button').focus()
    } else {
      shell.classList.toggle('collapsed')
      localSet('collapse', shell.classList.contains('collapsed'))
    }
  },
  new: () => {
    s.template = null
    return showHome()
  },
  open: ({ id }) => openReport(id),
  example: ({ key }) => openReport(example(key), true),
  'try-tab': ({ key }) => changePreview(s, key),
  'try-change': () => {
    const { key, values } = s.tryout
    values[key] = !values[key]
    changePreview(s, key)
    $('try-display').querySelector('[data-do=try-change]')?.focus({ preventScroll: true })
  },
  'try-open': () => openTryout(s, openReport),
  'try-source': () =>
    download(
      'waitlist-' + (s.tryout.values.tickets ? 'fixed' : 'first') + '.mjs',
      new Blob([sampleCode(s.tryout.values.tickets)], { type: 'text/javascript' }),
    ),
  library: () => navigate('library'),
  methods: () => navigate('methods'),
  providers: () => navigate('providers'),
  flows: () => navigate('flows'),
  attention: () => {
    s.attentionWeek = false
    const list = attention(s)
    s.attentionTab = list.now.length ? 'now' : list.live.length ? 'live' : list.later.length ? 'later' : 'now'
    s.attentionMax = 60
    return navigate('attention')
  },
  'attention-period': ({ key }) => {
    s.attentionWeek = key === 'week'
    s.attentionMax = 60
    draw(true)
    document.querySelector('.attn-period [aria-pressed="true"]')?.focus({ preventScroll: true })
  },
  'attention-tab': ({ key }) => {
    s.attentionTab = key
    s.attentionMax = 60
    draw(true)
    document.querySelector('.attn [aria-pressed="true"]')?.focus({ preventScroll: true })
  },
  'toggle-later': ({ key }) => {
    toggleLater(s, key)
    draw(true)
    toast(t('Activity updated', '已更新待处理列表'))
  },
  'more-attention': () => {
    s.attentionMax += 60
    draw(true)
  },
  'halt-work': ({ id, group }) =>
    confirmAction(
      t('Stop this task?', '停止这项工作？'),
      t('A running request may still be billed.', '已发出的请求仍可能计费。'),
      async () => {
        await api(group === 'ai' ? 'flow-stop' : 'stop', { id })
        await refresh()
      },
      t('Stop', '停止'),
      true,
    ),
  'to-code': (data) => goalPanel(s, data),
  code: () => leaveForCode(),
  'code-run': ({ id }) => leaveForCode(id),
  'code-settings': () => leaveForCode('', true),
  examples: () => navigate('examples'),
  language: setLanguage,
  theme: () => {
    s.dark = !s.dark
    localSet('dark', s.dark)
    setTheme()
    paintNav()
  },
  help: () => help(s),
  close,
  search: paletteOpen,
  collapse: () => {
    s.fold = !s.fold
    localSet('fold', s.fold)
    paintNav()
  },
  add: () => {
    s.fileTarget = false
    $('files').click()
  },
  'more-input': () => {
    close()
    s.fileTarget = true
    $('files').click()
  },
  portable: () => {
    close()
    $('portable').click()
  },
  'preview-table': () => previewInput(s),
  'remove-input': ({ id }) => {
    s.sources = s.sources.filter((x) => x.id !== id)
    composeHint()
  },
  start: () => start(false),
  'start-ai': () => start(true),
  'pin-paste': () => {
    const src = pasted(s.prompt, undefined, s.kind)
    s.sources = allowSources([...s.sources, src])
    s.prompt = $('prompt').value = ''
    composeHint()
    $('prompt').focus()
  },
  undo: () => step(true),
  redo: () => step(false),
  export: () => exportsPanel(s),
  more: () => morePanel(s),
  sources: () => sources(s),
  print: () => {
    close()
    window.print()
  },
  copy: async () => {
    await navigator.clipboard.writeText(markdown(makeDelivery(s.report)))
    close()
    toast(t('Copied', '已复制'))
  },
  delete: ({ id }) => {
    const d = s.info.documents.find((x) => x.id === id)
    if (!d) return
    confirmAction(
      t('Delete this saved copy?', '删除这份已保存的成果？'),
      d.title +
        '\n' +
        t(
          'Linked tasks are removed too. The source files are unchanged.',
          '关联的执行记录也会删除。原始文件不受影响。',
        ),
      async () => {
        if (s.report?.id === id) {
          await save()
          d.revision = s.report.revision
        }
        await storage.remove(id, d.revision)
        if (s.report?.id === id) await navigate('library')
        await refresh()
      },
      t('Delete', '删除'),
      true,
    )
  },
  'copy-report': async () => {
    // An explicit duplicate preserves the original, including any pending edit.
    // A conflict copy must keep the newer version in storage untouched.
    if (!s.copyNeeded) await save()
    const d = readSnapshot(serialize(s.report))
    d.title = cut(d.title + t(' · copy', ' · 副本'), 180)
    clearTimeout(timer)
    s.dirty = false
    await openReport(d, true)
  },
  'read-src': ({ src }) =>
    s.report.sources.find((x) => x.id === src).kind === 'table'
      ? evidence(s, { src })
      : searchMaterials(s, src),
  source: ({ src, line }) => sourceDialog(s, { source: src, line: +line }),
  'search-sources': () => searchMaterials(s),
  'cite-task': () => {
    const a = actionFrom(cut(original(s.report.sources, s.ref), 30000), s.ref)
    change((d) => d.actions.push(a))
    close()
  },
  'cite-note': () => {
    const x = noteFrom({ ref: s.ref, text: cut(original(s.report.sources, s.ref), 30000) })
    change((d) => d.notes.push(x))
    close()
  },
  header: ({ src }) => {
    const table = s.report.sources.find((x) => x.id === src)
    s.rehead = table
    dialog(
      t('Choose the header', '选择表头'),
      label(
        t('Earlier rows will be excluded from this copy.', '此副本将排除表头之前的行。'),
        select(
          'header',
          Object.fromEntries(
            [{ line: table.headerLine, cells: table.headers }, ...table.rows.slice(0, -1).slice(0, 40)].map(
              (r) => [r.line, r.line + ' · ' + cut(r.cells.join(' / '), 90)],
            ),
          ),
          table.headerLine,
        ),
      ) +
        '<p class="warning">' +
        t(
          'This resets analyses and corrections for this sheet and clears undo history. Export a copy first to preserve your work.',
          '换表头会重置此表的分析和修正，并清除撤销历史。需要保留旧内容时请先导出副本。',
        ) +
        '</p>',
      cancel() + submit(t('Apply', '应用')),
      { form: 'header' },
    )
  },
  evidence: (info) => evidence(s, info),
  groups: ({ id }) => evidence(s, { id, groups: true }),
  'page-left': () => evidence(s, { ...s.evidence, page: s.evidence.page - 1 }),
  'page-right': () => evidence(s, { ...s.evidence, page: s.evidence.page + 1 }),
  'add-view': () =>
    viewEditor(s, suggest(chooseTable(s.report.sources, s.report.goal, s.report.views.at(-1)?.source))),
  view: ({ id }) => viewEditor(s, structuredClone(s.report.views.find((x) => x.id === id))),
  'view-copy': ({ id: source }) =>
    viewEditor(s, { ...structuredClone(s.report.views.find((x) => x.id === source)), id: id() }),
  'remove-view': ({ id }) => change((d) => (d.views = d.views.filter((v) => v.id !== id)), true),
  'reset-groups': () => {
    fillGroups(dlg.querySelector('form'), true)
    preview(s)
  },
  'paste-groups': () => {
    $('group-paste').hidden = false
    dlg.querySelector('[name=group-text]').focus()
  },
  'apply-group-paste': () => {
    fillGroups(dlg.querySelector('form'))
    preview(s)
  },
  'add-filter': () => {
    const v = readEditor(s, dlg.querySelector('form'))
    v.filters.push({ col: v.key < 0 ? 0 : v.key, test: 'ne', value: '' })
    viewEditor(s, v)
  },
  'del-filter': ({ i }) => {
    const v = readEditor(s, dlg.querySelector('form'))
    v.filters.splice(i, 1)
    viewEditor(s, v)
  },
  'add-task': () => editItem(s, '', 'task'),
  'add-note': () => editItem(s, '', 'note'),
  'edit-item': ({ id }) => editItem(s, id),
  'drop-item': ({ id }) => {
    change((d) => {
      d.actions = d.actions.filter((x) => x.id !== id)
      d.notes = d.notes.filter((x) => x.id !== id)
    })
    close()
  },
  'show-more': () => {
    s.showCount += 40
    draw(true)
  },
  comments: () => commentPanel(s),
  comment: ({ id }) => commentPanel(s, id),
  resolve: ({ id }) => {
    change((d) => {
      const c = d.comments.find((x) => x.id === id)
      c.done = !c.done
    })
    commentPanel(s, s.target)
  },
  'drop-comment': ({ id }) => {
    change((d) => (d.comments = d.comments.filter((c) => c.id !== id)))
    commentPanel(s, s.target)
  },
  'inspect-claim': (data) => claim(s, data),
  'remove-draft': ({ id }) => change((d) => (d.drafts = d.drafts.filter((x) => x.id !== id))),
  'edit-draft': ({ id }) => editDraft(s, id),
  promote: ({ id }) => {
    const d = s.report.drafts.find((x) => x.id === id)
    const text = d.sections.map((p) => p.text).join('\n\n')
    const body = [s.report.body, text].filter(Boolean).join('\n\n')
    requireThat(body.length <= 50000, t('Summary length exceeds 50,000 characters.', '正文超出 5 万字。'))
    change((doc) => (doc.body = body))
    stage.querySelector('.summary textarea').focus()
    toast(t('Added to your summary. You can undo this.', '已加入正文，可随时撤销。'))
  },
  revise: ({ id }) => {
    const previous = s.report.drafts.find((x) => x.id === id)
    return assignment(s, {
      purpose: previous.ungrounded ? 'write' : 'brief',
      previous: previous.sections.map((n) => n.text).join('\n\n'),
      goal: t('Revise this draft for clarity and brevity.', '请去掉重复、模糊的表达，保留事实与关键细节。'),
    })
  },
  'save-method': () =>
    dialog(
      t('Save template', '保存模板'),
      label(
        t('Template name', '模板名称'),
        field('name', s.report.title, 'autofocus required maxlength="120"'),
      ) +
        '<p>' +
        (s.report.board
          ? t(
              'Includes the question titles and search terms. No quotations, answers or original files. Check names before sharing.',
              '保存问题标题和查找词，不含选用的引文、判断和原始文件。分享前请检查敏感名称。',
            )
          : t(
              'Includes headers, titles, group labels, mappings and filters. Check for sensitive names. Excludes source rows and drafts.',
              '包含列名、标题、分类对照、筛选与计算规则。请检查是否含敏感名称。不会保存原始行、AI 回答或笔记。',
            )) +
        '</p>',
      cancel() + submit(t('Save', '保存')),
      { form: 'save-method' },
    ),
  'remove-recipe': async ({ id }) => {
    await removeMethod(s, id)
    draw(true)
  },
  'download-recipe': ({ id }) =>
    download(
      'template.arcbolt.json',
      new Blob([JSON.stringify(s.recipes.find((x) => x.id === id))], { type: 'application/json' }),
    ),
  'apply-recipe': async ({ id }) => {
    s.template = s.recipes.find((x) => x.id === id)
    await showHome()
  },
  detach: () => {
    s.template = null
    s.reviewMapping = false
    draw(true)
  },
  'remove-prompt': async ({ id }) => {
    await removeMethod(s, id)
    draw(true)
  },
}
const forms = {
  ...requests.forms,
  ...mail.forms,
  ...findings.forms,
  ...reviews.forms,
  ...large.forms,
  ...workbook.forms,
  ...matches.forms,
  ...agents.forms,
  ...corrections.forms,
  'to-code': (form) => sendGoal(form, s, save),
  'from-code': (form) => addChecks(form, s, openReport, changed, draw),
  revisit: (form) => rebuild(s, form, openReport),
  'check-plan': async (form) => {
    const { d, ai } = acceptCalculation(s, form)
    if (s.checkPlan.revisit) {
      s.checkPlan = null
      return openReport(d, true)
    }
    await finishNew(d, ai)
  },
  'confirm-reuse': (form) => {
    const { doc, previous, ai } = resolveFilters(s.filterReview, form)
    return finishNew(doc, ai, false, previous, true)
  },
  'map-columns': async (form) => {
    const template = mappedTemplate(s, form)
    const d = applyRecipe(template, s.mapping.materials, s.mapping.goal)
    return finishNew(d, false, false, s.mapping.previous)
  },
  close: () => close(),
  view: (form) => {
    const v = readEditor(s, form)
    analyze(workingTable(s.report, v.source), v)
    const index = s.report.views.findIndex((x) => x.id === v.id)
    requireThat(
      index >= 0 || s.report.views.length < 12,
      t('Up to 12 analyses per document.', '每份成果最多 12 张分析表。'),
    )
    change((d) => {
      if (index < 0) d.views.push(v)
      else d.views[index] = v
    }, true)
    close()
    const target = $('v-' + v.id)
    const detail = target?.closest('details')
    if (detail) detail.open = true
    target?.scrollIntoView({ block: 'nearest' })
  },
  item: (form) => {
    const v = formValues(form)
    const task = s.edit.owner !== undefined
    const a = { ...s.edit, text: tidy(v.text) }
    requireThat(a.text, t('Enter text first.', '请填写内容。'))
    if (task) Object.assign(a, { owner: tidy(v.owner), due: tidy(v.due), done: !!v.done })
    else {
      if (a.ref && a.text !== s.edit.text) a.tag = 'edited'
      if (s.report.kind === 'actions') a.decision = !!v.decision
    }
    change((d) => {
      const list = task ? d.actions : d.notes,
        index = list.findIndex((x) => x.id === a.id)
      if (index === -1) list.push(a)
      else list[index] = a
      d.drafts.forEach((x) => (x.stale = true))
    })
    close()
  },
  comment: (form) => {
    const v = formValues(form)
    requireThat(v['comment-body'].trim(), t('Enter a comment.', '请填写批注。'))
    change((d) =>
      d.comments.push({
        id: id(),
        target: s.target,
        body: v['comment-body'].trim(),
        author: v.author.trim(),
        done: false,
        when: Date.now(),
      }),
    )
    commentPanel(s, s.target)
  },
  draft: (form) => {
    const v = formValues(form)
    change(() => {
      s.edit.sections.forEach((sec, i) => (sec.text = v['sec' + i]))
      s.edit.stale = true
    })
    close()
  },
  header: (form) => {
    const src = s.rehead,
      table = reheader(src, Number(formValues(form).header))
    if (src !== table) {
      const d = s.report
      d.sources.splice(d.sources.indexOf(src), 1, table)
      d.edits = d.edits.filter((e) => e.source !== src.id)
      d.views = d.views.filter((x) => x.source !== src.id)
      d.views.push(suggest(table))
      for (const item of [
        ...d.notes,
        ...d.actions,
        ...d.drafts.flatMap((x) => x.sections.flatMap((sec) => sec.evidence)),
      ]) {
        if (item.ref?.source === table.id && item.ref.line <= table.headerLine) item.ref = null
      }
      d.drafts.forEach((x) => (x.stale = true))
      s.stats = calculate(d)
      s.history = new History()
      changed()
      draw()
    }
    close()
  },
  'save-method': async (form) => {
    await addMethod(s, recipe(s.report, formValues(form).name))
    close()
    toast(t('Saved to Templates', '已保存到我的模板'))
  },
}

function busy(node, on) {
  if (on) node.setAttribute('aria-busy', 'true')
  else node.removeAttribute('aria-busy')
}
document.addEventListener('click', async (event) => {
  const b = event.target.closest('button[data-do], .trend-point')
  if (!b || b.disabled || b.hasAttribute('aria-busy')) return
  const key = b.dataset.do
  if (!actions[key]) return
  if ($('palette') && b.closest('#palette')) close()
  if (key !== 'rail') shell.classList.remove('open')
  if ($('dlg-error')) $('dlg-error').hidden = true
  busy(b, true)
  try {
    await actions[key](b.dataset, b)
  } catch (e) {
    problem(e)
  } finally {
    busy(b, false)
  }
})
document.addEventListener('submit', async (event) => {
  event.preventDefault()
  const form = event.target
  if (form.hasAttribute('aria-busy')) return
  busy(form, true)
  if ($('dlg-error')) $('dlg-error').hidden = true
  try {
    await forms[form.dataset.submit]?.(form)
  } catch (e) {
    problem(e)
  } finally {
    busy(form, false)
  }
})
let previewTimer
document.addEventListener('input', (event) => {
  const n = event.target
  if (n.name === 'code-goal' && s.page === 'new') {
    s.prompt = n.value
    $('prompt').value = n.value
    composeHint()
  }
  if (n.type === 'file') return
  if (n.form?.dataset.submit === 'check-plan') return refreshCondition(s, n.form, n)
  if (n.name === 'locate-word') return findings.find(n.value)
  if (n.id === 'prompt') {
    s.prompt = n.value
    composeHint()
  } else if ((n.name === 'report-title' || n.name === 'body') && stage.contains(n) && s.report) {
    if (editing !== n) {
      s.history.capture(s.report)
      editing = n
    }
    s.report[n.name === 'report-title' ? 'title' : 'body'] = n.value
    changed()
  } else if (n.name === 'edit-value') {
    clearTimeout(previewTimer)
    const form = n.form
    previewTimer = setTimeout(() => refreshEstimate(s, form), 140)
  } else if (n.name === 'filter-work') {
    const template = document.createElement('template')
    template.innerHTML = library(s, n.value)
    $('list-content').innerHTML = template.content.querySelector('#list-content').innerHTML
  } else if (n.name === 'palette') $('palette').innerHTML = palette(s, n.value)
  else if (n.name === 'evidence-search') $('hits').innerHTML = searchHits(s, n.value, s.searchIn)
  else if (n.name?.startsWith('filter-val-') || n.hasAttribute('data-valuekey') || n.name === 'group-name') {
    clearTimeout(previewTimer)
    previewTimer = setTimeout(() => preview(s), 180)
  } else {
    reviews.onInput(n)
    agents.onInput(n)
  }
})
document.addEventListener('focusout', (e) => {
  if (editing === e.target) editing = null
})
document.addEventListener('change', async (event) => {
  const n = event.target
  try {
    if (n.id === 'big-files' && n.files.length) return await large.begin([...n.files])
    if (n.name?.startsWith('reuse-')) return extraValue(n)
    if (n.name === 'large-tab') return n.form.requestSubmit()
    if (n.id === 'template-file') return await workbook.choose(n.files[0])
    if (n.name === 'target-sheet') return workbook.target(n)
    if (n.id === 'fresh') return await updateFromFiles([...n.files])
    if (['match', 'stack'].includes(n.form?.dataset.submit)) return matches.onChange(n)
    if (n.name === 'edit-column') return editCell(s, { src: s.cell.source, line: s.cell.line, col: n.value })
    if (n.id === 'files') await addFiles([...n.files], s.fileTarget)
    else if (n.id === 'portable') await portable(n.files[0])
    else if (n.name === 'match-columns') s.reviewMapping = n.checked
    else if (n.name?.startsWith('map-sheet-')) updateMapping(s, n)
    else if (n.name === 'start-table') {
      s.sheetId = n.value
      $('start-sheet').innerHTML = composeSources()
      $('start-sheet').querySelector('select')?.focus({ preventScroll: true })
    } else if (n.name === 'kind') {
      s.kind = n.value
      composeHint()
    } else if (n.form?.dataset.submit === 'view') fixEditor(s, n)
    else if (n.name === 'task-filter') {
      s.taskFilter = n.value
      s.showCount = 30
      draw(true)
    } else if (n.name === 'task-done')
      change((d) => {
        d.actions.find((x) => x.id === n.dataset.id).done = n.checked
        d.drafts.forEach((item) => {
          item.stale = true
        })
      })
  } catch (e) {
    problem(e)
  } finally {
    if (n.type === 'file') n.value = ''
  }
})
function inspectPoint(event) {
  const p = event.target.closest('.trend-point')
  if (!p || p.classList.contains('picked')) return
  const box = p.closest('.trend')
  const prior = box.querySelector('.picked')
  prior.classList.remove('picked')
  prior.setAttribute('tabindex', '-1')
  p.classList.add('picked')
  p.setAttribute('tabindex', '0')
  box.querySelector('figcaption strong').textContent = p.getAttribute('aria-label')
}
stage.addEventListener('pointerover', inspectPoint)
stage.addEventListener('focusin', inspectPoint)
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return
  if (keyPreview(e, s)) return
  if (e.target.matches?.('.trend-point')) {
    const point = e.target
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (step) {
      e.preventDefault()
      const items = point.parentNode.querySelectorAll('.trend-point')
      items[(Number(point.dataset.index) + step + items.length) % items.length].focus()
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      point.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      return
    }
  }
  const mod = e.metaKey || e.ctrlKey
  if (e.key === 'Escape' && !dlg.open && shell.classList.contains('open')) {
    shell.classList.remove('open')
    $('top').querySelector('[data-do=rail]')?.focus()
    return
  }
  if (!dlg.open && mod && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    paletteOpen()
    return
  }
  if (!dlg.open && s.page === 'report' && mod && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save().catch(problem)
    return
  }
  if (!dlg.open && mod && e.key === 'Enter' && s.page === 'new') {
    e.preventDefault()
    $('drop').querySelector('[data-do=start]')?.click()
    return
  }
  if (dlg.open && e.key === 'Enter' && mod && dlg.querySelector('button[type=submit]')) {
    e.preventDefault()
    dlg.querySelector('form').requestSubmit()
    return
  }
  if ($('palette') && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
    const b = [...$('palette').querySelectorAll('button')]
    if (!b.length) return
    const i = b.indexOf(document.activeElement)
    if (e.key === 'Enter') {
      if (i === -1) {
        e.preventDefault()
        b[0].click()
      }
      return
    }
    e.preventDefault()
    b[(e.key === 'ArrowDown' ? i + 1 : i > 0 ? i - 1 : b.length - 1) % b.length].focus()
  }
})
dlg.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
dlg.addEventListener('click', (e) => {
  if (e.target !== dlg) return
  const r = dlg.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
})
let dragLevel = 0
document.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
})
document.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types.includes('Files') || dlg.open) return
  e.preventDefault()
  dragLevel++
  $('drop')?.classList.add('dragging')
})
document.addEventListener('dragleave', () => {
  if (--dragLevel <= 0) {
    dragLevel = 0
    $('drop')?.classList.remove('dragging')
  }
})
document.addEventListener('drop', (e) => {
  if (!e.dataTransfer?.files.length) return
  e.preventDefault()
  dragLevel = 0
  $('drop')?.classList.remove('dragging')
  if (dlg.open) return
  if (s.page === 'new') addFiles([...e.dataTransfer.files]).catch(problem)
  else toast(t('Choose New task before dropping files.', '请先点「新任务」，再拖入文件。'))
})
window.addEventListener('beforeunload', (e) => {
  if (s.dirty) {
    e.preventDefault()
    e.returnValue = ''
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && s.dirty) save().catch(problem)
})
async function init() {
  $('fresh').accept = formats
  $('files').accept = formats
  try {
    s.info = await storage.overview()
    loadMethods(s)
    draw()
    if (s.info.damaged)
      toast(t('Some saved items could not be read.', '部分记录无法读取，已保留原文件。'), true)
    if (storage.volatile)
      toast(
        t('Browser storage unavailable. Export before closing.', '浏览器存储不可用，关闭前请先导出。'),
        true,
      )
    if (local) {
      subscribe(() => refresh())
      if (sessionStorage.getItem('check-draft')) receiveChecks(s)
      else if (sessionStorage.getItem('return-report')) {
        const id = sessionStorage.getItem('return-report')
        sessionStorage.removeItem('return-report')
        if (s.info.documents.some((d) => d.id === id)) await openReport(id)
      }
    }
    if (
      [
        'nature',
        'revenue',
        'interview',
        'launch',
        'budget',
        'agreement',
        'channels',
        'minutes',
        'voices',
      ].includes(query.get('example'))
    ) {
      const options = new URLSearchParams(local ? '' : location.hash.slice(1))
      const demo = example(
        query.get('example'),
        options.get('station'),
        options.get('price'),
        options.get('state') !== 'before',
        options.get('values'),
      )
      await openReport(demo, true)
      // A public link can open a preview of this fictional order only. The
      // user still chooses Download, and it never touches an earlier file.
      if (query.get('example') === 'budget' && options.get('preview') === 'xlsx')
        reviews.actions['out-budget']()
      query.delete('example')
      try {
        history.replaceState(null, '', location.pathname + (query.size ? '?' + query.toString() : ''))
      } catch {}
    }
  } catch (e) {
    draw()
    problem(e)
  }
}
init()
