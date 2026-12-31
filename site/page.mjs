import manifest from '../package.json' with { type: 'json' }
import { icon as i } from '../web/icons.mjs'
import { ticket } from './ticket.mjs'
const url = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
const version = 'v' + manifest.version
const release = repo + '/releases/tag/' + version
const asset = (name) => repo + '/releases/download/' + version + '/Arcbolt-' + name
const download = asset('windows-x64.zip')
const cta = (href, title, arrow = 'arrow-up-right', kind = 'primary') =>
  `<a class="${kind}" href="${href}">${title}${i(arrow, 18)}</a>`

export function render(cn, offline, checks) {
  const t = (en, zh) => (cn ? zh : en)
  const base = cn && !offline ? '../' : './'
  const other = offline ? t('Arcbolt.html', 'Arcbolt-en.html') : t('zh/', '../')
  const lang = t('en', 'zh-CN')
  const suf = t('', '-zh')
  const app = base + 'app/' + (offline ? 'index.html' : '') + '?lang=' + t('en', 'zh')
  const example = (k) => app + '&amp;example=' + k
  const page = url + t('', 'zh/')
  const readme = repo + t('', '/blob/main/README.zh-CN.md')
  const proof = repo + '/blob/main/docs/evidence.md'
  const guide = repo + '/blob/main/docs/guide' + t('', '.zh-CN') + '.md'
  const title = t(
    'Arcbolt · Local AI workspace for reports and code',
    'Arcbolt 电弧 · 让多个 AI 一起做报告、改代码',
  )
  const description = t(
    'Trace a report back to the source rows. Compare coding agents against the same tests. Try your own files in the browser.',
    '带着数据来，拿走可编辑的报告。查看每个数字的原始行，让不同代理用同一套测试验收代码。网页版可直接试用。',
  )
  const pages = [
    [
      'report',
      t('Reports', '数据报告'),
      t('Check the numbers', '核对每一笔数字'),
      t(
        'Pick a chart to see the source rows, change the filters and export editable Excel, Word or PowerPoint files.',
        '点图看原始行，调整筛选条件，导出能继续修改的 Excel、Word 和 PowerPoint 文件。',
      ),
      t(
        'A store report with the source rows and one missing amount',
        '门店销售周报，按区域汇总并标记缺失金额',
      ),
    ],
    [
      'agent-review',
      t('Agents', '多模型协作'),
      t('Ask for a second review', '让另一个模型复核'),
      t(
        'A two-model run on Microsoft’s public workbook. The models received the request and column descriptions. Arcbolt computed the totals locally.',
        '微软公开工作簿上的双模型实测。模型收到需求、列名和类型，金额由本机计算。',
      ),
      t(
        'The recorded two-step plan for a public financial workbook',
        '财务工作簿实测，Flash 拟定统计方案，Sol 复核',
      ),
    ],
    [
      'desk',
      t('Code', '代码项目'),
      t('Check competing changes', '用同一组测试选方案'),
      t(
        'Each candidate works in its own Git copy. Review a diff, leave a line note, recheck an edit and undo an applied change. This ticket exercise uses scripted edits.',
        '各方案使用独立 Git 副本。逐行批注、复验修改，再决定采用或撤回。截图是退票示例，采用预设代码。',
      ),
      t(
        'Local ticket project with two candidate changes and their checks',
        '本机退票项目的两个候选与逐轮验收结果',
      ),
    ],
  ]
  const total = checks.reduce((n, r) => n + r.passed, 0)
  const skipped = checks.reduce((n, r) => n + r.skipped, 0)
  const studies = [
    [
      t('Office', '办公'),
      t('Where did the hours go?', '15,918 条工时，时间花在哪？'),
      t(
        'Regrouped the GDPval workbook into 12 activities. Checked totals and four editable pie charts.',
        '用 GDPval 原工作簿重新划分 12 类活动，核对总工时和四张可编辑饼图。',
      ),
      'GDPval',
      'hours',
    ],
    [
      t('Research', '研究'),
      t('Which penguins weigh more?', '哪种企鹅的平均体重最高？'),
      t(
        '342 valid weights in 344 observations. The Gentoo mean was 5,076.02 g.',
        '344 条观测里有 342 个有效体重。巴布亚企鹅均重约 5,076.02 克。',
      ),
      'Palmer Penguins',
      'penguins',
    ],
    [
      t('Finance', '财务'),
      t('Which month earned the most?', '排除停售产品后，哪个月利润最高？'),
      t(
        'Excluded 93 Montana records. December 2014 led the remaining 607 rows.',
        '排除 93 条 Montana 记录，剩余 607 行。2014 年 12 月利润最高。',
      ),
      'Microsoft',
      'finance',
    ],
    [
      t('Code', '代码'),
      t('Do the fixes pass?', '补丁经得住原来的测试吗？'),
      t(
        `${checks.length} selected tasks. ${total} passed checks and ${skipped} skips across the direct fixes.`,
        `${checks.length} 道精选题，逐题统计一份独立修复。${total} 项通过，${skipped} 项跳过。`,
      ),
      'GitHub · SWE-bench',
      'code',
    ],
  ]
  const actions = [
    [
      t('Windows x64', 'Windows x64'),
      t('Includes Node.js. Extract and open Start.cmd.', '包含运行时。解压后双击 Start.cmd。'),
      download,
    ],
    [
      t('Portable', '跨平台便携包'),
      t('Bring Node.js 24 LTS. No npm install.', '自备 Node.js 24 LTS，无需安装 npm 依赖。'),
      asset('portable.zip'),
    ],
    [
      t('Offline browser', '离线网页版'),
      t('Unzip and open Arcbolt-en.html. No local agents.', '解压打开 Arcbolt.html，支持本地文件处理。'),
      asset('demo.zip'),
    ],
  ]
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#040711">
<meta name="description" content="${description}">
<title>${title}</title>
<link rel="canonical" href="${page}">
<link rel="alternate" hreflang="en" href="${url}">
<link rel="alternate" hreflang="zh-CN" href="${url}zh/">
<link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${page}">
<meta property="og:image" content="${url}assets/share${suf}.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${url}assets/share${suf}.jpg">
<link rel="icon" href="${base}assets/mark.svg">
<link rel="stylesheet" href="${base}site.css">
${offline ? '' : `<link rel="preload" href="${base}assets/Inter.woff2" as="font" type="font/woff2" crossorigin>`}
<script src="${base}landing.js" defer></script>
</head>
<body id="top">
<a href="#try" class="skip">${t('Skip to the example', '跳转到示例')}</a>
<header class="mast"><nav class="inner flex" aria-label="${t('Main menu', '主导航')}">
  <a href="#top" class="brand"><img width="31" height="30" src="${base}assets/mark.svg" alt="">Arcbolt</a>
  <div class="links flex">
    <a href="#try">${t('Try it', '动手试试')}</a><a href="#workspace">${t('Workspace', '工作台')}</a><a href="#evidence">${t('Real tasks', '真实任务')}</a><a href="#download">${t('Download', '下载')}</a>
  </div>
  <div class="right flex"><a id="locale" href="${other}" lang="${cn ? 'en' : 'zh-CN'}">${t('中文', 'English')}</a>
    <a href="${repo}" class="git">${i('git-branch', 16)} GitHub ${i('arrow-up-right', 14)}</a></div>
</nav></header>
<main>
 <section class="hero">
  <div class="scene"><picture><source media="(max-width:760px)" srcset="${base}assets/mobile.webp"><img src="${base}assets/arcbolt.webp" width="2400" height="1320" fetchpriority="high" alt=""></picture></div>
  <div class="inner">
    <div class="intro">
      <a class="version" href="${release}">${i('git-merge', 16)} ${version} <span></span> ${t('Open source · MIT', '开源 · MIT 许可')} ${i('chevron-right', 14)}</a>
      <h1>Arcbolt</h1>
      <p class="tag">${t('AI work you can check.', '让 AI 的成果经得起核对。')}</p>
      <p class="lede">${t('Turn spreadsheets into editable reports. Give coding agents the same tests. Check every source and choose what ships.', '把表格做成能编辑的报告，让多个代理用同一套测试改代码。数字能追到原始行，补丁能验收、能撤回。')}</p>
      <div class="actions flex">${cta(app, t('Open in browser', '打开网页版'))}${cta(download, t('Windows x64', '下载 Windows 版'), 'download', 'secondary')}</div>
      <div class="try-hints"><a class="hint" href="#try">${i('arrow-down', 15)} ${t('Try without a key', '免密钥试做周报')}</a>
      ${offline ? '' : `<a class="hint watch" href="watch/">${i('play', 15)} ${t('Watch · 28 sec', '看短片 · 28 秒')}</a>`}</div>
    </div>
  </div>
 </section>

 <section id="try" class="light">
   <div class="inner trial reveal">
    <div class="lesson"><div class="kicker">${i('play', 16)} ${t('Live example', '动手试试')}</div>
      <h2>${t('One missing sale.<br>Who really leads?', '漏报一笔，<br>第一名会变吗？')}</h2>
      <p>${t('East is ahead. One store in the North left its sales blank. Add 19,800 or try a different amount.', '华东暂时第一，华北的车站店还没填销售额。补上 19,800 元，或输入一个你想试的金额。')}</p>
      <div class="field"><label for="station">${t('Station store · sales', '车站店销售额（元）')}</label>
      <div class="entry flex"><input id="station" maxlength="14" inputmode="decimal" placeholder="${t('Missing', '未填')}" aria-describedby="input-warning">
      <button type="button" id="add-sale">${t('Add 19,800', '补上 19,800')}</button><button id="clear-sale" aria-label="${t('Reset example', '重置示例')}" title="${t('Reset', '重置')}">${i('rotate-ccw', 17)}</button></div>
      <small id="input-warning" role="alert" hidden>${t('Use 0–99,999,999.99. Your last valid chart is still shown.', '请填 0 到 99,999,999.99。当前仍显示上次有效结果。')}</small></div>
      <a class="jump" href="${example('revenue')}" id="open-example">${t('Open your version and export', '打开这份周报并导出')} ${i('arrow-up-right', 17)}</a>
      <small>${t('Fictional stores · calculated on this device', '虚构门店数据 · 在当前设备计算')}</small>
    </div>
    <div class="live-result">
      <div class="finding" aria-live="polite" aria-atomic="true"><h3 id="finding">${t('East takes the lead', '华东销售额最高')}</h3><span id="total"></span></div>
      <div id="bars" role="group" aria-label="${t('Sales by region', '分区域销售额')}"></div>
      <div class="cutline"><b id="detail-label"></b><small>${t('Pick a region for details', '点区域看明细')}</small></div>
      <ul id="breakdown"></ul>
    </div>
    <noscript>${t('Please enable JavaScript to calculate this example.', '此示例需要启用 JavaScript。')}</noscript>
   </div>
   <div class="inner try-more">
    <h3>${t('Try another task', '换个任务试试')}</h3>
    ${cta(example('nature'), t('Compare 344 penguins', '分析 344 条企鹅观测'), 'arrow-up-right', 'plain')}
    ${cta(example('launch'), t('Turn minutes into tasks', '把会议纪要变成待办'), 'arrow-up-right', 'plain')}
    ${cta(example('interview'), t('Compare two interviews', '对照两份访谈'), 'arrow-up-right', 'plain')}
   </div>
 </section>

 <section id="workspace" class="showroom"><div class="inner reveal">
   <div class="kicker">${i('panels-top-left', 17)} ${t('Local workspace', '本机工作台')}</div>
   <div class="heading"><h2>${t('From a question<br>to a checked result.', '让模型分工，<br>把验收留给自己。')}</h2>
    <p>${t('Connect Codex, DeepSeek, Pi or your gateway. Set a fallback, approve intermediate work and resume after a failed step.', '接入 Codex、DeepSeek、Pi 或自己的网关。可以先让模型各自分析，再交给另一个模型复核。中途失败，从出错的步骤继续。')}</p></div>
   <div class="switches" role="group" aria-label="${t('Choose a workspace view', '切换工作台截图')}">${pages.map(([key, name], n) => `<button aria-controls="screen-${key}" aria-pressed="${!n}">${name}</button>`).join('')}</div>
   ${pages.map(([key, , title, text, alt], n) => `<figure class="workspace-view" id="screen-${key}" ${n ? 'hidden' : ''}><a href="${base}assets/${key}${suf}.webp"><img loading="lazy" width="1440" height="900" src="${base}assets/${key}${suf}.webp" alt="${alt}"></a><figcaption><b>${title}</b><span>${text}</span></figcaption></figure>`).join('')}
   <details id="tickets"><summary>${i('ticket', 18)} ${t('Run the coding example · Who gets the returned ticket?', '运行编程示例 · 退回来的票应该给谁？')} ${i('chevron-down', 18)}</summary>
    <p>${t('Mia joined the waitlist twice. Noah is next. The first fan gets the seat once and everyone else keeps their place.', '小米候补时点了两次，阿诺排在后面。退票后小米应该拿到票，阿诺应该排到第一。')}</p>
    ${ticket(t)}
   </details>
 </div></section>

 <section id="evidence" class="light"><div class="inner reveal">
   <div class="kicker">${i('clipboard-check', 17)} ${t('On the record', '真实任务')}</div>
   <div class="heading"><h2>${t('Check our work.', '拿公开任务验证。')}</h2><p>${t('We checked the output against independent calculations and upstream tests. These are selected cases. No leaderboard score is implied.', '数据用独立程序复算，代码在上游测试中复验。以下是选题实测，没有参加完整榜单评测。')}</p></div>
   <div class="studies">${studies.map(([category, name, answer, by, anchor]) => `<a href="${proof}#${anchor}" class="study"><span>${category}</span><div><h3>${name}</h3><p>${answer}</p></div><small>${by}</small>${i('arrow-up-right', 20)}</a>`).join('')}</div>
   <div class="proof-links flex">${cta(proof, t('Methods and limitations', '方法与限制'), 'arrow-up-right', 'plain')}${cta(asset('evidence.zip'), t('Download the records', '下载实测记录'), 'download', 'plain')}</div>
 </div></section>

 <section id="download"><div class="inner install reveal"><div><div class="kicker">${i('download', 16)} ${t('Get Arcbolt', '获取 Arcbolt')}</div>
   <h2>${t('Start where<br>your files are.', '就在本机，<br>开始下一份工作。')}</h2>
   <p>${t('Reports work offline. Add Git for code and connect the models you choose. Review data before sending it to a provider.', '整理文档可离线完成。开发项目需要 Git，使用 AI 时按需接入模型。发送材料前请核对数据和目标服务。')}</p>
   ${cta(app, t('Use the browser edition', '使用网页版'))}
 </div><div><div class="files">${actions.map(([name, desc, href]) => `<a href="${href}"><span><b>${name}</b><small>${desc}</small></span>${i('arrow-down-to-line', 21)}</a>`).join('')}</div>
 <div class="flex resources"><a href="${guide}">${t('User guide', '使用指南')}</a><a href="${release}">${t('All files & checksums', '全部文件与校验值')}</a></div></div></div></section>
</main>
<footer><div class="inner flex"><a href="#top" class="brand"><img src="${base}assets/mark.svg" width="26" height="24" alt="">Arcbolt</a><a href="${readme}">GitHub</a><a href="${base}LICENSE">MIT</a><a href="${base}licenses/Bundled.txt">${t('Credits', '第三方声明')}</a><a href="${offline ? asset('press-kit.zip') : 'press/'}">${t('Press kit', '推广素材')}</a></div></footer>
</body></html>`
}
