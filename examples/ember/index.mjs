import { $, $$, tr as t, en, icon, language, relative, reduced, listen } from '../shared/ui.mjs'
import { begin, step, tick, resize, choose, clamp } from './sail.mjs'
import { poster } from './cover.mjs'
import { painter } from './water.mjs'

const root = $('#app')
const game = t('烬海', 'Ember Sea')
document.title = game + ' · Arcbolt'
const sail = t('扬帆出海', 'Set sail')
const resume = t('继续航行', 'Resume')
const again = t('再来一局', 'Sail again')
const back = t('作品集', 'Gallery')
const art = t('航海图', 'Voyage')
const calmText = t('轻松模式', 'Calm seas')
const dash = t('冲刺', 'Dash')
const pause = t('暂停', 'Pause')
const hp = t('船体', 'Hull')
const tut = t(
  '自动瞄准开火。避开红线，冲刺能穿过弹幕。',
  'Auto-fire is on. Dodge red lines and dash through volleys.',
)
const keyTip = t(
  '方向键或拖动控制方向，空格冲刺，P 暂停。',
  'Use the arrows or drag to steer, Space to dash and P to pause.',
)
const flag = `<svg width="28" height="31" viewBox="0 0 30 32" fill="currentColor" aria-hidden="true"><path d="M14 1C10 10 5 17 2 21l12-1Zm2 2 12 16-12-2ZM0 22l28 1-7 5H6Zm8 9c3-2 6-2 9-1q5 1 11-1c-6 5-16 0-20 2Z"/></svg>`
const arrow = `<svg width="34" height="16" viewBox="0 0 34 16" fill="currentColor" aria-hidden="true"><path d="M0 7h24l-5-6 15 7-15 7 5-6H0Z"/></svg>`
const skip = `<svg viewBox="0 0 21 21" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4 3h4v15H4Zm9 0h4v15h-4Z"/></svg>`
const sailMark = `<svg viewBox="0 0 34 30" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M0 23 14 4h5l-8 10h10L13 25h-3l5-7h-7Zm16 5 7-12h-8L25 2h8l-9 10h9Z"/></svg>`
const play = (key, label, kind = 'cta') =>
  `<button data-do="${key}" class="${kind}">${label}${kind === 'cta' ? arrow : ''}</button>`
const relic = {
  ember: [
    t('灼星', 'Hot Iron'),
    t('每发伤害增加 5 点', '+5 damage per shot'),
    'M10 3Q30 17 22 28Q36 26 31 15Q44 34 26 42Q8 50 4 33Q3 25 8 21Q9 28 14 27Q20 19 10 3ZM21 29Q12 36 19 42Q27 37 21 29Z',
  ],
  split: [
    t('双生', 'Broadside'),
    t('每轮多射出一发', 'One more shot per volley'),
    'M23 1L29 19L23 16L17 19ZM3 10L19 25L11 22L8 29ZM43 10L27 25L35 22L38 29ZM20 22H26V44L23 38L20 44Z',
  ],
  tide: [
    t('潮生', 'Spring Tide'),
    t('耐久上限增加 16，立即修复 24 点', '+16 max hull and repair 24 now'),
    'M24 2Q30 12 40 24Q45 41 23 45Q0 41 6 24ZM20 17V24H13V30H20V37H26V30H33V24H26V17Z',
  ],
  ward: [
    t('月盾', 'Moon Shell'),
    t('抵挡下一次伤害', 'Absorb one hit'),
    'M23 1L42 9V18Q42 34 23 45Q4 34 4 18V9ZM23 9L11 14V22L23 36Z',
  ],
  pulse: [
    t('风鼓', 'Crosswind'),
    t('射速提高 20%', 'Fire 20% faster'),
    'M23 2L44 21L23 12L2 21ZM23 16L44 35L23 26L2 35ZM23 30L37 44L23 39L9 44Z',
  ],
  wake: [
    t('踏浪', 'Foam Runner'),
    t('冲刺冷却缩短 20%', '20% faster dash cooldown'),
    'M2 6L21 23L2 40L10 23ZM22 3L45 23L22 43L33 23Z',
  ],
  surge: [
    t('疾帆', 'Swift Keel'),
    t('每秒多航行 20 单位', '+20 sailing speed'),
    'M21 1Q17 13 3 28L21 24ZM24 3L43 26L24 23ZM1 31H45L34 40H10Z',
  ],
  chill: [
    t('寒流', 'Cold Front'),
    t('命中后减速效果增加 15%', 'Slow targets by another 15% on hit'),
    'M20 2H26L25 20L40 10L43 16L28 23L43 31L40 36L25 26L26 44H20L21 26L6 36L3 31L18 23L3 16L6 10L21 20Z',
  ],
}
const symbol = (id, width = 38) =>
  `<svg width="${width}" height="${width}" viewBox="0 0 46 46" aria-hidden="true" fill="currentColor" fill-rule="evenodd"><path d="${relic[id][2]}"/></svg>`
root.innerHTML = `<main>
<section id="intro" aria-labelledby="title">
<canvas id="sky" aria-hidden="true"></canvas>
<div class="shade"></div><div class="ash" aria-hidden="true">${Array.from({ length: 19 }, (_, i) => `<i style="--i:${i};left:${(i * 37 + 3) % 99}%;bottom:${(i * 23) % 45}%"></i>`).join('')}</div>
<header>
<a href="${relative('../') + '#ember'}">${icon('back', 19)} ${back}</a>
<nav>${language()}${play('sound', '', 'sound')}</nav>
</header>
<div class="mast">
<div class="signature mono">${flag} ${en ? 'ARCBOLT   /   ARCADE' : 'E M B E R　S E A'}</div>
<h1 id="title">${en ? 'Ember<br>Sea' : '烬海'}</h1>
<p>${t('独船冲过五道潮汐，迎战深海巨兽。', 'One ship. Five tides. Face the deep.')}</p>
${play('start', sail)}
<label class="calm"><input type="checkbox" id="calm"> ${calmText}<small>${t('承伤减半，初始两层护盾', 'Half damage taken, two shields')}</small></label>
</div>
<div class="port">
<span>${t('方向键 / WASD / 拖动 · 移动　 空格 · 冲刺', 'Arrows / WASD / Drag to steer　 Space to dash')}</span>
<div class="best"></div>
</div>
</section>
<section id="ocean" hidden aria-label="${art}">
<div class="deck">
<div class="hull"><div><b>${hp}</b><span id="health"></span><span id="shield"></span></div><meter id="hp" aria-label="${hp}" min="0" max="80" value="80"></meter></div>
<div class="log"><b id="wave"></b><small id="left"></small></div>
<div class="points"><span id="score"></span><small id="chain"></small></div>
${play('pause', skip + '<span class="sr">' + pause + '</span>', 'pause')}
</div>
<div id="field"><canvas id="water" tabindex="0" aria-label="${keyTip}"></canvas>
<div id="enemy" hidden><b>${t('烛渊', 'The Abyss')}</b><meter min="0" id="boss" aria-label="${t('首领生命值', 'Boss health')}"></meter></div>
<div id="splash" aria-hidden="true"></div>
<div id="thumb" hidden><i></i></div>
</div>
<div class="sea-foot">
<div class="treasures" aria-label="${t('已选升级', 'Upgrades')}"></div>
<div class="hint"></div>
<button data-do="dash" class="dash">${sailMark}<span>${dash}</span><kbd>${t('空格', 'Space')}</kbd></button>
</div>
</section>
<dialog aria-labelledby="heading"></dialog>
<p class="sr" aria-live="polite" id="notice"></p>
</main>`
const canvas = $('#water'),
  field = $('#field'),
  intro = $('#intro'),
  area = $('#ocean'),
  modal = $('dialog'),
  ocean = painter(canvas)
let run = null,
  last = 0,
  lag = 0,
  category = '',
  stick = null,
  request = false,
  display = '',
  muted = true,
  soundKit
const keys = new Set()
const isTouch = matchMedia('(pointer:coarse)')
const fieldText = (s, str) => {
  const el = $(s)
  if (el.textContent !== str) el.textContent = str
}
const tell = (m) => fieldText('#notice', m)
const bestKey = (calm) => 'ember.sea.1.' + (calm ? 'calm' : 'main')
function best(calm) {
  try {
    return Number(localStorage.getItem(bestKey(calm))) || 0
  } catch {
    return 0
  }
}
function record(s) {
  const old = best(s.calm)
  if (s.score > old) {
    try {
      localStorage.setItem(bestKey(s.calm), s.score)
    } catch {}
  }
  return old
}
function showBest() {
  const score = best($('#calm').checked)
  fieldText('.best', score ? t('本机最高分 ', 'Best ') + score.toLocaleString() : '')
}
function soundLabel() {
  for (const el of $$('.sound')) {
    el.setAttribute('aria-pressed', String(!muted))
    el.textContent = t('音效', 'Sound') + ' ' + (muted ? t('关', 'Off') : t('开', 'On'))
  }
}
// All sounds are short, synthesized impacts and water noises.
function sound(name) {
  if (muted || !soundKit || ['spark', 'volley'].includes(name)) return
  const { ctx, buffer } = soundKit,
    source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter()
  const now = ctx.currentTime
  const high = ['clear', 'heal', 'guard', 'dash'].includes(name)
  const length = name === 'fire' ? 0.083 : high ? 0.26 : 0.39
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(high ? 510 : name === 'fire' ? 1550 : 440, now)
  filter.frequency.exponentialRampToValueAtTime(high ? 3300 : 80, now + length)
  gain.gain.setValueAtTime(name === 'fire' ? 0.095 : 0.43, now)
  gain.gain.exponentialRampToValueAtTime(0.0002, now + length)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  source.start(now, 0, length)
}
function toggleSound() {
  try {
    if (!soundKit) {
      const ctx = new AudioContext()
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      soundKit = { ctx, buffer }
    }
    soundKit.ctx.resume().catch(() => {
      muted = true
      soundLabel()
    })
    muted = !muted
    sound('heal')
  } catch {
    muted = true
  }
  soundLabel()
}
function fit() {
  if (!run) return
  const w = field.clientWidth,
    h = field.clientHeight
  if (!w || !h) return
  const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(2900000 / (w * h)))
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const scale = Math.max(Math.min(w, h) / 620, Math.max(w, h) / 1280)
  resize(run, w / scale, h / scale)
  ocean.paint(run, reduced.matches)
}
function seed() {
  const query = new URL(location.href).searchParams.get('seed')
  return /^\d{1,10}$/.test(query) ? Number(query) : crypto.getRandomValues(new Uint32Array(1))[0]
}
function drop() {
  stick = null
  request = false
  keys.clear()
  $('#thumb').hidden = true
}
function reset() {
  if (modal.open) modal.close()
  category = ''
  drop()
  last = lag = 0
}
function start(retry = false) {
  reset()
  const same = retry && run
  run = begin(1000, 620, same ? run.seed : seed(), same ? run.calm : $('#calm').checked)
  intro.hidden = true
  area.hidden = false
  ocean.reset()
  fit()
  enter()
}
function backToPort() {
  reset()
  run = null
  ocean.reset()
  area.hidden = true
  intro.hidden = false
  showBest()
  $('[data-do=start]').focus({ preventScroll: true })
}
const stages = [
  t('初潮', 'First Tide'),
  t('夜翼', 'Night Wings'),
  t('暗礁', 'Red Reef'),
  t('风墙', 'Wild Water'),
  t('烛渊', 'The Abyss'),
]
function enter() {
  const s = run
  display = ''
  const msg = t('第 ' + s.stage + ' 波', 'Wave ' + s.stage) + '　' + stages[s.stage - 1]
  fieldText('#splash', msg)
  tell(msg + ' ' + tut)
  const small = isTouch.matches || field.clientWidth < 660
  const tip =
    s.stage === 1
      ? tut
      : s.stage === 2
        ? t('收集绿色晶体，修复船体。', 'Collect green drops to repair the hull.')
        : s.stage === 3
          ? t('看见宽红线时向侧面冲刺。', 'Dash sideways to evade a charge.')
          : s.stage === 4
            ? t('冲刺撞击敌船，造成三倍伤害。', 'Dash through foes to deal triple damage.')
            : t('留意环形弹幕。', 'Watch for rings of fire.')
  fieldText(
    '.hint',
    small
      ? [
          t('拖动移动 · 自动开火', 'Drag to steer · Auto-fire'),
          t('绿色晶体修船', 'Green drops heal'),
          t('避开红线', 'Evade red lines'),
          t('冲刺撞击敌船', 'Dash into foes'),
          t('冲刺穿过弹幕', 'Dash past volleys'),
        ][s.stage - 1]
      : tip,
  )
  $('.treasures').innerHTML = Object.entries(s.owned)
    .map(
      ([id, n]) =>
        `<span title="${relic[id][0]}"><span aria-hidden="true">${symbol(id, 21)}</span><span class="sr">${relic[id][0]}</span>${n > 1 ? n : ''}</span>`,
    )
    .join('')
  $('#hp').max = s.stats.maxHp
  hud()
  canvas.focus({ preventScroll: true })
}
function hud() {
  const p = run.pilot,
    s = run
  const boss = s.foes.find((e) => e.kind === 'leviathan')
  const key = [
    s.stats.hp,
    s.stats.shield,
    s.score,
    s.streak,
    s.foes.length + s.schedule.length,
    boss?.hp,
    Math.ceil(p.ready * 10),
  ].join()
  $('#splash').style.opacity = String(clamp((1.6 - s.clock) * 2, 0, 1))
  if (key === display) return
  display = key
  const num = s.schedule.length + s.foes.length
  fieldText('#wave', t('第 ' + s.stage + ' / 5 波', 'Wave ' + s.stage + ' / 5'))
  fieldText('#left', t('剩余 ' + num, num + ' left'))
  fieldText('#score', s.score.toLocaleString(en ? 'en' : 'zh'))
  fieldText('#chain', s.streak > 1 ? t(s.streak + ' 连击', s.streak + ' chain') : t('航行得分', 'Score'))
  fieldText('#health', s.stats.hp + ' / ' + s.stats.maxHp)
  fieldText('#shield', s.stats.shield ? '◇ × ' + s.stats.shield : '')
  $('#hp').value = s.stats.hp
  $('#enemy').hidden = !boss
  if (boss) {
    $('#boss').max = boss.maxHp
    $('#boss').value = boss.hp
  }
  $('.dash').setAttribute('aria-disabled', String(p.ready > 0))
  fieldText('.dash span', p.ready > 0 ? p.ready.toFixed(1) + ' s' : dash)
}

function dialog(type, over, title, body, actions = '') {
  drop()
  category = type
  modal.dataset.type = type
  modal.innerHTML = `<div class="label mono">${over}</div><h2 id="heading">${title}</h2>${body}<div class="actions">${actions}</div>`
  soundLabel()
  if (!modal.open) modal.showModal()
  $('button', modal)?.focus({ preventScroll: true })
}
function intermission() {
  const s = run
  const col = s.stage
  const cards = s.choices
    .map((id, i) => {
      const [name, hint] = relic[id]
      return `<button data-do="take" data-pick="${id}">${symbol(id, 40)}<div><b>${name}</b><span>${hint}</span></div><kbd>${i + 1}</kbd></button>`
    })
    .join('')
  dialog(
    'pick',
    t('已渡过第 ' + col + ' 波', 'Wave ' + col + ' cleared'),
    t('选一件船具', 'Choose an upgrade'),
    `<p>${t('船体将修复 8 点。下一波遇到「' + stages[col] + '」。', 'Repair 8 hull. Up next, ' + stages[col] + '.')}</p><div class="choices">${cards}</div>`,
  )
}
function select(i) {
  if (!run || category !== 'pick' || !choose(run, i)) return
  reset()
  sound('heal')
  ocean.reset()
  enter()
}
function finish() {
  const won = run.phase === 'won'
  const old = record(run)
  const title = won ? t('破晓归航', 'Dawn at last') : t('沉入夜海', 'Lost at sea')
  const stats = [
    [t('击退', 'Defeated'), run.kills + ' / 45'],
    [t('最长连击', 'Best chain'), run.record],
    [t('用时', 'Time'), Math.floor(run.age) + ' s'],
    [t('本机最高分', 'Local best'), Math.max(old, run.score).toLocaleString()],
  ]
  dialog(
    'end',
    won
      ? t('五波全部通过', 'Five tides cleared')
      : t('止步第 ' + run.stage + ' 波', 'Wave ' + run.stage + ' / 5'),
    title,
    `<div class="total">${run.score.toLocaleString()} <small>${t('分', 'points')}</small></div>
 <dl>${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${run.calm ? calmText + ' · ' : ''}${t('航线编号 ', 'Route ')}${run.seed}</p>`,
    play('retry', again) + play('port', t('回到港口', 'Title screen'), 'quiet'),
  )
}
function stop() {
  if (!run || category || run.phase !== 'sail') return
  dialog(
    'pause',
    t('第 ' + run.stage + ' 波 · 暂停', 'Paused · Wave ' + run.stage),
    t('停船片刻', 'At anchor'),
    `<p>${keyTip}</p><p>${tut} ${t('绿色晶体修复 3 点船体。', 'Green drops repair 3 hull.')}</p>
 <div class="details">${Object.entries(run.owned)
   .map(([id, num]) => `<b>${symbol(id, 20)}${relic[id][0]} ×${num}</b>`)
   .join('')}</div>`,
    play('resume', resume) +
      play('sound', '', 'sound') +
      play('retry', t('重新开始', 'Restart'), 'quiet') +
      play('port', t('回到港口', 'Title screen'), 'quiet'),
  )
}
function go() {
  if (!run || category !== 'pause') return
  reset()
  canvas.focus({ preventScroll: true })
}
function input() {
  const held = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0)
  let x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  let y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  if (!x && !y && stick) {
    if (stick.type === 'mouse') {
      x = (stick.x - run.pilot.x) / 27
      y = (stick.y - run.pilot.y) / 27
      if (Math.hypot(x, y) < 0.24) x = y = 0
    } else {
      x = (stick.x - stick.startX) / 36
      y = (stick.y - stick.startY) / 36
      if (Math.hypot(x, y) < 0.19) x = y = 0
    }
  }
  const dash = request
  request = false
  return { x, y, dash }
}
function frame(now) {
  if (run && !category && run.phase === 'sail' && !document.hidden) {
    if (last) lag += clamp((now - last) / 1000, 0, 0.125)
    last = now
    while (lag >= step && run.phase === 'sail') {
      tick(run, input())
      ocean.advance(run, reduced.matches)
      for (const e of run.events) sound(e.name)
      lag -= step
    }
    ocean.paint(run, reduced.matches, stick?.type === 'mouse' ? stick : null)
    hud()
    if (run.phase === 'pick') intermission()
    if (['lost', 'won'].includes(run.phase)) finish()
  }
  raf()
}
let scheduled = false
function raf() {
  if (!scheduled && run && !category) {
    scheduled = true
    requestAnimationFrame((now) => {
      scheduled = false
      frame(now)
    })
  }
}
// A second touch can have a pointerdown but no synthesized click.
$('.dash').addEventListener('pointerdown', (e) => {
  if (e.button === 0 && run && !category && run.pilot.ready <= 0) request = true
})
listen(root, (op, b, e) => {
  if (op === 'start') start()
  if (op === 'pause') stop()
  if (op === 'retry') start(true)
  if (op === 'resume') go()
  if (op === 'port') backToPort()
  if (op === 'take') select(b.dataset.pick)
  if (op === 'dash' && e.detail === 0 && run && !category) request = true
  if (op === 'sound') toggleSound()
  raf()
})
function pos(e) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.x) / rect.width) * run.width,
    y: ((e.clientY - rect.y) / rect.height) * run.height,
  }
}
canvas.addEventListener('pointerdown', (e) => {
  if (!run || category) return
  if (e.button === 2) {
    e.preventDefault()
    request = true
    return
  }
  if (e.button !== 0 || stick) return
  canvas.setPointerCapture(e.pointerId)
  const { x, y } = pos(e)
  stick = { x, y, startX: x, startY: y, id: e.pointerId, type: e.pointerType }
  if (e.pointerType !== 'mouse') {
    const thumb = $('#thumb')
    thumb.hidden = false
    thumb.style.left = (x / run.width) * 100 + '%'
    thumb.style.top = (y / run.height) * 100 + '%'
    $('#thumb i').style.transform = 'none'
  }
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick?.id) return
  Object.assign(stick, pos(e))
  if (stick.type !== 'mouse') {
    const x = stick.x - stick.startX,
      y = stick.y - stick.startY
    const scale = 23 / Math.max(37, Math.hypot(x, y))
    $('#thumb i').style.transform = `translate(${x * scale}px, ${y * scale}px)`
  }
})
for (const event of ['lostpointercapture', 'pointercancel', 'pointerup']) {
  canvas.addEventListener(event, (e) => {
    if (stick?.id !== e.pointerId) return
    stick = null
    $('#thumb').hidden = true
  })
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (!run) {
    if (e.code === 'Enter' && !e.repeat && e.target === document.body) {
      start()
      raf()
    }
    return
  }
  if (category === 'pick' && /^Digit[123]$/.test(e.code) && !e.repeat) {
    e.preventDefault()
    select(run.choices[Number(e.code.slice(-1)) - 1])
    raf()
    return
  }
  if (['Escape', 'KeyP'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) {
      if (category === 'pause') go()
      else stop()
      raf()
    }
    return
  }
  if (category) return
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.code)) {
    e.preventDefault()
    keys.add(e.code)
  }
  if (
    ['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code) &&
    !(e.code === 'Space' && e.target.closest?.('button'))
  ) {
    e.preventDefault()
    if (!e.repeat) request = true
  }
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
})
window.addEventListener('blur', stop)
window.addEventListener('pagehide', stop)
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  go()
  raf()
})
new ResizeObserver(fit).observe(field)
$('#calm').addEventListener('change', showBest)
poster($('#sky'))
showBest()
soundLabel()
