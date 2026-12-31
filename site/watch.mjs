import { icon as i } from '../web/icons.mjs'
import manifest from '../package.json' with { type: 'json' }
import { home, repo, stories } from './stories.mjs'

export const videos = [false, true].flatMap((zh) =>
  stories(zh).map((story) => ({
    id: story.video,
    page: story.watch.slice(home.length),
    zh,
    story,
  })),
)

export function watch({ id, page, zh, story }, bundled) {
  const t = (en, cn) => (zh ? cn : en)
  const landscape = story.id === 'code'
  const base = '../'.repeat(page.split('/').length - 1)
  const localized = base + t('', 'zh/')
  const others = videos.filter((v) => v.zh === zh && v.id !== id)
  const peer = videos.find((v) => v.zh !== zh && v.story.id === story.id)
  const download = repo + '/releases/download/v' + manifest.version + '/Arcbolt-' + id + '.mp4'
  const src = (bundled ? base : home) + 'media/Arcbolt-' + id + '.mp4'
  const title = 'Arcbolt · ' + story.title
  const image = home + 'assets/' + story.id + t('', '-zh') + '.jpg'
  const destination = landscape
    ? repo + '/tree/main/examples/ue'
    : localized + story.target.slice(story.target.indexOf('#'))
  const mainText = landscape ? t('Get the UE project', '打开 UE 工程') : story.open
  const alt = (cn) => home + (cn === zh ? page : peer.page)
  const play = t('Play the film', '播放影片')
  return `<!doctype html>
<html lang="${t('en', 'zh-CN')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; media-src 'self' https://hebertzhu.github.io; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${title}</title><meta name="description" content="${story.subtitle}">
<link rel="canonical" href="${story.watch}"><link rel="alternate" hreflang="zh-CN" href="${alt(true)}"><link rel="alternate" hreflang="en" href="${alt(false)}">
<meta property="og:title" content="${title}"><meta property="og:type" content="video.other">
<meta property="og:description" content="${story.subtitle}"><meta property="og:url" content="${story.watch}">
<meta property="og:image" content="${image}"><meta property="og:video" content="${home}media/Arcbolt-${id}.mp4">
<meta property="og:video:type" content="video/mp4"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${base}site.css"><link rel="stylesheet" href="${base}watch.css"><link rel="icon" href="${base}assets/mark.svg">
<script src="${base}viewer.js" defer></script>
</head>
<body class="screen ${landscape ? 'landscape' : 'portrait'}">
<a href="#film" class="skip">${t('Skip to the film', '跳到影片')}</a>
<header><nav class="theater" aria-label="${t('Main', '主导航')}">
<a class="brand" href="${localized}"><img src="${base}assets/mark.svg" width="32" height="30" alt="">Arcbolt</a>
<a class="kit" href="${localized}press/#${story.id}">${t('Share kit', '推广素材')}</a>
<a href="${base}${peer.page}" id="locale" hreflang="${t('zh-CN', 'en')}">${i('languages', 16)}${t('简体中文', 'English')}</a>
<a href="${repo}" class="git">GitHub ${i('arrow-up-right', 15)}</a>
</nav></header>
<main class="theater">
 <section id="film">
  <div class="synopsis">
   <div class="label">${i('circle-play', 17)} ${story.runtime} <span>·</span> ${t('Silent film', '无声字幕')}</div>
   <h1>${zh ? story.title.replace('，', '，<br>') : story.title}</h1>
   <p>${story.subtitle}</p>
   <div class="actions"><a class="primary" href="${destination}">${mainText} ${i('arrow-up-right', 17)}</a>
   <a class="secondary" href="${bundled ? src : download}" download="Arcbolt-${id}.mp4">${i('download', 17)} MP4</a></div>
  </div>
  <div class="player">
   <div class="film-stage">
    <video controls playsinline muted preload="none" aria-label="${story.title}" aria-describedby="chapters" width="${landscape ? 1920 : 1080}" height="${landscape ? 1080 : 1920}" src="${src}" poster="${base}assets/poster-${id}.jpg"></video>
    <button class="play-movie" type="button" hidden aria-label="${play}">${i('play', 31)}</button>
   </div>
   <p id="movie-error" role="alert" hidden>${t('Playback failed.', '无法播放。')} <a href="${download}">${t('Download this film', '下载这条短片')}</a></p>
  </div>
  <div class="transcript">
   <h2>${t('Jump to a scene', '选一段看')}</h2>
   <ol id="chapters">
    ${story.chapters.map(([at, name, description]) => `<li><button type="button" data-seek="${at}"><time datetime="PT${at}S">0:${String(at).padStart(2, '0')}</time><span><strong>${name}</strong><small>${description}</small></span></button></li>`).join('')}
   </ol>
   <p>${story.credit} <a href="${story.more}">${story.id === 'budget' ? t('Guide', '操作指南') : t('Run log', '实测记录')} ${i('arrow-up-right', 13)}</a></p>
  </div>
 </section>
 <section class="next">
 <h2>${t('More from Arcbolt', '接着看')}</h2>
 <div>${others.map(({ story: s, page: p }) => `<a href="${base}${p}"><img src="${base}assets/${s.id}${t('', '-zh')}.jpg" alt="" width="1080" height="1440"><div><small>${s.runtime}</small><h3>${s.title}</h3></div>${i('circle-play', 27)}</a>`).join('')}</div>
 </section>
</main>
<footer><div class="theater"><a href="${localized}">${t('Home', '官网首页')}</a><a href="${localized}press/#${story.id}">${t('Get the poster and caption', '获取海报和配文')}</a><a href="${repo}">GitHub</a></div></footer>
</body></html>`
}
