import manifest from '../package.json' with { type: 'json' }
import { icon as i } from '../web/icons.mjs'
import { language, t } from '../studio/common.mjs'
import { quotePanel, replayPanel } from './experience.mjs'
import { comparisonPanel } from './compare.mjs'
import { repairsPanel } from './repairs.mjs'
import { demoPanel } from './tour.mjs'
import { trialPanel } from './studies.mjs'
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
  const title = t('Arcbolt · AI work you can verify', 'Arcbolt 电弧 · 报表能复算，代码能验收')
  const description = t(
    'Turn files into editable reports, trace quotes to source text and run checks across Git projects. Try a refund, meeting, interview or code sample without signing in.',
    '文件在浏览器内处理，报告可编辑，数字和引文能回到原始材料。本机版还能接入模型、并排验收代码项目。免注册试用。',
  )
  const record = (name) => repo + '/blob/main/docs/product/5/' + name + '.md'
  const pages = [
    [
      'reports',
      t('Reports', '数据报告'),
      t('Click a total to see the rows behind it.', '点一个数字，回到原始行。'),
      t(
        'Replace the file next week. Keep the report, match renamed columns and check any missing filters before recalculating.',
        '下周换一张新表，原报告还在。先对齐改名的列和筛选条件，再检查新结果。',
      ),
      example('channels'),
      t('Try the report', '打开周报'),
    ],
    [
      'sources',
      t('Sources', '访谈研究'),
      t('Hear both sides in their own words.', '听听两份访谈的原话。'),
      t(
        'Keep or discard a passage. Only selected quotes and your judgment go into the shareable brief.',
        '对照原文，选择要保留的引文，写下自己的判断。没选的原文留在工作文件里。',
      ),
      example('voices'),
      t('Compare interviews', '打开访谈'),
    ],
    [
      'projects',
      t('Code', '代码项目'),
      t('Send a failed check back to the same agent.', '把失败的检查交回原来的模型。'),
      t(
        'Compare independent Git copies, inspect a patch and decide what to keep. Built-in requests queue across projects. External CLIs control their own traffic.',
        '在独立 Git 副本里运行验收，并排看结果，决定采用哪份改动。内置请求跨项目排队，外部命令行工具自行控制请求。',
      ),
      record('21-coding-results'),
      t('See the runs', '看接手记录'),
    ],
    [
      'budget',
      t('Budget', '采购预算'),
      t('Two lists and a quote.', '两份名单，一份报价。'),
      t(
        'Compare quantities and prices. Check a single store, then download an Excel workbook.',
        '拆开看数量和单价各自的影响，核对每家店后导出 Excel。',
      ),
      example('budget'),
      t('Open the budget', '打开预算'),
    ],
    [
      'calculation',
      t('Formulas', '取数列式'),
      t('Trace a percentage to three rows.', '181.15% 从何而来？'),
      t(
        'In this 4.0 trial Flash picked three figures and Arcbolt computed the increase locally.',
        '4.0 实测中，Flash 选出三家门店的销售额，Arcbolt 在本机计算增幅。',
      ),
      lookup('21-numbers'),
      t('See the calculation', '查看取数过程'),
    ],
    [
      'desk',
      t('Unreal', '游戏开发'),
      t('Two rounds to pass all 26 checks.', '两轮验收，飞行模块通过 26 项检查。'),
      t(
        'Unreal Engine 5.9. The agent wrote the flight rules. We made the scene, integrated the code and packaged the game in 4.0.',
        '虚幻引擎 5.9 实机记录。模型编写飞行规则，维护者在 4.0 阶段完成场景、集成和打包。',
      ),
      external + 'watch/code/',
      t('Watch the game', '看实机回放'),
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
    [
      t('Try with a colleague', '和同事一起试'),
      t('Two rounds, five tasks and a blank scorecard.', '五种工作，两轮材料和一份空白评分表。'),
      asset('tryout.zip'),
    ],
  ]
  const brand = `<a href="#top" class="brand"><img src="${base}assets/mark.svg" alt="" width="32" height="30">Arcbolt</a>`
  return `<!doctype html>
<html lang="${lang}" data-app="${cn && !offline ? 'parent' : 'child'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f2f5f8"><meta name="referrer" content="no-referrer">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${page}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="zh-CN" href="${url}zh/"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Arcbolt">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:url" content="${page}"><meta property="og:image" content="${url}assets/share${suffix}.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${url}assets/share${suffix}.jpg">
<link rel="icon" href="${base}assets/mark.svg"><link rel="stylesheet" href="${base}site.css"><link rel="stylesheet" href="${base}home.css">
${offline ? '' : `<link rel="preload" href="${base}assets/Inter.woff2" as="font" type="font/woff2" crossorigin>`}
<script src="${base}landing.js" defer></script>
</head>
<body id="top" class="home5">
<a href="#demo" class="skip">${t('Skip to demo', '直接试用')}</a>
<header><nav class="shell" aria-label="${t('Main', '主导航')}">
${brand}
<div class="links">
<a href="#demo">${t('Try it', '在线体验')}</a><a href="#product">${t('Workspace', '工作台')}</a><a href="#showcase">${t('Showcase', '作品')}</a><a href="#evidence">${t('Evidence', '实测')}</a><a href="${guide}">${t('Guide', '文档')}</a>
</div>
<div class="right"><a class="header-download" href="#download">${t('Download', '下载')}</a><a hreflang="${t('zh-CN', 'en')}" href="${other}" id="locale">${i('languages', 16)}${t('简体中文', 'English')}</a>
${cta(readme, 'GitHub', 'arrow-up-right', 'git')}</div></nav></header>
<main>
  <section class="hero" aria-labelledby="brand-name">
    <picture><source media="(max-width: 760px)" srcset="${base}assets/folio-square.webp"><source media="(min-aspect-ratio: 21/10)" srcset="${base}assets/folio-cover.webp"><img fetchpriority="high" src="${base}assets/folio-wide.webp" width="2560" height="1376" alt=""></picture>
    <div class="shell"><div class="intro">
      <a class="version" href="${release}"><span>${version}</span>${t('Open source · No sign-up', '开源 · 免注册试用')} ${i('arrow-up-right', 14)}</a>
      <h1 id="brand-name">Arcbolt</h1>
      <h2>${t('AI work you can verify.', '报表能复算，代码能验收。')}</h2>
      <p>${t('Trace each number to a row, each quote to a source and each fix to a test. Start without an account.', '点数字看原表，点引文找出处。用熟悉的 AI 模型做报告、写代码，失败后接着做。')}</p>
      <div class="actions">${cta(app, t('Open workspace', '打开工作台'), 'arrow-right')}${cta('#download', t('Download', '下载本机版'), 'download', 'secondary')}</div>
      <a class="watch" id="refund-now" href="#demo">${i('minus', 16)} <span>${t('Try subtracting a $900 refund', '试着扣掉一笔 900 元退款')}</span> ${i('arrow-down', 14)}</a>
    </div></div>
  </section>
  <div class="paper tour-wrap">${demoPanel(app)}
  <div class="shell"><div class="tour-more">${cta(external + 'watch/refund/', t('Watch the walkthrough · 28s', '看退款操作短片 · 28 秒'), 'circle-play', 'text-link')}${cta(app, t('Use my own files', '换自己的文件试试'), 'arrow-right', 'text-link')}</div><details id="try" class="order-extra"><summary>${i('sliders-horizontal', 19)} ${t('Try a supplier quote across two store lists', '再试一份预算，比较两版门店名单和报价')} ${i('chevron-down', 18)}</summary>
    <div class="heading">
    <h3>${t('How much more should we set aside?', '预算要多留多少？')}</h3>
    <p>${t('Adjust the price. Follow each change to the store that caused it.', '拖动报价，看总价变化。打开明细，查是哪几家店变了。')}</p>
    </div>
    ${quotePanel(example('budget'))}
    <div class="further">
      ${cta(external + 'watch/budget/', t('Watch the steps', '看操作短片'), 'circle-play', 'text-link')}
      ${cta(example('nature'), t('Explore 344 penguins', '分析 344 条企鹅观测'), 'arrow-up-right', 'text-link')}
      ${cta(app, t('Use my own file', '用自己的文件'), 'arrow-up-right', 'text-link')}
    </div>
   </details></div>
  </div>
  <section class="shell space" id="product">
   <div class="caption">${i('panels-top-left', 17)} ${t('Inside Arcbolt', '走进工作台')}</div>
   <div class="heading">
    <h2>${t('Keep the work.<br>Change the question.', '保留原稿，<br>换个要求再做一次。')}</h2>
    <p>${t('A new question on the same files opens a separate report. Export Word, Excel and slides together. Install the local app for models and Git.', '用同一批材料另做一份，旧稿和手写说明留下来。交付时一并下载 Word、Excel 和演示文稿。本机版还能接入模型和 Git。')}</p>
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
    <h2>${t('Does the same model<br>do better with Arcbolt?', '同一个模型，<br>能多答对几题？')}</h2>
    <p>${t('On 96 table questions, DeepSeek Flash got 58 right directly and 65 with local checks and a chance to revise. That includes 21 wins and 14 losses, with 19 extra requests.', '96 道查表题，DeepSeek Flash 直答对 58 题。本机校验、按需修订后答对 65 题。多对 21 题，也丢了 14 题，额外用了 19 次请求。')}</p>
   </div>
   ${trialPanel(record)}
   <h3 class="archive-heading">${t('Earlier runs · Arcbolt 4', '更多实测 · Arcbolt 4')}</h3>
   <details class="recorded" id="compare"><summary>${i('chart-no-axes-column', 20)} ${t('Can DeepSeek catch up?', 'DeepSeek 能追上吗？')}<span>${t('Compare accuracy, calls and time on the same tasks', '看同题得失、调用与耗时')}</span>${i('chevron-down', 18)}</summary>${comparisonPanel()}</details>
   <details class="recorded" id="runs"><summary>${i('receipt-text', 20)} ${t('Compare the 24 orders, field by field', '逐笔核对 24 笔订单')}<span>${t('Recorded answers · Recalculated here', '历史回答 · 现场验算')}</span>${i('chevron-down', 18)}</summary>${replayPanel(repo + '/tree/main/records/4')}</details>
   <div class="limits try-model"><p>${t('How would your model do? In the local app, choose Models & tools → Try my model. Compare the two deliveries, time and usage on one order.', '换成你的模型会怎样？在本机版打开「模型与工具 → 用我的模型试跑」，选一笔订单，对照两份交付、耗时与用量。')}</p>${cta(guide + t('#try-my-model', '#用我的模型试跑'), t('See how', '查看操作'), 'arrow-up-right', 'text-link')}</div>
   <details class="recorded" id="repairs"><summary>${i('git-compare', 20)} ${t('Who fixed the bug?', '同一个问题，谁修好了？')}<span>${t('18 issues · Sphinx and xarray', '18 道开源题 · Sphinx 和 xarray')}</span>${i('chevron-down', 18)}</summary>${repairsPanel(lookup)}</details>
   <div class="limits"><p>${t('Selected tasks, no overall ranking. We cannot independently verify third-party model identities.', '这是指定任务的对照。第三方网关背后的模型身份无法独立核验，不能据此给平台排名。')}</p>${cta(proof, t('Methods and limits', '评测方法与边界'), 'arrow-up-right', 'text-link')}</div>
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
