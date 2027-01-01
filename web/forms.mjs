import { apiState, limitsFields, blocked } from './request-limits.mjs'
import { inclusions, projectNotes } from './handoff.mjs'
import { zh, t, icon, esc, attrs, action, small, options, modal, repo, el, active, stateIcon } from './ui.mjs'
import { projectName } from './panels.mjs'

export const go = (label, ico = 'arrow-up') =>
  `<button type="submit" class="btn accent">${icon(ico)}${esc(label)}</button>`
export const label = (name, body, help = '') =>
  `<label><span>${name}</span>${body}${help ? `<small>${help}</small>` : ''}</label>`
const input = (name, value = '', placeholder = '', options = '') =>
  `<input type="text" autocomplete="off" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${options}>`
const area = (name, value = '', placeholder = '', options = '') =>
  `<textarea name="${name}" rows="2" placeholder="${esc(placeholder)}" spellcheck="false" ${options}>${esc(value)}</textarea>`
const select = (name, list, value, more = '') =>
  `<select name="${name}" ${more}>${options(list, value)}</select>`
const cancel = () => action('close', '', t('Cancel', '取消'))
const revision = (s) => `<input type="hidden" name="routeRevision" value="${esc(s.routeRevision)}">`
const address = (p) => [p.model, p.url ? new URL(p.url).host : ''].filter(Boolean).join(' · ')
export const agents = (s) =>
  s.profiles.map((p) => [
    p.id,
    [p.name, address(p)].filter(Boolean).join(' · ') + (p.available ? '' : t(' · unavailable', ' · 不可用')),
    !p.available,
  ])
const preferred = (s, id) =>
  s.profiles.some((p) => p.id === id && p.available) ? id : s.profiles.find((p) => p.available)?.id
const nextAgent = (s, id) => (s.profiles.some((p) => p.id === id && p.available) ? id : '')
const fallback = (s) => [['', t('Same agent', '原代理')], ...agents(s)]
const rounds = (p) => `<input type="number" name="rounds" min="1" max="6" value="${p || 2}" required>`
const check = (v, compact = false) =>
  label(
    t('Verification commands', '验收命令'),
    area('verify', v, 'node --test', compact ? 'class="compact"' : ''),
    t('One per line. Leave blank to review and export only.', '每行一条。留空时只能审阅和导出。'),
  )
const focus = (run) =>
  label(
    t('Limit edits to these files', '限定修改文件'),
    area('focus', run?.focus?.join('\n') || '', 'src/main.ts'),
    t(
      'Optional. Up to five relative paths, one per line. Gateways receive the full text of these files. CLI changes outside the list fail verification.',
      '可选，每行一个相对路径，最多五个。网关直接读取这些文件的全文。命令行代理超出范围的改动无法通过验收。',
    ),
  )
const trust = t(
  'Use trusted projects only. Selected agents and local commands can run code on this computer.',
  '仅使用可信项目。所选代理和本地命令能在这台电脑上执行代码。',
)

export function projectForm(p) {
  const root = p?.root || ''
  modal(
    p ? t('Project settings', '项目设置') : t('Add a Git project', '添加 Git 项目'),
    `
    <form data-form="project" class="form">
      ${label(t('Project folder', '项目目录'), `<div class="input-group">${input('root', root, t('Absolute path to a local Git repository', '粘贴 Git 项目的绝对路径'), p ? 'readonly' : 'required autofocus')}${p ? '' : small('browse-project', 'folder-open', t('Choose folder', '选择文件夹'))}${action('inspect', 'folder-git-2', t('Check', '检查'))}</div>`)}
      <div class="note" id="inspected">${t('Arcbolt creates a separate copy of the latest commit for every candidate. Uncommitted and ignored files stay behind.', '每个候选都从最新提交创建独立副本。未提交的本地改动和忽略文件不会带入。')}</div>
      <div id="suggestions" class="notice" hidden></div>
      ${check(p?.verify.join('\n'))}
      ${projectNotes(p, true)}
      <details class="config" ${p?.setup.length || p?.protect.length || p?.instructions ? 'open' : ''}><summary>${t('Setup, protected files & instructions', '准备命令、保护文件与项目说明')}${icon('chevron-down', 14)}</summary>
        ${label(t('Set up each new copy', '新副本准备命令'), area('setup', p?.setup.join('\n'), 'npm ci --ignore-scripts'), t('Optional. Runs once per candidate, before the agent.', '可选。每个副本在代理启动前运行一次。'))}
        ${label(t('Protect these paths', '保护以下路径'), area('protect', p?.protect.join('\n'), 'tests/**\n**/*.test.ts'), t('A matching change fails verification. One relative glob per line.', '匹配文件被修改则验收失败。每行一条相对路径匹配规则。'))}
        ${label(t('Project instructions', '项目说明'), area('instructions', p?.instructions, t('Conventions, commands, boundaries…', '编码规范、约束和背景…')))}
      </details>
      <p class="note">${trust}</p>
      ${p?.managedBase ? action('purge', 'trash-2', t('Clear this exercise and its runs', '清理这次练习及其全部副本'), attrs('id', p.id), 'danger') : ''}
      <div class="form-end">${p ? action('forget', 'trash-2', t('Forget', '移除项目'), attrs('id', p.id), 'danger left') : ''}${cancel()}${go(t('Save project', '保存项目'), 'check')}</div>
    </form>`,
  )
}

export function compose(s) {
  const p = s.projects.find((p) => p.id === s.project) || s.projects[0]
  const d = p.defaults || {}
  const usable = s.profiles.filter((p) => p.available)
  const selected = d.profiles?.filter((id) => usable.some((p) => p.id === id))
  const current = selected?.length ? selected : [usable[0]?.id]
  const seed = s.seed
  return `<div class="compose-wrap" data-scroll="compose-${p.id}">
    <div class="compose">
    <div class="kicker">${icon('git-branch', 14)}${esc(p.branch || 'HEAD')} · ${esc(p.head.slice(0, 8))}</div>
    <h1>${t('New task', '新建任务')}</h1>
    <form class="form" data-form="start">
      ${revision(s)}
      <div class="row">
        ${label(
          t('Project', '项目'),
          select(
            'project',
            s.projects.map((x) => [x.id, projectName(x)]),
            p.id,
            seed ? 'disabled' : '',
          ),
        )}
        ${label(
          t('Mode', '模式'),
          select(
            'mode',
            [
              ['build', t('Implement & verify', '执行并验收')],
              ...(seed ? [] : [['repair', t('Reproduce before fixing', '先复现再修复')]]),
              ['plan', t('Plan first', '先制定计划')],
            ],
            'build',
          ),
        )}
      </div>
      ${seed ? `<p class="notice">${t('Starting from checkpoint', '从历史补丁开始')} <code>${esc(seed.hash.slice(0, 12))}</code></p>` : ''}
      ${p.dirty ? `<p class="notice">${t('This starts at the last commit. To include local edits, choose Pick up local changes.', '新任务默认从已提交的版本开始。如需带入本地修改，请选「接手已有改动」。')}</p>` : ''}
      ${label(t('Goal', '任务目标'), area('goal', s.drafts[p.id] || '', t('Describe the change and what must keep working…', '描述你要完成的事，以及哪些行为必须保留…'), 'required maxlength="16000" class="goal-input" autofocus'))}
      <div class="context-buttons">
        ${seed || p.example ? '' : action('intake-open', 'git-compare', t('Pick up local changes', '接手已有改动'), attrs('id', p.id), 'intake-link')}
        ${action('issue', 'link', t('From GitHub issue', '从 GitHub Issue 导入'), '', 'subtle')}
        ${action('skills', 'library', t('Project skills', '项目技能'), '', 'subtle')}
        <div id="selected-skills"></div>
      </div>
      <div class="field-title"><b>${t('Agents', '执行代理')}</b>${action('profiles', 'plus', t('Add a profile', '添加配置'), '', 'subtle')}</div>
      <div class="choices">${s.profiles
        .map(
          (
            a,
          ) => `<label class="pick ${a.available ? '' : 'disabled'}"><input name="profiles" type="checkbox" value="${a.id}" ${current.includes(a.id) ? 'checked' : ''} ${a.available ? '' : 'disabled'}>
        ${icon(a.kind === 'gateway' ? 'network' : a.kind === 'acp' ? 'cable' : 'terminal', 17)}
        <span title="${esc(address(a))}">${esc(a.name)}<small>${a.available ? esc(address(a) || t('Default model', '默认模型')) : t('Unavailable', '不可用')}</small></span>${icon('check', 14)}</label>`,
        )
        .join('')}</div>
      <p class="note">${usable.length ? t('Choose up to four profiles. Each runs in a separate copy.', '最多同时选择四个配置，每个方案独立执行。') : t('Configure a gateway or install an agent CLI, then relaunch.', '请配置网关，或安装代理命令行后重新启动。')}</p>
      ${projectNotes(p)}
      <div id="build-options">
      <p id="repair-notice" class="notice" hidden>${t('Run checks on the original commit in each copy. If all pass, no agent runs. Otherwise send a short failure excerpt to the agent and check again after the fix. Use trusted commands with no secrets in their output.', '先在各副本验收原版。全部通过就不调用代理。失败时将部分出错信息交给代理，修复后再验收。仅运行可信命令，确保输出不含敏感信息。')}</p>
      ${check(p.verify.join('\n'), true)}
      <div id="early-check" hidden>
        <label class="pick"><input type="checkbox" name="checkEarly" disabled aria-describedby="early-note">
        ${icon('circle-check', 17)}<span>${t('Stop early if the patch passes', '提前验收，通过就停')}</span>${icon('check', 14)}</label>
        <p class="note" id="early-note">${t('Only if the checks cover your full goal. In round one, four inspection turns after a write can trigger one extra check. A failure sends a short excerpt back to the same agent.', '仅在验收覆盖全部目标时使用。首轮写入后，如果连续四个回合只读，最多额外验收一次。失败会把摘要交回同一代理。')}</p>
      </div>
      <div id="retry-high" hidden>
        <label class="pick"><input type="checkbox" name="retryHigh" disabled aria-describedby="retry-cost">
        ${icon('refresh-cw', 17)}<span>${t('Use high reasoning after failure', '失败后开启高推理')}</span>${icon('check', 14)}</label>
        <p class="note" id="retry-cost"></p>
      </div>
      <details class="config"><summary>${t('Retry policy & limits', '重试与限制')}${icon('chevron-down', 14)}</summary>
        <div class="row">
          ${label(t('Max rounds', '最多轮次'), rounds(d.rounds))}
          ${label(t('Minutes per step', '单步分钟上限'), `<input type="number" name="minutes" min="1" max="120" value="${d.minutes || 15}">`)}
        </div>
        ${label(
          t('Allowed edits for this task', '本次允许修改的范围'),
          area('editOnly', seed?.editOnly?.join('\n') || '', 'src/**\nlib/**/*.py', 'maxlength="1500"'),
          t(
            'Optional. One pattern per line. Agents can search the project. Built-in tools block other writes. External changes outside these paths fail review.',
            '可选，每行一条规则。仍可查阅项目。内置文件工具拦截范围外的写入，外部代理越界则不通过验收。',
          ),
        )}
        <label class="pick"><input type="checkbox" name="existingOnly" ${seed?.existingOnly ? 'checked' : ''}>
        ${icon('file-diff', 17)}<span>${t('Only edit existing files', '只改已有文件')}<small>${t('No added, removed or renamed files in this patch.', '本次补丁不能新增、删除或改名。')}</small></span>${icon('check', 14)}</label>
        ${focus()}
        ${label(t('After failure, continue with', '失败后接力代理'), select('fallback', fallback(s), nextAgent(s, d.fallback)), t('The next agent receives the existing changes and a bounded excerpt of the failed check.', '下一位代理会接收当前改动和失败摘要。'))}
      </details></div>
      ${p.setup.length ? `<p class="notice">${t('Setup', '准备命令')} · ${esc(p.setup.join(' → '))}</p>` : ''}
      <div class="form-end">${action('project', 'settings-2', t('Project settings', '项目设置'), attrs('id', p.id), 'subtle left')}
        ${go(t('Start task', '开始执行'), 'play')}</div>
      <p class="note">${trust}</p>
    </form></div></div>`
}

export function followForm(s, r, checkOnly = false, opts) {
  const project = s.projects.find((p) => p.id === r.projectId)
  const checkpoint =
    attrs('id', r.id) + ' ' + attrs('hash', r.change?.hash || '') + ' ' + attrs('round', r.round)
  if (checkOnly)
    return modal(
      t('Verify the current patch', '验收当前补丁'),
      `<form data-form="check" class="form" ${checkpoint}>
    ${check(r.verify.join('\n'))}
    <div class="form-end">${cancel()}${go(t('Verify', '开始验收'), 'play')}</div>
    </form>`,
    )
  if (opts.round !== r.round || opts.hash !== (r.change?.hash || ''))
    throw Error(t('The copy changed. Open it again.', '副本已变化，请重新打开。'))
  modal(
    t('Continue in this copy', '在当前副本继续'),
    `<form data-form="continue" class="form brief-form" ${checkpoint}>
    ${revision(s)}
    <div data-draft>
    ${label(t('Next instruction', '补充要求'), area('note', r.undelivered || '', r.mode === 'plan' ? t('Implement the plan.', '按计划实施。') : t('What should change?', '接下来需要解决什么？'), 'autofocus maxlength="8000"'))}
    ${label(t('Who takes over', '交给谁'), select('profile', agents(s), preferred(s, r.profile)))}
    ${r.editOnly?.length ? `<p class="note">${t('Edits remain limited to', '本副本仅可修改')} <code>${esc(r.editOnly.join(', '))}</code></p>` : ''}
    ${r.existingOnly ? `<p class="note">${t('This patch can only modify existing files.', '当前补丁只能修改已有文件。')}</p>` : ''}
    ${inclusions(project, r, opts)}
    <details class="config"><summary>${t('Scope, checks and retry policy', '修改范围、验收与重试')}${icon('chevron-down', 14)}</summary>
      ${focus(r)}${check(r.verify.join('\n'))}
      <div class="row">${label(t('Max rounds', '最多轮次'), rounds(r.rounds))}
      ${label(t('After failure', '失败后接力'), select('fallback', fallback(s), nextAgent(s, r.fallback)))}</div>
    </details>
    </div>
    <div data-preview hidden></div>
    <div class="form-end">${cancel()}${action('edit-brief', '', t('Edit', '返回修改'), 'hidden')}${go(t('Preview handoff', '预览交接'), 'arrow-right')}</div>
    </form>`,
  )
}

export function profileList(s) {
  modal(
    t('Agents & models', '代理与模型'),
    `
    <p class="note">${t('Launch installed CLIs or give Pi a model endpoint. Nothing changes your global configuration.', '调用已安装的命令行，或让 Pi 连接模型网关。这里的设置只在 Arcbolt 生效。')}</p>
    <div class="provider-list">${s.profiles
      .map(
        (p) => `
      <div class="provider"><span class="${p.available ? 'good' : 'muted'}">${icon(p.kind === 'gateway' ? 'network' : p.kind === 'acp' ? 'plug' : 'terminal', 19)}</span>
        <div><strong>${esc(p.name)}</strong><small>${esc(p.model || p.command || p.kind)} · ${blocked(p, t) || (p.available ? (p.kind === 'gateway' ? t('Configured', '已配置') : t('Detected', '已检测')) : p.key ? t('Set ', '请设置 ') + esc(p.key) : t('Unavailable', '未检测到'))}</small></div>
        ${p.id.length > 20 ? small('profile', 'pencil', t('Edit', '编辑'), attrs('id', p.id)) : small('clone-profile', 'copy', t('Create a variant', '创建变体'), attrs('id', p.id))}
      </div>`,
      )
      .join('')}
    </div>
    <div class="profile-cta">${action('profile', 'plus', t('New profile', '新建配置'), '', 'accent')}
    ${action('hf', 'compass', t('Browse Hugging Face', '浏览 Hugging Face'))}</div>
    <form data-form="parallel" class="parallel"><strong>${t('Request limits', '请求上限')}</strong>
    <p class="note">${apiState(s, t)}</p>${limitsFields(s, t)}${go(t('Save limits', '保存上限'), 'check')}</form>`,
  )
}

export function profileForm(p = {}, copy = false, routeRevision = '') {
  if (copy) p = { ...p, key: '', temporary: false, sessionOnly: false }
  const gateway = p.kind === 'gateway'
  const preset =
    p.url === 'https://api.deepseek.com'
      ? 'deepseek'
      : p.url === 'http://127.0.0.1:15721/v1'
        ? 'cc'
        : p.magpie
          ? 'magpie'
          : p.url === 'https://router.huggingface.co/v1'
            ? 'hf'
            : p.kind || 'codex'
  const selection = [
    ['codex', 'Codex CLI'],
    ['claude', 'Claude Code'],
    ['pi', 'Pi CLI'],
    ['acp', 'Agent Client Protocol'],
    ['magpie', 'Magpie'],
    ['cc', 'CC Switch'],
    ['deepseek', 'DeepSeek'],
    ['hf', 'Hugging Face'],
    ['gateway', t('Custom model gateway', '自定义模型网关')],
  ]
  modal(
    p.id && !copy ? t('Edit profile', '编辑配置') : t('New profile', '新建配置'),
    `
  <form data-form="profile" class="form">
    ${revision({ routeRevision })}
    ${p.id && !copy ? `<input type="hidden" name="id" value="${esc(p.id)}">` : ''}
    <div class="row">${label(t('Name', '名称'), input('name', copy ? p.name + ' 2' : p.name || '', '', 'required autofocus maxlength="56"'))}
      ${label(t('Engine', '执行方式'), select('kind', selection, preset))}</div>
    <div id="gateway-group" ${gateway ? '' : 'hidden'}>
      ${label('Base URL', input('url', p.url, 'http://127.0.0.1:3425/v1'))}
      ${label(
        t('Protocol', '协议'),
        select(
          'protocol',
          [
            ['chat', 'Chat Completions'],
            ['responses', 'Responses'],
            ['messages', 'Anthropic Messages'],
          ],
          p.protocol || 'chat',
        ),
      )}
      <input type="hidden" name="sessionOnly" value="${p.sessionOnly || p.temporary ? '1' : ''}">
      <div class="note" id="credential-note">${p.temporary ? t('Session key active. Changes to the endpoint, protocol or key source will discard it.', '临时密钥已生效。变更地址、协议或密钥来源会清除它。') : p.sessionOnly ? t('Add a session key in Models & tools in the main workspace.', '请回工作台的「模型与工具」填入临时密钥。') : ''}</div>
      ${label(t('Key environment variable', '密钥环境变量名'), input('key', p.key, 'ARCBOLT_KEY_NAME'), t('Leave blank for a keyless local service. Never paste an API key here.', '本机免密服务可以留空。只填环境变量名称，请勿粘贴密钥。'))}
      <div class="tip" id="preset-hint"></div>
      <details class="config"><summary>${t('Tool loop limits', '工具调用限制')}${icon('chevron-down', 14)}</summary>
      <div class="row">
        ${label(t('Max requests per round', '每轮请求上限'), `<input name="turns" type="number" min="1" max="100" value="${p.turns || 32}" required>`)}
        ${label(t('Output per request', '每次输出 token 上限'), `<input name="output" type="number" min="256" max="32768" value="${p.output || 8192}" required>`)}
      </div>
      <div class="row">
        ${label(t('Input USD / 1M', '输入美元 / 百万 token'), `<input name="priceIn" type="number" min="0" max="100000" step="any" value="${esc(p.priceIn ?? '')}">`)}
        ${label(t('Output USD / 1M', '输出美元 / 百万 token'), `<input name="priceOut" type="number" min="0" max="100000" step="any" value="${esc(p.priceOut ?? '')}">`)}
      </div>
      <div id="thinking-group">${label(
        t('Reasoning', '推理强度'),
        select(
          'thinking',
          [
            ['high', 'High'],
            ['low', 'Low'],
            ['max', 'Max'],
            ['off', t('Off', '关闭')],
          ],
          p.thinking || 'high',
        ),
      )}</div></details>
    </div>
    <div id="acp-group" ${preset === 'acp' ? '' : 'hidden'}>
      ${label(t('Trusted launch command', '可信启动命令'), input('command', p.command, 'opencode acp'), t('Only use agents you trust. Tool permission prompts appear in the task.', '仅运行可信的程序。代理发起的授权请求会显示在任务中。'))}
    </div>
    <div class="field">
      ${label(t('Model ID', '模型 ID'), `<div class="input-group">${input('model', p.model, t('Use CLI default', '使用命令行默认模型'), 'list="model-list"')}${action('models', 'refresh-cw', t('Fetch', '拉取'), gateway ? '' : 'hidden')}</div>`)}
      <datalist id="model-list"></datalist><div id="model-state" class="note"></div>
    </div>
    <div id="codex-group" ${preset === 'codex' ? '' : 'hidden'}>
      ${label(
        t('Reasoning effort', '推理强度'),
        select(
          'effort',
          [
            ['', t('CLI default', '遵循 CLI 设置')],
            ['low', 'Low'],
            ['medium', 'Medium'],
            ['high', 'High'],
            ['xhigh', 'Extra high'],
          ],
          p.effort,
        ),
      )}
    </div>
    <div class="form-end">
      ${p.id && !copy ? action('unprofile', 'trash-2', t('Remove', '移除'), attrs('id', p.id), 'danger left') : ''}
      ${action('profiles', 'arrow-left', t('Back', '返回'))}${go(t('Save', '保存'), 'check')}</div>
  </form>`,
  )
  presetChanged(false)
}

export function presetChanged(reset = true) {
  const f = document.querySelector('[data-form="profile"]')
  const { kind, key, url, model, command } = f.elements
  const k = kind.value
  const gateway = ['gateway', 'hf', 'magpie', 'cc', 'deepseek'].includes(k)
  el('gateway-group').hidden = !gateway
  el('codex-group').hidden = k !== 'codex'
  el('acp-group').hidden = k !== 'acp'
  f.querySelector('[data-act="models"]').hidden = !gateway
  url.required = model.required = gateway
  command.required = k === 'acp'
  url.readOnly = key.readOnly = k === 'hf' || k === 'deepseek'
  el('thinking-group').hidden = k !== 'deepseek'
  model.placeholder = gateway ? t('Model ID', '模型 ID') : t('Use CLI default', '使用命令行默认模型')
  if (reset) {
    f.elements.protocol.value = 'chat'
    f.elements.priceIn.value = ''
    f.elements.priceOut.value = ''
    f.elements.sessionOnly.value = ''
    el('credential-note').textContent = ''
    key.value = k === 'deepseek' ? 'DEEPSEEK_API_KEY' : k === 'hf' ? 'HF_TOKEN' : ''
    url.value =
      k === 'deepseek'
        ? 'https://api.deepseek.com'
        : k === 'hf'
          ? 'https://router.huggingface.co/v1'
          : k === 'magpie'
            ? 'http://127.0.0.1:3425/v1'
            : k === 'cc'
              ? 'http://127.0.0.1:15721/v1'
              : ''
    model.value = k === 'deepseek' ? 'deepseek-flash' : ''
    el('model-list').innerHTML = ''
    el('model-state').textContent = ''
  }
  el('preset-hint').innerHTML =
    k === 'deepseek'
      ? t(
          'Set DEEPSEEK_API_KEY before launch. Pick a model and limit each pass below.',
          '启动前设置 DEEPSEEK_API_KEY。可以选择模型并限制每轮请求量。',
        )
      : k === 'hf'
        ? `${t('Set HF_TOKEN before starting Arcbolt. Remote inference may be billed.', '启动前设置 HF_TOKEN，云端推理可能产生费用。')} ${action('hf', 'compass', t('Find a model', '查找模型'), '', 'subtle')}`
        : k === 'magpie'
          ? t('Start Magpie, then fetch the models or routing groups.', '先启动 Magpie，再拉取模型或路由组。')
          : k === 'cc'
            ? t(
                'Enable the local proxy in CC Switch. Verify the actual port and the selected route before using it.',
                '请在 CC Switch 中启用本地代理，确认端口和供应商路由。',
              )
            : t(
                'Use the protocol supported by the gateway. Code tasks need streaming and tool calls.',
                '请选择网关支持的协议。代码任务需要流式响应和工具调用。',
              )
}

export function hubList(items, search = '', sort = 'context') {
  const q = search.trim().toLowerCase()
  const list = items
    .flatMap((m) => m.routes.map((r) => ({ ...r, model: m.id })))
    .filter((m) => (m.model + ' ' + m.name).toLowerCase().includes(q))
  list.sort((a, b) =>
    sort === 'price'
      ? (a.input ?? Infinity) - (b.input ?? Infinity)
      : sort === 'speed'
        ? (b.speed || 0) - (a.speed || 0)
        : b.context - a.context,
  )
  const money = (v) => (v == null ? '—' : '$' + v)
  const seen = new Set()
  const lines = []
  for (const m of list) {
    if (seen.has(m.model)) continue
    seen.add(m.model)
    lines.push(`<div class="hubitem">
      <div><strong>${esc(m.model)}</strong><small>${esc(m.name)} · ${m.context ? Math.round(m.context / 1000) + 'k' : '—'} · ${money(m.input)} / ${money(m.output)}${m.speed ? ' · ' + m.speed + ' tok/s' : ''}</small></div>
      <a href="https://huggingface.co/${m.model.split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noreferrer" aria-label="${t('View model', '查看模型')}">${icon('external-link', 15)}</a>
      ${action('use-hf', 'plus', t('Use', '选用'), attrs('model', m.model + ':' + m.id), 'mini')}</div>`)
  }
  el('hf-list').innerHTML =
    lines.join('') || `<p class="note">${t('No matching route.', '未找到匹配的模型。')}</p>`
}

export function hubOpen() {
  modal(
    'Hugging Face',
    `<p class="note">${t('Live tool-enabled routes. The best match per model is shown for your sort. Context · input / output USD per million tokens · reported speed. Provider prices and availability change.', '只展示在线且支持工具调用的路由。按排序条件，每个模型展示最匹配的一条。依次为上下文、每百万输入和输出 token 的美元报价、供应商报告的速度。报价和可用性会变化。')}</p>
    <div class="input-group hub-search">${input('hf-query', '', t('Search model or provider', '搜索模型或供应商'), 'id="hf-query" autofocus')}
    ${select(
      'hf-sort',
      [
        ['context', t('Longest context', '上下文最长')],
        ['price', t('Lowest input price', '输入价格最低')],
        ['speed', t('Highest throughput', '吞吐量最高')],
      ],
      'context',
      'id="hf-sort" aria-label="Hugging Face model order"',
    )}</div>
    <div id="hf-list" class="provider-list">${t('Loading the public catalog…', '正在拉取公开目录…')}</div>`,
    action('profiles', 'arrow-left', t('Back', '返回')),
    true,
  )
}

export function help(s) {
  modal(
    t('Workspace guide', '工作区指南'),
    `
    <div class="guide">
      <h3>${t('Start with a trusted Git project', '从可信的 Git 项目开始')}</h3>
      <p>${t('Add its absolute path. Agents start from the last commit. Add dependency setup if required, then choose the checks that define success.', '粘贴项目绝对路径。代理从最近提交开始。如需要，先填入依赖准备命令，再设置验收命令。')}</p>
      <h3>${t('Change agents without losing work', '保留改动，切换代理')}</h3>
      <p>${t('Select several profiles to run them separately. Continue on the same files with another agent or branch from a checkpoint.', '同时选择多个配置，各自在副本里试做。可在原副本接力，也可从某一轮补丁另开任务。')}</p>
      <h3>${t('After a check passes', '验收通过后')}</h3>
      <p>${t('Inspect the diff. Apply only to a clean, unchanged project. Undo is available until you edit, stage or commit those files.', '查看差异。项目必须干净且版本未变才可采用。在编辑、暂存或提交相关文件前可撤回。')}</p>
      <div class="shortcut"><kbd>Ctrl / ⌘ K</kbd> ${t('Find tasks', '查找任务')}<kbd>Ctrl / ⌘ Enter</kbd> ${t('Submit goal', '提交任务')}</div>
      <p class="note">${t('Run data', '运行数据')} · ${esc(s.home)}</p>
      <a href="${repo}/tree/main/docs" rel="noreferrer" target="_blank">${t('Read the handbook', '使用文档')} ${icon('external-link', 14)}</a>
    </div>`,
  )
}
export function queueForm(s, r) {
  modal(
    t('After this round', '本轮验收后继续'),
    `
    <form data-form="enqueue" class="form" data-id="${r.id}">
      ${revision(s)}
      ${label(t('Next instruction', '下一条指令'), area('note', r.next?.note || '', t('What should happen next?', '下一步需要做什么？'), 'required autofocus maxlength="8000"'))}
      ${label(t('Agent', '接力代理'), select('profile', agents(s), preferred(s, r.next?.profile || r.profile)))}
      <p class="note">${t('Adds a turn on this copy even if checks pass. Switching agents starts with the goal, the copy and your instruction. To choose excerpts, wait for completion.', '即使本轮通过，也会在副本中继续。换人时保留目标、副本和这条指令。若要挑选摘录，可等本轮结束再接力。')}</p>
      <div class="form-end">${cancel()}${go(t('Queue', '加入队列'), 'plus')}</div>
    </form>`,
  )
}
