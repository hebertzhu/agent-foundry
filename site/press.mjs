import { icon } from '../web/icons.mjs'
import { stories } from './stories.mjs'
import manifest from '../package.json' with { type: 'json' }

const home = 'https://hebertzhu.github.io/arcbolt/'
const repo = 'https://github.com/hebertzhu/arcbolt'
const release = repo + '/releases/download/v' + manifest.version + '/Arcbolt-'
const escape = (str) =>
  str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export function press(zh, bundled) {
  const t = (en, cn) => (zh ? cn : en)
  const items = stories(zh)
  const lang = t('en', 'zh-CN')
  const other = t('../zh/press/', '../../press/')
  const root = t('../', '../../')
  const suffix = t('', '-zh')
  const file = (name) => root + 'assets/' + name + suffix + '.jpg'
  const title = t('Share Arcbolt', '分享 Arcbolt')
  const page = home + t('press/', 'zh/press/')
  const description = t(
    'Download posters and videos, edit a caption and share a working Arcbolt example.',
    '下载海报和短片，编辑配文，分享读者可以亲手验证的 Arcbolt 示例。',
  )
  const mediaTitle = t('Poster and video downloads', '海报与短片')
  const posts = items
    .map((story) => {
      const { id, video, watch, more } = story
      const filename = 'Arcbolt-' + video + '.mp4'
      const clip = bundled ? root + 'media/' + filename : release + video + '.mp4'
      const text = (variant) => escape(story[variant])
      const details =
        id === 'code'
          ? `<a href="${repo}/tree/main/examples/ue">${t('Game source', '游戏源码')} ${icon('arrow-up-right', 16)}</a>`
          : `<a href="${watch}">${icon('play', 14)}${t('Watch the film', '看短片')}</a>`
      const caption = t('Edit the caption', '编辑配文')
      const download = (to, name, label, detail) =>
        `<a href="${to}" download="${name}">${icon('arrow-down-to-line', 18)}<span>${label}<small>${detail}</small></span></a>`
      return `<article id="${id}" aria-labelledby="${id}-title">
       <div class="visuals" role="group" aria-label="${mediaTitle}">
         <a class="poster" href="${file(id)}" aria-label="${t('View full poster', '查看完整海报')} · ${story.label}" target="_blank" rel="noopener">
            <img src="${file(id)}" alt="${escape(story.poster.join(zh ? '' : ' '))}" width="1080" height="1440" ${id === 'order' ? 'fetchpriority="high"' : 'loading="lazy"'}>
         </a>
         <div class="media-files">
           ${download(file(id), 'Arcbolt-' + id + suffix + '.jpg', t('Save poster', '保存海报'), 'JPG · 1080 × 1440')}
           ${download(clip, filename, t('Save video', '保存视频'), story.runtime)}
         </div>
       </div>
       <div class="words">
         <h2 id="${id}-title">${zh ? escape(story.title).replace(/^([^，]*，)(.+)$/, '$1<span class="new-line">$2</span>') : escape(story.title)}</h2>
         <div class="links-row">
           <a href="${escape(story.target)}">${story.open} ${icon('arrow-up-right', 16)}</a>
           ${details}
         </div>
         <div class="writer">
           <div class="tools">
             <div class="length" role="group" aria-label="${t('Caption length', '配文长度')}">
               <button type="button" data-variant="short" aria-pressed="true">${t('Short', '短文案')}</button>
               <button type="button" data-variant="long" aria-pressed="false">${t('Long', '长文案')}</button>
             </div>
             <span class="edit-hint">${t('Edits reset on reload', '刷新后还原')}</span>
             <button class="restore" type="button" disabled>${t('Reset', '还原')}</button>
           </div>
           <label class="v-label" for="${id}-copy">${caption} · ${story.label}</label>
           <textarea id="${id}-copy" rows="3" spellcheck="false" data-long="${text('long')}">${text('short')}</textarea>
           <div class="writing-meta">
             <label><input class="attach" type="checkbox" checked>${t('Include demo link', '附上体验链接')}</label>
             <span class="text-count"></span>
           </div>
         </div>
         <div class="copy-actions">
           <button type="button" class="primary" data-copy="caption">${icon('copy', 17)}${t('Copy caption', '复制文案')}</button>
           <button type="button" class="secondary" data-copy="link" data-target="${escape(story.target)}">${icon('link', 17)}${t('Copy demo link', '复制体验链接')}</button>
         </div>
         <p class="source">${story.credit} <a href="${more}">${id === 'budget' ? t('Guide', '操作指南') : t('Evidence', '实测依据')} ${icon('arrow-up-right', 14)}</a></p>
       </div>
    </article>`
    })
    .join('')
  const art = [
    ['portrait', t('Feed', '图文封面'), '1080 × 1440'],
    ['story', t('Stories', '竖屏封面'), '1080 × 1920'],
    ['share', t('Link preview', '分享卡片'), '1200 × 630'],
    ['cover', t('Banner', '横幅'), '1920 × 800'],
  ]
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${title} · ${t('Media kit', '推广素材')}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${page}">
<link rel="alternate" hreflang="zh-CN" href="${home}zh/press/">
<link rel="alternate" hreflang="en" href="${home}press/">
<meta property="og:title" content="${title}"><meta property="og:type" content="website">
<meta property="og:url" content="${page}"><meta property="og:description" content="${description}">
<meta property="og:image" content="${home}assets/share${suffix}.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/mark.svg">
<link rel="stylesheet" href="${root}site.css"><link rel="stylesheet" href="${root}press.css">
<script defer src="${root}press.js"></script>
</head>
<body class="press">
<a class="skip" href="#main">${t('Skip to posters', '跳到海报')}</a>
<header><nav class="wrap" aria-label="${t('Main menu', '主导航')}">
<a class="brand" href="../"><img src="${root}assets/mark.svg" width="30" height="27" alt="">Arcbolt</a>
<a class="go-home" href="../">${t('Home', '官网首页')}</a>
<a id="language" href="${other}" lang="${t('zh-CN', 'en')}">${t('简体中文', 'English')}</a>
<a href="${repo}">GitHub ${icon('arrow-up-right', 15)}</a>
</nav></header>
<main id="main" class="wrap">
<div class="press-heading">
 <h1>${title}</h1>
 <a href="#brand">${t('All downloads', '全部下载')} ${icon('arrow-down', 16)}</a>
</div>
<nav class="topics" aria-label="${t('Choose a story', '选择主题')}">${items.map((s) => `<a href="#${s.id}">${s.label}</a>`).join('')}</nav>
<noscript>${t('Select a caption to copy it manually.', '可手动选中并复制文案。')}</noscript>
${posts}
<section id="brand" aria-labelledby="brand-title">
  <h2 id="brand-title">${t('Brand artwork', '品牌封面')}</h2>
  <div class="art-list">
  ${art.map(([key, label, size]) => `<a href="${file(key)}" download="Arcbolt-${key}${suffix}.jpg"><div><img loading="lazy" src="${file(key)}" alt=""></div><span>${label}${icon('download', 16)}</span><small>${size}</small></a>`).join('')}
  </div>
  <div class="press-resources">
    <a href="${root}media/Arcbolt-social.zip" download="Arcbolt-social.zip">${icon('download', 17)} ${t('16 images + 16 captions', '16 张图片和 16 份文案')} · ZIP</a>
    <a href="${release}press-kit.zip">${icon('download', 17)} ${t('All eight films + assets', '八条短片及全部图文')}</a>
    <a href="${release}creative-source.zip">${icon('download', 17)} Blender · Remotion</a>
    <a href="../#compare">${t('Save a model comparison with QR code', '导出带二维码的模型对照图')} ${icon('arrow-up-right', 16)}</a>
    <a href="${repo}/tree/main/site/art">${t('Poster source', '海报源文件')} ${icon('arrow-up-right', 16)}</a>
  </div>
</section>
</main>
<footer class="wrap"><a href="../">Arcbolt ${icon('arrow-up-right', 15)}</a><a href="${root}LICENSE">MIT</a><a href="${root}licenses/Bundled.txt">${t('Credits', '第三方声明')}</a></footer>
<div id="copy-state" role="status" aria-live="polite"></div>
</body></html>`
}
