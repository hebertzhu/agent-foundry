import { $, $$, tr as t, icon, listen, language, relative, reduced } from '../shared/ui.mjs'
import { dial } from './model.mjs'

const colors = [
  ['hero', '#e4dfd2', t('砂岩白', 'Sandstone')],
  ['kelp', '#64837c', t('海松绿', 'Sea pine')],
  ['ember', '#f26039', t('落日橙', 'Tangerine')],
]
const parts = [
  [
    'grille',
    t('蜂窝网罩', 'Honeycomb grille'),
    t(
      '错列的金属开孔。转到斜侧面，可以看见孔壁和里面的防尘织物。',
      'Turn it edge on to see the staggered bores and the acoustic fabric behind them.',
    ),
  ],
  [
    'dial',
    t('调频旋钮', 'Tuning dial'),
    t(
      '旋钮边缘有 68 道细槽。拖动下方标尺，观察橙色指针跟随频率转动。',
      '68 flutes around the rim. Slide the tuner below and watch the orange index move.',
    ),
  ],
  [
    'face',
    t('显示面板', 'Front panel'),
    t(
      '深色窗片嵌入机身。网罩拆下后，扬声器开口和旋钮轴就露出来了。',
      'A dark display sits in the front panel. Remove the grille and dial to expose the opening and encoder.',
    ),
  ],
  [
    'driver',
    t('扬声器单元', 'Loudspeaker'),
    t(
      '音圈带动锥盆前后运动。外圈弹性悬边让它保持居中。',
      'A voice coil moves the cone. The compliant outer ring keeps it centered.',
    ),
  ],
  [
    'board',
    t('接收电路板', 'Receiver board'),
    t(
      '一面是接收与音频电路。转到背面，可以看到四枚电芯和电池座。',
      'The receiver and audio circuit share the front. Rotate to the back to see the four cells and cradle.',
    ),
  ],
  [
    'shell',
    t('圆角机壳', 'Outer shell'),
    t(
      '机身宽 188 毫米，沿顶端收起天线。翻转机身，寻找背板的四颗螺钉。',
      'The antenna nests along the top of the 188 mm case. Find the four service plate screws on the back.',
    ),
  ],
  [
    'strap',
    t('编织挂带', 'Woven loop'),
    t(
      '橙色织带从侧边的耳扣穿过，深色束套固定两端。',
      'An orange woven loop connects to the side lug. A dark keeper brings the ends together.',
    ),
  ],
]
const fallbackViews = [
  ['hero', t('整机', 'Overview')],
  ['front', t('正面', 'Front')],
  ['rear', t('背面', 'Back')],
  ['parts', t('拆解', 'Parts')],
]
document.title = t('VELA 01 · 便携收音机', 'VELA 01 · Portable receiver')
const root = $('#app')
const keys = t('方向键旋转，+ 和 − 缩放，Home 复位', 'Arrows rotate, + and − zoom, Home resets')
root.innerHTML = `<header>
<a class="back" href="${relative('../') + '#radio'}">${icon('back', 18)}${t('作品集', 'All works')}</a>
<div class="logo"><svg viewBox="0 0 40 24" width="41" height="25" aria-hidden="true"><path d="M1 3h7l8 13.2L24 3h7L18 23h-4ZM32 3h7L26 23h-7Z" fill="currentColor"/></svg> VELA</div>
<div class="helpers">${language()}<a class="files" href="https://github.com/hebertzhu/arcbolt/tree/main/examples/radio" target="_blank" rel="noopener">${t('源码', 'Source')} ${icon('diagonal', 15)}</a></div>
</header>
<main>
<section class="intro" aria-label="${t('产品简介', 'Overview')}">
<div class="overline mono"><span></span>PORTABLE RADIO&nbsp; / &nbsp;FM</div>
<h1>VELA<sup>01</sup></h1>
<h2 id="part-title">${t('把海风装进收音机。', 'Take the coast with you.')}</h2>
<p id="copy">${t('转动机身，拆开看看里面的七个部件。', 'Turn it around, lift the grille and explore seven assemblies.')}</p>
<div class="actions">
<button class="primary" data-do="parts">${icon('layers')}<span></span></button>
<button class="show-all" data-do="all" hidden>${t('全部部件', 'All parts')}</button>
</div>
</section>
<section class="stage" aria-label="${t('产品展示', 'Product viewer')}">
<div class="shadow"></div>
<div class="volume">
<img class="poster" src="assets/hero.webp" fetchpriority="high" alt="${t('砂岩色收音机，正面有圆形喇叭、右侧旋钮和橙色绑带。', 'Cream radio with a circular grille, tuning dial and orange strap.')}">
<div id="space" hidden>
<canvas tabindex="0" aria-label="${t('交互式三维收音机。', 'Interactive radio. ')}${keys}"></canvas>
<div class="pins">${parts.map(([key, name], i) => `<button hidden data-do="part" data-key="${key}" aria-label="${name}" title="${name}">${i + 1}</button>`).join('')}</div>
</div>
</div>
<div class="stage-tools">
<button data-do="minus" aria-label="${t('缩小', 'Zoom out')}">${icon('minus', 18)}</button>
<button data-do="plus" aria-label="${t('放大', 'Zoom in')}">${icon('plus', 18)}</button>
<button data-do="reset" aria-label="${t('恢复视角', 'Reset view')}" title="${t('恢复视角', 'Reset view')}">${icon('reset', 18)}</button>
</div>
<div class="hint"><span id="guide" role="status">${t('正在载入模型…', 'Loading model…')}</span></div>
</section>
<section class="rail" aria-label="${t('交互选项', 'Controls')}">
<div class="paint">
<p class="micro">${t('机身颜色', 'Finish')}<b id="color"></b></p>
<div class="swatches">${colors.map(([id, hex, title]) => `<button data-do="color" data-key="${id}" style="--tone:${hex}" aria-label="${title}" title="${title}"></button>`).join('')}</div>
</div>
<div class="center">
<nav id="angles" class="angles" aria-label="${t('选择视角', 'Choose view')}"></nav>
<nav id="part-index" class="angles" hidden aria-label="${t('选择部件', 'Choose part')}">${parts.map(([key, name], i) => `<button data-do="part" data-key="${key}" title="${name}" aria-label="${name}">${i + 1}</button>`).join('')}</nav>
<div id="caption" class="mono">188 × 116 × 68 MM</div>
</div>
<label class="tune"><span class="micro">${t('调频模拟', 'Tuning simulation')}<output id="station" for="radio"></output></span><input id="radio" aria-label="${t('调频模拟，兆赫', 'Simulated frequency in MHz')}" type="range" min="87.5" max="108" step=".1" value="98.6"></label>
</section></main>`
let viewer = null,
  mode = 'hero',
  color = 'hero',
  picked = '',
  frequency = 98.6,
  loading = true
const byName = (k) => parts.find((v) => v[0] === k)
const inParts = () => mode === 'parts'
function update() {
  const detail = byName(picked)
  root.dataset.view = mode
  root.dataset.type = viewer ? 'live' : loading ? 'pending' : 'stills'
  root.classList.toggle('detail', !!detail)
  $('#part-title').textContent =
    detail?.[1] ??
    (inParts()
      ? t('七个部件，一层层看。', 'Seven assemblies.')
      : t('把海风装进收音机。', 'Take the coast with you.'))
  $('#copy').textContent =
    detail?.[2] ??
    (inParts()
      ? t('选一个编号，单独看它的构造。', 'Choose a number to inspect a part.')
      : t(
          '转动机身，拨动刻度。还可以把这台便携收音机一层层拆开。',
          'Turn the case, tune the dial or pull the radio apart, layer by layer.',
        ))
  $('.primary span').textContent = inParts() ? t('重新装回', 'Reassemble') : t('展开内部结构', 'Explode view')
  $('.show-all').hidden = !picked
  $('.stage-tools').hidden = !viewer
  $('.poster').hidden = !!viewer
  $('#space').hidden = !viewer
  $('#color').textContent = colors.find((v) => v[0] === color)[2]
  $('#angles').hidden = inParts() && !!viewer
  $('#part-index').hidden = !inParts()
  for (const el of $$('[data-key]')) {
    const key = el.dataset.do === 'color' ? color : el.dataset.do === 'part' ? picked : mode
    el.setAttribute('aria-pressed', String(el.dataset.key === key))
  }
  $('.tune').hidden = !viewer && !loading
  $('.paint').hidden = !viewer && mode !== 'hero'
  if (!loading)
    $('#guide').textContent = viewer
      ? inParts() && !picked
        ? t('点编号查看部件', 'Select a number to inspect')
        : t('拖动旋转 · 滚动缩放', 'Drag to rotate · Scroll to zoom')
      : t('静态视图 · 使用下方按钮切换角度', 'Still images · Choose an angle below')
  $('#caption').textContent = detail
    ? '0' + (parts.indexOf(detail) + 1) + ' / 07   ·   ' + picked.toUpperCase()
    : inParts()
      ? '07   /   PARTS'
      : '188 × 116 × 68 MM'
  if (viewer) viewer.set({ mode, color, picked, frequency })
  else {
    $('.poster').src = 'assets/' + (mode === 'hero' ? color : mode) + '.webp'
    $('.poster').alt =
      t('收音机', 'Radio') +
      ' · ' +
      (mode === 'hero' ? $('#color').textContent : fallbackViews.find((v) => v[0] === mode)[1])
  }
}
$('#angles').innerHTML = fallbackViews
  .map(([key, name]) => `<button data-do="angle" data-key="${key}">${name}</button>`)
  .join('')
listen(root, (action, target) => {
  const key = target.dataset.key
  if (action === 'color') color = key
  if (action === 'angle' || action === 'parts') {
    mode = action === 'parts' ? (inParts() ? 'hero' : 'parts') : key
    picked = ''
  }
  if (action === 'all') picked = ''
  if (action === 'part') {
    picked = key === picked ? '' : key
    if (target.closest('.pins')) $('#part-index [data-key="' + key + '"]').focus({ preventScroll: true })
  }
  if (['minus', 'plus', 'reset'].includes(action)) return viewer?.command(action)
  update()
  if (action === 'angle') viewer?.command('reset')
})
function tune(value) {
  const { channel } = dial(value)
  frequency = channel
  $('#station').textContent = channel.toFixed(1) + ' MHz'
  $('#radio').value = String(channel)
  viewer?.tune(channel)
}
$('#radio').oninput = (e) => tune(Number(e.target.value))
tune(frequency)
update()
function fallback() {
  viewer?.destroy()
  viewer = null
  loading = false
  update()
}
try {
  const { createViewer } = await import('./scene.mjs')
  viewer = await createViewer({ canvas: $('canvas'), pins: $$('.pins button'), fallback, reduced })
  loading = false
  update()
} catch {
  fallback()
}
