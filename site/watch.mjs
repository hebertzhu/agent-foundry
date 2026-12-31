import { icon as i } from '../web/icons.mjs'
import manifest from '../package.json' with { type: 'json' }

const site = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
export const videos = [
  { id: 'en', page: 'watch/' },
  { id: 'cn', page: 'zh/watch/' },
  { id: 'code-cn', page: 'zh/watch/code/' },
]
export function watch({ id, page }, bundled) {
  const cn = id !== 'en'
  const code = id === 'code-cn'
  const t = (en, zh) => (cn ? zh : en)
  const base = '../'.repeat(page.split('/').length - 1)
  const back = base + (cn ? 'zh/' : '')
  const src = 'media/Arcbolt-' + id + '.mp4'
  const download = repo + '/releases/download/v' + manifest.version + '/Arcbolt-' + id + '.mp4'
  const href = bundled ? base + src : site + src
  const headline = code
    ? 'AI 改的代码，<br>能放心用吗？'
    : t('One missing sale.<br>Who leads?', '漏报一家，<br>谁排第一？')
  const title = 'Arcbolt · ' + headline.replace('<br>', cn ? '' : ' ')
  const desc = code
    ? '同一份上游测试，从 14 项到 15 项通过。看 Codex 实际修复 Windows 换行问题，再撤回补丁。'
    : t(
        'Find a blank, enter the late sale and check the exported workbook. Try the same report in your browser.',
        '从一格空白查到一家门店，补报后核对新的排名和 Excel 里的数字。你也能在浏览器里试。',
      )
  const steps = code
    ? [
        [0, '重现问题', 'Windows 换行被拆开，原版 15 项检查中有 1 项失败。'],
        [4, '在独立副本上验收', 'Codex 修复后，同一组检查全部通过。本次实际用时 40.5 秒。'],
        [8.5, '审阅差异', '核对 index.js 里对换行的判断，只有这一个文件发生变化。'],
        [12.5, '采用后撤回', '确认后写入工作区。撤回后原文件逐字节一致，Git 工作区干净。'],
      ]
    : [
        [
          0,
          t('Find the missing sale', '找出漏报的门店'),
          t(
            'East leads at 44,800. Station has a blank in row 14.',
            '华东以 44,800 元暂居第一。第 14 行，车站店销售额为空。',
          ),
        ],
        [
          6.25,
          t('Preview a correction', '预览补报结果'),
          t('Enter 19,800. North now leads with 46,600.', '补报 19,800 元，华北以 46,600 元反超。'),
        ],
        [
          13.5,
          t('Inspect the original', '核对原值与说明'),
          t('The correction keeps the original blank and reason.', '原始空值和补报原因都留在修正记录中。'),
        ],
        [
          16.25,
          t('Check the workbook', '导出并读回 Excel'),
          t(
            'Thirteen stores total 140,800. An independent reader verifies all four regions.',
            '13 家门店合计 140,800 元。用独立程序读回工作簿，四个区域的数字都能对上。',
          ),
        ],
      ]
  const note = code
    ? '实测上游项目 indent-string · 界面画面经剪辑，时长已压缩。'
    : t('Fictional stores · Edited from the working app.', '虚构门店 · 以实际工作台画面剪辑。')
  const next = code ? back + 'watch/' : base + 'zh/watch/code/'
  const cta = code ? back + '#download' : back + '#try'
  return `<!doctype html>
<html lang="${t('en', 'zh-CN')}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${site + page}">
<meta property="og:type" content="video.other">
<meta property="og:site_name" content="Arcbolt">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${site + page}">
<meta property="og:image" content="${site}assets/share${cn ? '-zh' : ''}.jpg">
<meta property="og:video" content="${site + src}">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="${code ? 1920 : 1080}">
<meta property="og:video:height" content="${code ? 1080 : 1920}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${base}site.css">
<link rel="stylesheet" href="${base}watch.css">
<link rel="icon" href="${base}assets/mark.svg">
<script src="${base}viewer.js" defer></script>
</head>
<body class="film ${code ? 'landscape' : 'portrait'}">
<header><nav aria-label="${t('Main menu', '主导航')}">
 <a href="${back}" class="brand"><img src="${base}assets/mark.svg" width="29" height="28" alt="">Arcbolt</a>
 <a href="${back}" class="back">${i('arrow-left', 16)} ${t('Home', '回到首页')}</a>
 <a href="${base + (cn ? 'watch/' : 'zh/watch/')}" lang="${t('zh-CN', 'en')}">${code ? 'English · Demo' : t('中文', 'English')}</a>
 <a href="${repo}">GitHub ${i('arrow-up-right', 15)}</a>
</nav></header>
<main>
  <section class="headline">
   <p class="film-tag">${i('play', 15)} ${code ? '代码实测' : t('Sales walkthrough', '门店周报')} <span>${code ? '24' : '28'} ${t('sec · Silent', '秒 · 无声')}</span></p>
   <h1>${headline}</h1>
   <p class="summary">${desc}</p>
  </section>
  <div class="cinema">
   <video playsinline preload="none" controls muted aria-label="${title}" aria-describedby="transcript" poster="${base}assets/poster-${id}.jpg" width="${code ? 1920 : 1080}" height="${code ? 1080 : 1920}" src="${href}"></video>
   <button class="play-movie" hidden type="button" aria-label="${t('Play video', '播放短片')}">${i('play', 32)}</button>
   <p role="status" id="movie-error" hidden>${t('Playback failed.', '当前无法播放。')} <a href="${download}">${t('Download the MP4', '下载 MP4')}</a></p>
  </div>
  <section class="movie-content">
   <div class="film-actions">
    <a class="primary" href="${cta}">${code ? '下载本机版' : t('Try this report', '亲手试一遍')} ${i('arrow-right', 18)}</a>
    <a href="${code ? repo + '/blob/main/docs/evidence.md#code' : base + 'app/?lang=' + t('en', 'zh') + '&amp;example=revenue'}">${code ? '核对实测记录' : t('Open workspace', '打开工作台')} ${i('arrow-up-right', 16)}</a>
   </div>
   <h2>${t('Jump to a step', '跳到这一步')}</h2>
   <ol id="transcript">${steps.map(([at, name, caption]) => `<li><button type="button" data-seek="${at}" aria-label="${name}"><span>0:${String(Math.floor(at)).padStart(2, '0')}</span><b>${name}</b>${i('play', 13)}</button><p>${caption}</p></li>`).join('')}</ol>
   <p class="film-note">${note}</p>
  </section>
</main>
<footer><a href="${next}">${code ? '下一支 · 一笔漏报改变周报排名' : t('Watch a real code fix · 中文', '下一支 · 验收 Codex 的改动')} ${i('arrow-right', 15)}</a>
   <a href="${download}">${i('download', 16)} ${t('Download MP4', '下载 MP4')}</a></footer>
</body>
</html>`
}
