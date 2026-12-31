import manifest from '../package.json' with { type: 'json' }
import { icon as i } from '../web/icons.mjs'
import { language, t } from '../studio/common.mjs'
import { quotePanel, replayPanel } from './experience.mjs'
import { comparisonPanel } from './compare.mjs'
import { repairsPanel } from './repairs.mjs'
import { ticket } from './ticket.mjs'

const url = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
const version = 'v' + manifest.version
const release = repo + '/releases/tag/' + version
const asset = (name) => repo + '/releases/download/' + version + '/Arcbolt-' + name
const cta = (href, label, icon = 'arrow-up-right', kind = 'primary') =>
  `<a class="${kind}" href="${href}">${label}${i(icon, 17)}</a>`
const lookup = (name) => repo + '/blob/main/docs/product/4/' + name + '.md'

export function render(cn, offline, hasLab = false) {
  language(cn)
  const base = cn && !offline ? '../' : './'
  const other = offline ? t('Arcbolt.html', 'Arcbolt-en.html') : t('zh/', '../')
  const lang = t('en', 'zh-CN'),
    suffix = t('', '-zh')
  const app = base + 'app/' + (offline ? 'index.html' : '') + '?lang=' + t('en', 'zh')
  const example = (k) => app + '&amp;example=' + k
  const page = url + t('', 'zh/')
  const external = offline ? page : ''
  const readme = repo + t('', '/blob/main/README.zh-CN.md')
  const proof = repo + '/blob/main/docs/evidence.md'
  const guide = repo + '/blob/main/docs/guide' + t('', '.zh-CN') + '.md'
  const projects = (hasLab ? base : url) + 'lab/'
  const openLab = (k) => projects + (k ? k + '/' : '') + '?lang=' + t('en', 'zh')
  const title = t('Arcbolt · Check the work your AI delivers', 'Arcbolt 电弧 · 在本机验收 AI 做的事')
  const description = t(
    'A local workspace for coding agents, source-backed reports and budgets. Run the same checks on DeepSeek, Codex or your own model. Try an order in the browser.',
    '在一个工作台里接入 DeepSeek、Codex 等模型，核对原文、重算预算、验证代码。免注册，在线试一笔采购。',
  )
  const pages = [
    [
      'budget',
      t('Budget', '预算复算'),
      t('Compare the two lists', '两份名单，哪些地方变了？'),
      t(
        'Follow a store back to its row. Draft an update or export the revised workbook.',
        '点开一条变更就能回到原始行。确认后可以起草通知或导出新预算。',
      ),
      example('budget'),
      t('Open the example', '打开示例'),
    ],
    [
      'calculation',
      t('Sources', '原文取数'),
      t('Trace a percentage to three rows', '181.15% 是怎么算的？'),
      t(
        'Flash chose three sales figures. Arcbolt computed the increase on this device. Check the highlighted cells before exporting.',
        'Flash 选出三家门店的销售额，Arcbolt 在本机算出增幅。导出前，可以逐个核对高亮的数字。',
      ),
      lookup('21-numbers'),
      t('See the calculation', '查看取数过程'),
    ],
    [
      'desk',
      t('Code', '代码验收'),
      t('Keep a working change', '改动通过了，再决定是否采用'),
      t(
        'Start from a Git working tree. Test in a separate copy, hand a failure to another agent, or undo an accepted change.',
        '从 Git 工作树接手改动。先在独立副本验收，失败时连同原因一起交接，采用后也可以撤回。',
      ),
      lookup('11-peer-results'),
      t('See the runs', '查看接手记录'),
    ],
  ]
  const files = [
    [
      'Windows x64',
      t('Unzip and open Start.cmd. Includes Node.js.', '解压后双击 Start.cmd，已含 Node.js。'),
      asset('windows-x64.zip'),
    ],
    [
      t('Portable workspace', '跨平台便携版'),
      t('Use your own Node.js 22.19 or newer.', '使用已有的 Node.js 22.19 或更高版本。'),
      asset('portable.zip'),
    ],
    [
      t('Offline demo', '离线体验包'),
      t('Open a local HTML file. No agents or Git.', '解压后打开 Arcbolt.html，不调用模型和 Git。'),
      asset('demo.zip'),
    ],
  ]
  const studies = [
    [
      t('5 Git repairs', '5 个仓库'),
      t('Flash and Codex each passed all five selected tasks.', 'Flash 与 Codex 各通过 5 项指定修复。'),
      t('428 checks passed, 20 skipped per route.', '各自通过 428 项检查，另有 20 项跳过。'),
      '20-repairs',
    ],
    [
      t('40 repair runs', '40 次修复'),
      t('The same Flash model recovered seven failed starts.', '同一款 Flash，挽回了 7 次失败。'),
      t(
        'On five familiar projects, retrying with high reasoning passed 10 of 10 runs. Staying off passed 7. Median time rose from 16 to 40 seconds.',
        '五个做过的项目各跑两次。失败后开高推理通过 10 次，始终关闭通过 7 次。中位耗时从 16 秒增加到 40 秒。',
      ),
      '25-reproduce',
    ],
    [
      t('61 tables', '61 张财报表'),
      t('Two formulas caught mistakes. Both could still be wrong.', '两份算式能找错，也会一起错。'),
      t(
        'Flash on high reasoning improved from 46 to 52 correct. Six matching answers still missed the reference.',
        '高推理 Flash 直接回答对 46 题，独立列式复算后对 52 题。两边算得一致的答案里，仍有 6 题错了。',
      ),
      '23-two-formulas',
    ],
    [
      t('120 tables', '另 120 张表'),
      t('Showing the math helped one setting and hurt others.', '关推理的 Flash 列式后多答对 7 题。'),
      t(
        'Flash, reasoning off, rose from 94 to 101 of 120. Codex fell from 113 to 108.',
        '120 题里从 94 到 101。Codex 从 113 降到 108。',
      ),
      '21-numbers',
    ],
    [
      'SQuAD 2.0',
      t('Independent reading narrowed the gap.', '分开读两遍，仍有差距。'),
      t(
        'Flash on high reasoning scored 129 of 160. The Astra gateway scored 140.',
        '160 题里，高推理 Flash 答对 129 题，网关 Astra 答对 140 题。',
      ),
      '19-cross-read',
    ],
  ]
  const brand = `<a href="#top" class="brand"><img src="${base}assets/mark.svg" alt="" width="32" height="30">Arcbolt</a>`
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#040609"><meta name="referrer" content="no-referrer">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${page}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="zh-CN" href="${url}zh/"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Arcbolt">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:url" content="${page}"><meta property="og:image" content="${url}assets/share${suffix}.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${url}assets/share${suffix}.jpg">
<link rel="icon" href="${base}assets/mark.svg"><link rel="stylesheet" href="${base}site.css">
${offline ? '' : `<link rel="preload" href="${base}assets/Inter.woff2" as="font" type="font/woff2" crossorigin>`}
<script src="${base}landing.js" defer></script>
</head>
<body id="top">
<a href="#try" class="skip">${t('Skip to demo', '直接试用')}</a>
<header><nav class="shell" aria-label="${t('Main', '主导航')}">
${brand}
<div class="links">
<a href="#try">${t('Demo', '在线体验')}</a><a href="#product">${t('Workspace', '工作台')}</a><a href="#showcase">${t('Showcase', '作品')}</a><a href="#evidence">${t('Evidence', '实测')}</a><a href="${guide}">${t('Guide', '文档')}</a>
</div>
<div class="right"><a hreflang="${t('zh-CN', 'en')}" href="${other}" id="locale">${i('languages', 16)}${t('简体中文', 'English')}</a>
${cta(readme, 'GitHub', 'arrow-up-right', 'git')}</div></nav></header>
<main>
  <section class="hero">
    <picture><source media="(max-width: 770px)" srcset="${base}assets/mobile.webp"><img fetchpriority="high" src="${base}assets/arcbolt.webp" width="2400" height="1320" alt=""></picture>
    <div class="shell"><div class="intro">
      <a class="version" href="${release}"><span>${version}</span>${t('Open source · Runs locally', '开源 · 本机运行')} ${i('chevron-right', 14)}</a>
      <h1>${t('AI did the work.<br><em>Did it get it right?</em>', 'AI 做完了。<br><em>怎么知道做对了？</em>')}</h1>
      <p>${t('Use DeepSeek, Codex or your own model. Arcbolt checks the math, points to the source and tests code in a separate Git copy.', '用 DeepSeek、Codex 或自己的模型处理资料、修改代码。Arcbolt 在本机复算数字、标出原文，在独立副本里运行测试。')}</p>
      <div class="actions">${cta('#try', t('Try a task', '动手试一笔'), 'arrow-down')}${cta('#download', t('Get Arcbolt', '下载本机版'), 'download', 'secondary')}</div>
      <a class="watch" href="${external}watch/">${i('circle-play', 18)} ${t('Watch a 30-second order check', '看 30 秒订单对照')}</a>
    </div></div>
  </section>
  <div class="paper"><section class="shell space" id="try">
    <div class="caption">${i('sliders-horizontal', 17)} ${t('Interactive example', '互动示例')}</div>
    <div class="heading">
    <h2>${t('The order changed.<br>What will it cost?', '名单变了。<br>预算要多留多少？')}</h2>
    <p>${t('Drag the price. Open the result to inspect each store or export an Excel file. This fictional example runs in your browser without an account or a model.', '拖动报价，看看总价怎么变。带着新报价进入工作台，核对门店，再导出 Excel。虚构示例在浏览器内计算，无需注册或密钥。')}</p>
    </div>
    ${quotePanel(example('budget'))}
    <div class="further"><span>${t('Go further', '接着试试')}</span>
      ${cta(external + 'watch/budget/', t('Watch the steps', '看操作短片'), 'circle-play', 'text-link')}
      ${cta(example('nature'), t('Explore 344 penguins', '分析 344 条企鹅观测'), 'arrow-up-right', 'text-link')}
      ${cta(example('launch'), t('Turn notes into tasks', '从会议纪要提取待办'), 'arrow-up-right', 'text-link')}
      ${cta(app, t('Use my own file', '用自己的文件'), 'arrow-up-right', 'text-link')}
    </div>
  </section></div>
  <section class="shell space" id="product">
   <div class="caption">${i('panels-top-left', 17)} ${t('Inside Arcbolt', '走进工作台')}</div>
   <div class="heading">
    <h2>${t('One workspace.<br>Three ways to check.', '交付之前，<br>看清每一处依据。')}</h2>
    <p>${t('Review a workbook here in the browser. Install the local version to connect models, run commands and work with Git.', '网页版可以直接整理和导出文件。本机版还能管理模型连接、接手其他工具的改动、运行命令和验收代码。')}</p>
   </div>
   <div class="switches" role="group" aria-label="${t('Workspace views', '工作台截图')}">${pages.map(([id, name], j) => `<button type="button" aria-pressed="${j === 0}" aria-controls="view-${id}">${name}</button>`).join('')}</div>
   ${pages
     .map(
       (
         [id, , title, desc, href, label],
         j,
       ) => `<figure class="workspace-view" id="view-${id}" ${j ? 'hidden' : ''}>
     <a class="screenshot" href="${base}assets/${id}${suffix}.webp" target="_blank" rel="noopener noreferrer" aria-label="${t('View full screenshot', '查看大图')} · ${title}"><img loading="lazy" width="1440" height="${id === 'desk' ? 950 : 1024}" src="${base}assets/${id}${suffix}.webp" alt="${title}">${i('maximize-2', 17)}</a>
     <figcaption><div><h3>${title}</h3><p>${desc}</p></div>${cta(href, label, 'arrow-up-right', 'text-link')}</figcaption>
   </figure>`,
     )
     .join('')}
   <details id="tickets"><summary>${i('ticket-check', 20)} ${t('Try the code example · Who gets a returned ticket?', '试试代码验收 · 退回的这张票给谁？')} ${i('chevron-down', 18)}</summary>
    <p>${t('Mia joined the waitlist twice. After a return she should get the seat once and Noah should move to the front.', '小米点了两次候补，阿诺在她后面。退票后，小米应该拿到票，阿诺应该排到第一。')}</p>${ticket(t)}
   </details>
  </section>
  <section id="showcase"><div class="shell space">
    <div class="caption">${i('layers', 17)} ${t('Made with Arcbolt', '用 Arcbolt 做出来的作品')}</div>
    <div class="heading">
      <h2>${t('Play the result.', '作品可以直接玩。')}</h2>
      <p>${t('Agents wrote the core rules. We built the interfaces, scenes and controls, then checked them together.', '把关键规则交给模型编写，维护者负责界面、场景、操作和整合验收。可以亲手试，也能查看每份源码。')}</p>
    </div>
    <div class="show-grid">
    <a class="unreal" href="${external}watch/code/">
     <img src="${base}assets/sunrail.webp" alt="" loading="lazy" width="1280" height="720">
     <div><small>Unreal Engine 5.9</small><strong>Driftglass</strong>
       <span>${i('circle-play', 20)} ${t('Watch the in-engine demo', '看两种玩法的实机回放')}</span></div>
    </a>
    <div class="works">
     ${[
       ['ember', 'Ember Sea', '烬海', 'Action roguelite', '动作肉鸽'],
       ['radio', 'VELA 01', 'VELA 01', 'Interactive 3D', '三维产品'],
       ['isles', 'Island Post', '岛屿来信', 'Social feed', '图文社区'],
       ['supply', 'Shoreline', '岸线装备', 'Storefront', '电商'],
       ['stamp', 'Imprint', '印记', 'Ethereum test VM', '以太坊测试链'],
     ]
       .map(
         ([k, en, cn, a, b], idx) =>
           `<a href="${openLab(k)}"><small>0${idx + 1}</small><strong>${t(en, cn)}</strong><span>${t(a, b)}</span>${i('arrow-up-right', 18)}</a>`,
       )
       .join('')}
    </div>
    </div>
    <div class="show-links">${cta(openLab(''), t('Open the showcase', '打开作品集'), 'arrow-up-right', 'text-link')} ${cta(repo + '/tree/main/examples', t('Source files', '查看源码'), 'arrow-up-right', 'text-link')}</div>
  </div></section>
  <div class="paper"><section class="shell space" id="evidence">
   <div class="caption">${i('clipboard-check', 17)} ${t('Recorded trials', '真实模型实测')}</div>
   <div class="heading">
    <h2>${t('Does a second pass<br>actually help?', '多做一步，<br>真的更准确吗？')}</h2>
    <p>${t('Sometimes. With reasoning off, Flash delivered all 24 orders when given the local totals and rules. With reasoning high, it already passed every order. The local template also solved them all.', '要看任务。关推理的 Flash 拿到复算摘要和格式要求后，24 笔订单全部通过。开高推理时，直接交给它也能全对。本机模板同样能独立完成。')}</p>
   </div>
   <details class="recorded" id="compare"><summary>${i('chart-no-axes-column', 20)} ${t('Can DeepSeek catch up?', 'DeepSeek 能追上吗？')}<span>${t('Compare accuracy, calls and time on the same tasks', '看同题得失、调用与耗时')}</span>${i('chevron-down', 18)}</summary>${comparisonPanel()}</details>
   <details class="recorded" id="runs"><summary>${i('receipt-text', 20)} ${t('Compare the 24 orders, field by field', '逐笔核对 24 笔订单')}<span>${t('Recorded answers · Recalculated here', '历史回答 · 现场验算')}</span>${i('chevron-down', 18)}</summary>${replayPanel(repo + '/tree/main/records/4')}</details>
   <div class="limits try-model"><p>${t('How would your model do? In the local app, choose Models & tools → Try my model. Compare the two deliveries, time and usage on one order.', '换成你的模型会怎样？在本机版打开「模型与工具 → 用我的模型试跑」，选一笔订单，对照两份交付、耗时与用量。')}</p>${cta(guide + t('#try-my-model', '#用我的模型试跑'), t('See how', '查看操作'), 'arrow-up-right', 'text-link')}</div>
   <details class="recorded" id="repairs"><summary>${i('git-compare', 20)} ${t('Who fixed the bug?', '同一个问题，谁修好了？')}<span>${t('7 Sphinx issues · 5 workflows', '7 道开源题 · 5 种做法')}</span>${i('chevron-down', 18)}</summary>${repairsPanel(lookup('26-sphinx'))}</details>
   <div class="studies">${studies.map(([subject, headline, line, result]) => `<a href="${lookup(result)}"><span>${subject}</span><div><h3>${headline}</h3><p>${line}</p></div>${i('arrow-up-right', 20)}</a>`).join('')}</div>
   <div class="limits"><p>${t('Selected tasks, no overall ranking. We cannot independently verify third-party model identities.', '这是指定任务的对照。第三方网关背后的模型身份无法独立核验，不能据此给平台排名。')}</p>${cta(cn ? lookup('15-results') : proof, t('Methods and limits', '评测方法与边界'), 'arrow-up-right', 'text-link')}</div>
  </section></div>
  <section id="download" class="shell space install">
    <div><div class="caption">${i('download', 17)} ${t('Get Arcbolt', '获取 Arcbolt')} ${version}</div>
    <h2>${t('Start with your files.', '换上自己的项目。')}</h2>
    <p>${t('Start offline. Add Git for development. Review what goes to each model before a run. Only run code and commands you trust.', '文件可以离线整理，开发项目需要 Git。使用 AI 前核对发送范围和目标连接。只运行你信任的代码和命令。')}</p>
    ${cta(app, t('Open in browser', '直接打开网页版'))}</div>
    <div class="files">${files.map(([name, desc, href]) => `<a href="${href}"><span><b>${name}</b><small>${desc}</small></span>${i('arrow-down-to-line', 21)}</a>`).join('')}
    <div><a href="${guide}">${t('User guide', '使用指南')}</a><a href="${release}">${t('All downloads & checksums', '全部附件与校验值')}</a></div></div>
  </section>
</main>
<footer><div class="shell">${brand}<a href="${readme}">GitHub</a><a href="${base}LICENSE">MIT</a><a href="${base}licenses/Bundled.txt">${t('Credits', '第三方声明')}</a><a href="${external}press/">${t('Media kit', '推广素材')}</a></div></footer>
</body></html>`
}
