import { $, $$, icon, en, language, tr as t, relative, reduced } from '../shared/ui.mjs'

const repo = 'https://github.com/hebertzhu/arcbolt'
const app =
  (location.hostname === 'hebertzhu.github.io' ? '../' : 'https://hebertzhu.github.io/arcbolt/') +
  'app/?lang=' +
  (en ? 'en' : 'zh')
const story = repo + '/blob/main/docs/product/4/12-examples.md'
const source = repo + '/tree/main/examples/'
const receipt = './assets/receipt-' + (en ? 'en' : 'zh') + '.webp'
const title = t('作品集', 'Showcase')
const designs = [
  {
    id: 'ember',
    name: t('烬海', 'Ember Sea'),
    type: t('动作肉鸽', 'Action roguelite'),
    action: t('开始游戏', 'Play the game'),
    hero: './assets/ember.webp',
    path: 'model.mjs',
    checks: 26,
    line: t(
      '每关选一件船具，冲过五波弹幕，迎战深海巨兽。',
      'Dodge five waves of fire. Choose new gear between tides and take on the leviathan.',
    ),
    task: t(
      '用方向键或拖动来掌舵。冲刺穿过红线，收集绿色晶体修船。',
      'Use arrows or drag to steer. Dash across red lines and catch the green drops to repair the hull.',
    ),
    core: t(
      '子弹飞得比一帧还远时，不能穿过船体。模型实现了连续碰撞检测、弹幕分布和升级规则。',
      'A fast shot can cross a hull in one frame. The model wrote swept collision checks, volleys and upgrade rules.',
    ),
    check: t(
      '规则全部通过后，第一版仍能靠原地不动偶尔取胜。调整节奏后，三个画幅的 240 局静止模拟都没过关。Chrome 里完整打完了五波。',
      'An early build sometimes won by standing still despite passing every rule check. After tuning, none of 240 stationary simulations won. A scripted Chrome run cleared all five waves.',
    ),
  },
  {
    id: 'radio',
    name: 'VELA 01',
    type: t('三维产品', 'Interactive 3D'),
    action: t('动手拆解', 'Take it apart'),
    hero: './radio/assets/parts.webp',
    thumb: './radio/assets/hero.webp',
    checks: 22,
    path: 'model.mjs',
    line: t(
      '从旋钮到电路板，亲手拆开这台随身收音机。',
      'Turn the tuning wheel. Pull a portable radio apart, all the way down to the circuit board.',
    ),
    task: t(
      '转动机身，调整频率，切换配色。展开后选择一个零件，再试着装回去。',
      'Orbit, tune and switch finishes. Explode the assembly, inspect a part and bring it back together.',
    ),
    core: t(
      '模型负责调频、空间坐标和相机。外壳、织带和内部结构在 Blender 中建模，再接入 Three.js。',
      'The model implemented tuning and camera math. The shell, strap and internals were modeled in Blender and connected to Three.js.',
    ),
    check: t(
      '按七组零件回读几何数据，修正一次压缩精度问题。浏览器实测旋转、触控模拟和失去 WebGL 后的静态视图。',
      'Reimporting seven part groups revealed a precision issue. The revised export was checked for geometry, rotation, simulated touch and fallback views without WebGL.',
    ),
  },
  {
    id: 'isles',
    name: t('岛屿来信', 'Island Post'),
    type: t('图文社区', 'Social journal'),
    action: t('逛逛岛屿', 'Explore posts'),
    hero: './isles/assets/port.webp',
    checks: 21,
    path: 'model.mjs',
    line: t(
      '翻一叠海边明信片。选一张喜欢的，留下回复，或发一条自己的旅行短帖。',
      'Browse an illustrated travel journal, save a postcard, leave a reply or write a note of your own.',
    ),
    task: t(
      '搜一个标签，收藏帖子。写一段草稿后刷新，再从上次停下的地方继续。',
      'Find a tag and save a post. Write a draft, reload and pick up where you left off.',
    ),
    core: t(
      '关注、回复和取消点赞都得在刷新后对得上。模型负责帖子、人物和交互状态。',
      'Follows, replies and likes must agree after reload. The model wrote the state transitions for posts and people.',
    ),
    check: t(
      '一次候选没处理好新用户和取消点赞。切换连接重做这部分，再用损坏图片和两位本机用户的并发回复验收。',
      'One candidate mishandled new accounts and undoing likes. A handoff fixed the module. The app was also checked with broken uploads and concurrent local replies.',
    ),
  },
  {
    id: 'supply',
    name: t('岸线装备', 'Shoreline'),
    type: t('装备商店', 'Storefront'),
    action: t('挑选装备', 'Shop the range'),
    hero: './supply/assets/set.webp',
    checks: 23,
    path: 'model.mjs',
    line: t(
      '为周末选一套户外装备。比规格、算优惠，再下一笔不用付款的测试订单。',
      'Compare field gear, apply a discount and place a test order without paying.',
    ),
    task: t(
      '用 COAST10 试算价格，选择配送方式。提交后取消订单，看看库存有没有归还。',
      'Try COAST10, choose shipping and submit an order. Cancel it to see the stock return.',
    ),
    core: t(
      '模型实现库存、优惠、整数分计价和取消。两个浏览器同时下单时，本机服务会重新核对价格和库存。',
      'The model implemented stock, discounts, cent-based pricing and cancellations. The local server rechecks inventory and price on each order.',
    ),
    check: t(
      '最后一件只能被一个会话买到。我们还截断了下单响应，修复了服务器已保存订单、页面却报失败的问题。',
      'Only one session got the last unit. Dropping the network response also exposed a false failure. The app now checks for a saved order before asking you to retry.',
    ),
  },
  {
    id: 'stamp',
    name: t('印记', 'Imprint'),
    type: t('以太坊开发链', 'Local Ethereum'),
    action: t('比对文件', 'Check a file'),
    hero: receipt,
    checks: 16,
    path: 'ProofBook.sol',
    line: t(
      '两份便签只差一个字节。提交第一份摘要，再用第二份核对。无需钱包。',
      'Two notes differ by one byte. Record the first digest, then check the second. No wallet required.',
    ),
    task: t(
      '先提交 17:30 的示例，保存回执，换成 17:31 再查。文件内容留在设备上。',
      'Record the 17:30 sample and save the receipt. Try 17:31 next. File contents stay on the device.',
    ),
    core: t(
      '模型完成 Solidity 合约，拒绝空摘要和重复写入。浏览器运行临时以太坊虚拟机，文件不会写进合约。',
      'The model wrote a Solidity contract that rejects empty and duplicate digests. A temporary Ethereum VM runs locally. The file never goes into the contract.',
    ),
    check: t(
      '回执对照交易事件和合约读数。在本机 Anvil 上用测试适配器复验拒绝、切账户和错误网络。收据不能证明作者身份。',
      'Receipts match events to contract reads. A test adapter exercised refusal, account changes and wrong networks on local Anvil. No authorship claim.',
    ),
  },
]
document.title = 'Arcbolt · ' + title
const short = t(['烬海', 'VELA', '岛屿', '岸线', '印记'], ['Game', '3D', 'Posts', 'Shop', 'Proof'])
const index = () =>
  Math.max(
    0,
    designs.findIndex((item) => item.id === location.hash.slice(1)),
  )
const href = (id) => relative('./' + id + '/')
const idText = (i) => String(i + 1).padStart(2, '0')
$('#app').innerHTML = `<header><div class="frame">
<a class="brand" href="${app}"><img width="34" height="32" alt="" src="./mark.svg">Arcbolt</a><span class="slash">/</span><h1>${title}</h1>
<nav>${language()}<a href="${source}">GitHub ${icon('diagonal', 15)}</a><a class="to-app" href="${app}">${t('打开工作台', 'Open workspace')} ${icon('arrow', 17)}</a></nav></div></header>
<main>
<div id="feature" role="tabpanel" tabindex="0"></div>
<div class="frame rail">
<div class="tabs" role="tablist" aria-label="${title}">
${designs.map(({ id, name, thumb, hero, type }, i) => `<button role="tab" id="tab-${id}" aria-controls="feature" class="${id}" aria-label="${name} · ${type}"><span class="mini"><img alt="" src="${thumb || hero}"></span><span class="compact">${short[i]}</span><span class="long"><b>${name}</b><small>${type}</small></span></button>`).join('')}
</div>
</div>
<section class="notes" aria-labelledby="build">
<div class="frame">
<div id="detail"></div>
<p class="workflow">${t('五个项目各用两条模型连接实现同一份核心规则。十次任务里，首轮通过六次，两轮后通过七次。三项失败分别交接，最后一项有人补充诊断。界面、素材和端到端验收另行完成。', 'Two model connections attempted each of five core modules. Six of ten passed on the first try and seven within two. Three needed a handoff, including one with an extra diagnosis. Interfaces, artwork and end-to-end checks were separate work.')}</p>
<a href="${story}" class="story">${t('查看五份开发记录', 'See all five build notes')} ${icon('diagonal', 16)}</a>
</div></section>
</main>
<footer class="frame"><span>${t('无需 API 密钥 · 仅供体验，请用示例资料。', 'No API key required. Use sample data only.')}</span>
<a href="LICENSES.txt">${t('开源依赖与许可', 'Licenses and sources')}</a>
<a href="${repo}/releases/latest">${t('下载本机版', 'Downloads')} ${icon('download', 16)}</a></footer>`
const tabs = $$('[role=tab]')
const hero = $('#feature')
function jump(i, focus = false) {
  const item = designs[i]
  const hash = '#' + item.id
  if (location.hash !== hash) history.replaceState(null, '', hash)
  draw(i, focus)
}
function draw(i, focus = false) {
  const item = designs[i]
  $('.language').hash = item.id
  const { id, name, type, line, task, core, check, action, checks, path } = item
  for (const [idx, el] of tabs.entries()) {
    el.tabIndex = i === idx ? 0 : -1
    el.setAttribute('aria-selected', String(i === idx))
  }
  const track = $('.tabs')
  const active = tabs[i]
  track.scrollTo({
    left: active.offsetLeft - (track.clientWidth - active.offsetWidth) * 0.5,
    behavior: focus && !reduced.matches ? 'smooth' : 'instant',
  })
  if (focus) active.focus({ preventScroll: true })
  hero.className = id
  hero.setAttribute('aria-labelledby', active.id)
  const img = (src, kind = '') => `<img alt="" src="${src}" class="${kind}" fetchpriority="high">`
  const picture =
    id === 'isles'
      ? ['train', 'port', 'lake']
          .map((key, k) => img('./isles/assets/' + key + '.webp', 'card c' + k))
          .join('')
      : img(item.hero, 'hero-image')
  hero.innerHTML = `<div class="visual" aria-hidden="true">${picture}</div>
 <div class="frame"><div class="copy">
 <div class="eyebrow mono"><span>${idText(i)} / 05</span>${type}</div>
 <h2>${name}</h2><p>${line}</p>
 <div class="actions"><a class="open" href="${href(id)}">${action} ${icon('arrow', 22)}</a>
 <a class="guide" href="#build">${t('怎么做的', 'Build notes')} ${icon('next', 17)}</a></div>
 </div></div>`
  $('.guide').addEventListener('click', (e) => {
    e.preventDefault()
    $('#build').focus({ preventScroll: true })
    $('.notes').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
  })
  const file = repo + '/blob/main/examples/' + id + '/' + path
  $('#detail').innerHTML =
    `<div><p class="caption mono">ARCBOLT　/　${idText(i)}</p><h2 id="build" tabindex="-1">${t('怎样做出', 'Building ')}${name}</h2>
 <div class="source"><a href="${source + id}">${t('完整源码', 'Project source')} ${icon('diagonal', 18)}</a><a href="${file}">${path} ${icon('diagonal', 16)}</a></div></div>
 <dl><div><dt>${t('先试这一步', 'Try this')}</dt><dd>${task}</dd></div>
 <div><dt>${t('交给模型的工作', 'Model contribution')}</dt><dd>${core}</dd></div>
 <div><dt>${t('验收时发现了什么', 'What we verified')}</dt><dd>${check}</dd></div>
 <div><dt>${t('最终模块检查', 'Final module checks')}</dt><dd>${t(checks + ' 项全部通过', checks + ' of ' + checks + ' passed')}</dd></div></dl>`
}
for (const [i, el] of tabs.entries()) {
  el.addEventListener('click', () => jump(i, true))
  el.addEventListener('keydown', (e) => {
    const map = {
      Home: 0,
      End: tabs.length - 1,
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
    }
    if (!Object.hasOwn(map, e.key)) return
    e.preventDefault()
    jump(map[e.key], true)
  })
}
window.addEventListener('hashchange', () => draw(index()))
draw(index())
