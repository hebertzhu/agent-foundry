import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { icon } from '../web/icons.mjs'

const url = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
const releases = repo + '/releases/latest'
const download = releases + '/download/Arcbolt-windows-x64.zip'
const evidence = releases + '/download/Arcbolt-evidence.zip'
const root = fileURLToPath(new URL('..', import.meta.url))
const offline = process.argv[2] === '--offline'
const output = resolve(
  process.argv[offline ? 3 : 2] || join(root, 'dist', offline ? 'Arcbolt-demo' : 'site'),
)
const data = JSON.parse(await readFile(join(root, 'records', 'summary.json'), 'utf8'))
const i = icon
function render(zh) {
  const t = (en, cn) => (zh ? cn : en)
  const base = zh && !offline ? '../' : './'
  const other = offline ? t('Arcbolt.html', 'Arcbolt-en.html') : t('./zh/', '../')
  const title = t(
    'Arcbolt — One task. Multiple coding agents. Verified patches.',
    'Arcbolt 电弧 · 多个 AI 编程代理，一套验收标准',
  )
  const description = t(
    'Try a ticket return, watch two solutions face the same tests, and see a real DeepSeek to Codex handoff. Arcbolt runs on your machine.',
    '给多个 AI 同一个任务，分开试做，失败后换模型接力。在线体验演唱会退票，查看 DeepSeek 和 Codex 在真实项目上的验收记录。',
  )
  const resources = t('Get Arcbolt', '下载 Arcbolt')
  const page = zh ? url + 'zh/' : url
  const image = url + 'assets/share' + t('', '-zh') + '.jpg'
  const label = t('Interactive demo', '交互体验')
  const lang = zh ? 'zh-CN' : 'en'
  const guide = repo + t('#quick-start', '/blob/main/README.zh-CN.md#快速开始')
  const readme = zh ? repo + '/blob/main/README.zh-CN.md' : repo
  const total = data.reduce((s, r) => s + r.passed, 0)
  const skipped = data.reduce((s, r) => s + r.skipped, 0)
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#09090a">
  <meta name="description" content="${description}">
  <title>${title}</title>
  <link rel="canonical" href="${page}">
  <link rel="alternate" hreflang="en" href="${url}">
  <link rel="alternate" hreflang="zh-CN" href="${url}zh/">
  <link rel="alternate" hreflang="x-default" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:url" content="${page}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${image}">
  <link rel="icon" href="${base}assets/mark.svg">
  <link rel="preload" href="${base}assets/Inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}site.css">
  ${offline ? '<script defer src="demo.js"></script>' : '<script type="module" src="' + base + 'demo.mjs"></script>'}
</head>
<body>
  <a class="skip" href="#try">${t('Try the demo', '跳转到交互演示')}</a>
  <header>
    <nav class="inner" aria-label="${t('Main', '主导航')}">
      <a class="brand" href="#start"><img width="33" height="33" alt="" src="${base}assets/mark.svg">Arcbolt</a>
      <div class="mid">
        <a href="#try">${label}</a>
        <a href="#evidence">${t('Real runs', '实战记录')}</a>
        <a href="#workspace">${t('Workbench', '工作台')}</a>
      </div>
      <div class="right">
        <a id="locale" href="${other}" lang="${zh ? 'en' : 'zh-CN'}">${t('中文', 'English')}</a>
        <a class="outline" href="${repo}" aria-label="GitHub">${i('git-branch', 16)} GitHub ${i('arrow-up-right', 15)}</a>
      </div>
    </nav>
  </header>

  <main id="start">
    <section class="hero" aria-labelledby="brand-title">
      <div class="inner hero-frame">
        <div class="product-visual"><img src="${base}assets/arcbolt.webp" width="1560" height="1200" alt="" fetchpriority="high"></div>
        <div class="intro">
          <div class="eyebrow"><span class="slash"></span> ${t('LOCAL CODING WORKBENCH', '本地 AI 编程工作台')} <em>v2.0</em></div>
          <h1 id="brand-title">Arcbolt</h1>
          <h2>${t('One task. Multiple agents.<br>Keep the patch that passes.', '多个 AI，各做一版。<br>验收通过，再选用。')}</h2>
          <p>${t('Run agents in separate Git copies. Hand off a failed attempt with the changes and test results intact.', '每个代理都在独立副本里改代码。没通过？让下一个模型带着改动和报错继续修。')}</p>
          <div class="buttons">
            <a class="primary" href="#try">${i('play', 17)}${t('Try it now', '在线体验')}</a>
            <a class="link" href="#download">${t('Download', '下载本地版')} ${i('arrow-down', 16)}</a>
          </div>
        </div>
      </div>
    </section>
    <section id="try" class="inner demo">
      <div class="divide"></div>
      <div class="overline">${i('ticket', 17)} ${t('INTERACTIVE EXAMPLE', '交互示例')}<span></span>${t('Runs in your browser · No key', '浏览器本地运行 · 无需密钥')}</div>
      <div class="title-row"><h2>${t('One ticket comes back.<br>Who gets the seat?', '演唱会有人退票了。<br>这张票，该给谁？')}</h2>
        <p>${t('Mia joined the waitlist twice. Noah is next. The first fan should get the ticket once, and everyone else should keep their place.', '小米第一个候补，手滑点了两次。阿诺排在后面。小米应该拿到票，但不能继续占着候补位。')}</p></div>
      <div class="stage">
        <div class="illustration">
          <div id="scene"></div>
          <div id="pass" class="pass">
            <div class="ticket-main">
              <div><b>WAVE<span>LIVE</span></b><small>OPEN AIR / 2026</small></div>
              <svg aria-hidden="true" class="print" viewBox="0 0 600 225" preserveAspectRatio="none">${Array.from({ length: 39 }, (_, k) => `<path d="M-30 ${202 - k * 5}C120 ${294 - k * 6} 175 ${-80 + k * 6} 309 ${115 + k * 2.2}S498 ${-122 + k * 7} 620 ${41 + k * 5}"/>`).join('')}</svg>
              <div class="owner"><span>${t('TICKET HOLDER', '持票人')}</span><b id="owner">${t('Lin', '小林')}</b></div>
            </div>
            <div class="ticket-end"><small>${t('SEAT', '座位')}</small><strong>A12</strong><span></span></div>
          </div>
          <div class="queue"><div>${t('Waitlist', '候补队列')}</div><div id="queue">${t('Mia → Mia → Noah', '小米 → 小米 → 阿诺')}</div></div>
        </div>
        <div class="playground">
          <div class="stepper" id="steps" aria-hidden="true"><span class="on">${t('Compare', '试做')}</span>${i('chevron-right', 15)}<span>${t('Repair', '修复')}</span>${i('chevron-right', 15)}<span>${t('Apply', '采用')}</span></div>
          <div id="demo-state" aria-live="polite" aria-atomic="true"></div>
          <div class="demo-buttons">
            <a class="primary" id="download-now" href="#download" hidden>${t('Get Arcbolt', '下载到本地')} ${i('arrow-down', 16)}</a>
            <button class="primary" id="next" type="button">${t('Compare two solutions', '对比两份方案')} ${i('arrow-right', 17)}</button>
            <button class="reset" id="restart" type="button" hidden>${i('rotate-ccw', 16)} ${t('Reset', '重来')}</button>
          </div>
          <small>${t('Two scripted implementations. The checks run here. No live AI call.', '预设两份代码，现场运行检查。网页不会调用模型。')}</small>
        </div>
      </div>
      <details class="source"><summary>${i('code-xml', 16)} ${t('Inspect the actual demo code', '查看示例的实际代码')} ${i('chevron-down', 15)}</summary>
        <pre id="code"></pre></details>
      <noscript>${t('Enable JavaScript for the exercise.', '交互示例需要启用 JavaScript。')}</noscript>
    </section>

    <section id="evidence" class="inner evidence">
      <div class="divide"></div>
      <div class="overline">${i('git-compare-arrows', 17)} ${t('RECORDED RUNS', '真实运行记录')} <span></span>Windows · Node 24 · Python 3.12</div>
      <div class="title-row">
        <h2>${t('What happens when<br>an agent falls short?', '第一个模型没修好，<br>换一个接着做。')}</h2>
        <p>${t('Two real runs on public bugs. DeepSeek Flash hit a five-request limit. We checked its partial changes, then asked Codex to continue in the same copy.', '两次公开问题实测中，DeepSeek Flash 达到我们设置的五次请求上限。我们验收了未完成的补丁，再让 Codex 在同一副本里接手。')}</p>
      </div>
      <div class="relay">
        <div class="switch" role="group" aria-label="${t('Pick a real bug', '选择真实问题')}">
        ${data
          .filter((v) => v.firstPass)
          .map(
            (r, k) =>
              `<button data-lab="${k}" type="button" aria-pressed="${!k}">${t(r.title, r.zh)}</button>`,
          )
          .join('')}
        </div>
        <div id="relay-card" aria-live="polite"></div>
      </div>
      <div class="small-title"><h3>${t('Six direct Codex runs', '六次 Codex 独立解题')}</h3><a href="${repo}/blob/main/docs/evidence.md">${t('Method and limits', '方法和限制')} ${i('arrow-up-right', 15)}</a></div>
      <div class="proof-list">
        ${data
          .map(
            (
              r,
            ) => `<a class="proof" href="https://github.com/${r.repo}/${r.ref ? 'commit/' + r.ref : 'tree/' + r.base}">
          <div class="proof-name"><b>${r.repo.split('/').at(-1)}</b><small>${r.instance ? 'SWE-bench Verified' : 'GitHub'}</small></div>
          <span>${t(r.title, r.zh)}</span>
          <span class="counts">${i('circle-check', 16)} ${r.passed} ${t('passed', '项通过')}${r.skipped ? ` · ${r.skipped} ${t('skipped', '项跳过')}` : ''}</span>
          <small>${Math.round(r.ms / 1000)}s ${i('arrow-up-right', 14)}</small></a>`,
          )
          .join('')}
      </div>
      <p class="explain">${t('Each run started from the original commit with no previous patch.', '每道题从原始提交独立开始，没有带入前一份补丁。')}
        ${total} ${t('checks passed across the selected files,', '项检查通过，')} ${skipped} ${t('skipped. These are selected local runs, not a leaderboard score.', '项跳过。这是本机选题实测，未运行完整榜单。')}</p>
      <a href="${evidence}" class="text-link">${i('download', 16)} ${t('Get the patches and run records', '下载补丁和运行记录')}</a>
    </section>
    <section class="inner workspace" id="workspace">
      <div class="divide"></div>
      <div class="overline">${i('panels-top-left', 17)} ${t('LOCAL WORKBENCH', '本地工作台')} <span></span>${t('Actual app screenshot', '应用截图')}</div>
      <div class="title-row">
        <h2>${t('Watch the work.<br>Decide what lands.', '改了什么，一眼看见。<br>用哪一版，你来决定。')}</h2>
        <p>${t('Connect Codex, Claude Code, Pi or an ACP agent. Review each patch, edit the code, rerun checks, then apply or undo from one window.', '接入 Codex、Claude Code、Pi 或 ACP 代理。选中改动就能编辑代码、重新验收、采用和撤回。')}</p>
      </div>
      <figure>
        <a target="_blank" rel="noopener" href="${base}assets/desk${t('', '-zh')}.webp"><img loading="lazy" width="1440" height="900" src="${base}assets/desk${t('', '-zh')}.webp" alt="${t('Arcbolt showing the competing patches, the activity timeline and both verification rounds. Open full size.', '工作台展示两份候选方案、执行过程和两轮验收，点击查看大图。')}"></a>
        <figcaption>${t('The same ticket example runs locally in two separate Git copies.', '本地运行同一个退票示例，两份改动分别留在独立的 Git 副本里。')}</figcaption>
      </figure>
      <div class="features">
        <article>${i('git-fork', 22)}<h3>${t('Start from a real issue', '从真实问题开始')}</h3>
          <p>${t('Paste a public GitHub issue or pick one of six reproducible bugs, including two from SWE-bench Verified.', '粘贴公开的 GitHub Issue，或从六道公开实战题入手，其中两道来自 SWE-bench Verified。')}</p></article>
        <article>${i('arrow-right-left', 22)}<h3>${t('Switch without starting over', '不用从头再来')}</h3>
          <p>${t('Set a fallback agent and a round limit. The next agent inherits the current files and a summary of failures.', '设好备用代理和轮数上限。没通过时，下一位会拿到当前文件和失败摘要。')}</p></article>
        <article>${i('cable', 22)}<h3>${t('Bring your own model', '接入自己的模型')}</h3>
          <p>${t('Use DeepSeek, browse live Hugging Face routes or connect a compatible local gateway such as Magpie.', '直接用 DeepSeek，浏览 Hugging Face 模型，或连接 Magpie 等兼容网关。')}</p></article>
      </div>
    </section>
    <section id="download" class="inner download">
      <div>
        <div class="eyebrow"><span class="slash"></span> Arcbolt <em>v2.0</em></div>
        <h2>${t('Try it on your machine.', '在你的电脑上试试。')}</h2>
        <p>${t('Install Git, unzip the Windows build, then open <b>Start.cmd</b>. The sample needs no API key.', '装好 Git，解压 Windows 版，双击 <b>Start.cmd</b>。跑示例无需密钥。')}</p>
        <div class="buttons">
          <a href="${download}" class="primary">${i('download', 18)} Windows x64</a>
          <a href="${guide}" class="link">${t('Run from source', '从源码启动')} ${i('arrow-up-right', 16)}</a>
        </div>
        <small>${t('Source builds require Git and Node.js 22.19+ (24 recommended). External agents may incur charges.', '源码版需要 Git 和 Node.js 22.19 以上版本，推荐 24。外部模型可能收费。')}</small>
      </div>
    </section>
  </main>
  <footer class="inner"><a href="#start" class="brand"><img src="${base}assets/mark.svg" alt="" width="28" height="28"> Arcbolt</a>
    <div>
      <a href="${readme}">${t('Guide', '使用指南')}</a><a href="${releases}">${t('Releases', '版本发布')}</a><a href="${repo}/issues">Issues</a><a href="${repo}/blob/main/LICENSE">MIT</a>
    </div>
  </footer>
</body></html>`
}

if (!offline) await mkdir(join(output, 'zh'), { recursive: true })
await mkdir(join(output, 'assets'), { recursive: true })
await mkdir(join(output, 'licenses'), { recursive: true })
await copyFile(join(root, 'LICENSE'), join(output, 'LICENSE'))
await copyFile(join(root, 'site', 'site.css'), join(output, 'site.css'))
if (offline) {
  // Browsers restrict module imports and fetch on file: URLs. Bundle a classic script with the records.
  const { build } = await import('esbuild')
  const script = await readFile(join(root, 'site', 'demo.mjs'), 'utf8')
  const request = "await fetch(new URL('./results.json', import.meta.url))"
  if (!script.includes(request)) throw Error('Missing results loader in demo.mjs')
  const contents = script.replace(request, () => 'new Response(' + JSON.stringify(JSON.stringify(data)) + ')')
  await build({
    stdin: { contents, resolveDir: join(root, 'web'), sourcefile: 'demo.mjs' },
    outfile: join(output, 'demo.js'),
    bundle: true,
    format: 'iife',
    target: 'es2022',
  })
  await writeFile(join(output, 'Arcbolt.html'), render(true))
  await writeFile(join(output, 'Arcbolt-en.html'), render(false))
} else {
  for (const zh of [false, true]) await writeFile(join(output, zh ? 'zh' : '', 'index.html'), render(zh))
  await writeFile(join(output, '.nojekyll'), '')
  await writeFile(join(output, 'results.json'), JSON.stringify(data))
  for (const name of ['icons.mjs', 'tickets.mjs']) await copyFile(join(root, 'web', name), join(output, name))
  await copyFile(join(root, 'site', 'demo.mjs'), join(output, 'demo.mjs'))
}
for (const name of ['mark.svg', 'Inter.woff2', 'PlexMono.woff2', 'NotoSC.woff2'])
  await copyFile(join(root, 'web', name), join(output, 'assets', name))
for (const name of ['Lucide', 'Inter', 'PlexMono', 'NotoSC'])
  await copyFile(join(root, 'licenses', name + '.txt'), join(output, 'licenses', name + '.txt'))
for (const name of ['arcbolt.webp', 'share.jpg', 'share-zh.jpg', 'desk.webp', 'desk-zh.webp'])
  if (!offline || !name.startsWith('share'))
    await copyFile(join(root, 'site', 'assets', name), join(output, 'assets', name))
console.log('Built Arcbolt site in', output)
