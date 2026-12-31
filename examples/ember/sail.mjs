import { draft, fan, steer, sweep, upgrade, wave } from './model.mjs'

export const step = 1 / 60
export const TAU = Math.PI * 2
export const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi)
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
const point = (p, a, d) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d })
const aim = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
const enemyTypes = {
  skiff: { r: 15, hp: 51, speed: 64, cycle: 1.95 },
  ray: { r: 19, hp: 76, speed: 84, cycle: 2.04 },
  ram: { r: 18, hp: 83, speed: 97, cycle: 2.7 },
  leviathan: { r: 56, hp: 1690, speed: 60, cycle: 1.92 },
}
export function begin(width, height, seed, calm = false) {
  const pilot = {
    x: width / 2,
    y: height * 0.56,
    r: 10,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    immune: 0,
    dashLeft: 0,
    ready: 0,
    reload: 0,
    flash: 0,
  }
  const run = {
    width,
    height,
    pilot,
    seed,
    calm,
    stage: 1,
    phase: 'sail',
    age: 0,
    score: 0,
    kills: 0,
    streak: 0,
    record: 0,
    shake: 0,
    shots: 0,
    hits: 0,
    dashes: 0,
    harvest: 0,
    serial: 0,
    stats: {
      hp: 80,
      maxHp: 80,
      power: 14,
      shots: 1,
      hz: 3.65,
      speed: 210,
      shield: calm ? 2 : 0,
      dash: 1.42,
      pierce: 0,
      slow: 0,
    },
    owned: {},
    choices: [],
    events: [],
  }
  launch(run)
  return run
}
function launch(s) {
  s.schedule = wave(s.stage)
  s.foes = []
  s.bolts = []
  s.sparks = []
  s.clock = 0
  s.phase = 'sail'
  s.pilot.immune = 0.6
  s.pilot.ready = 0
  s.pilot.dashLeft = 0
  s.pilot.reload = 0
  s.pilot.vx = s.pilot.vy = 0
  s.pilot.x = s.width / 2
  s.pilot.y = s.height * 0.56
  s.pilot.angle = -Math.PI / 2
  s.streak = 0
  s.chain = 0
}
export function choose(s, id) {
  if (s.phase !== 'pick' || !s.choices.includes(id)) return false
  s.stats = upgrade(s.stats, id)
  s.owned[id] = (s.owned[id] ?? 0) + 1
  s.stats.hp = Math.min(s.stats.hp + 8, s.stats.maxHp)
  s.stage++
  s.choices = []
  launch(s)
  return true
}
export function contain(s, p, pad) {
  p.x = clamp(p.x, p.r + pad, s.width - p.r - pad)
  p.y = clamp(p.y, p.r + pad, s.height - p.r - pad)
}
export function resize(s, w, h) {
  for (const obj of [s.pilot, ...s.foes, ...s.bolts, ...s.sparks]) {
    obj.x *= w / s.width
    obj.y *= h / s.height
    if (obj.aim) {
      obj.aim.x *= w / s.width
      obj.aim.y *= h / s.height
    }
  }
  s.width = w
  s.height = h
  contain(s, s.pilot, 5)
}
function spawn(s, { angle, kind }) {
  const boss = kind === 'leviathan'
  if (boss) angle = -Math.PI / 2
  const type = enemyTypes[kind]
  const p = s.pilot
  const hp = type.hp + (boss ? 0 : (s.stage - 1) * 4)
  let site
  for (let i = 0; i < 8; i++) {
    const x = Math.cos(angle),
      y = Math.sin(angle)
    const d = Math.min(
      Math.abs((s.width * 0.5 - 13 - type.r) / x),
      Math.abs((s.height * 0.5 - 13 - type.r) / y),
    )
    site = { x: s.width / 2 + x * d, y: s.height / 2 + y * d }
    if (
      dist(site, p) > Math.min(s.width, s.height) * 0.34 &&
      s.foes.every((e) => dist(e, site) >= e.r + type.r + 5)
    )
      break
    angle += TAU * 0.21213
  }
  s.foes.push({
    ...site,
    ...type,
    id: ++s.serial,
    kind,
    maxHp: hp,
    hp,
    age: 0,
    angle: aim(site, p),
    delay: boss ? 1.15 : 1.28,
    warning: 0,
    attack: 0,
    charge: 0,
    hurt: 0,
    slow: 0,
    side: s.serial % 2 ? 1 : -1,
  })
}
function event(s, name, p) {
  s.events.push({ name, x: p.x, y: p.y, angle: p.angle })
}
function hurt(s, value) {
  const p = s.pilot
  if (p.immune > 0 || p.dashLeft > 0 || s.stats.hp <= 0) return
  if (s.stats.shield > 0) {
    s.stats.shield--
    event(s, 'guard', p)
  } else {
    s.stats.hp = Math.max(0, s.stats.hp - Math.ceil(value * (s.calm ? 0.5 : 1)))
    s.streak = 0
    p.flash = 0.28
    s.shake = 0.16
    event(s, 'hit', p)
  }
  p.immune = s.calm ? 1.65 : 1.05
}
function damage(s, e, value) {
  if (e.hp <= 0) return
  e.hp -= value
  e.hurt = 0.094
  e.slow = s.stats.slow ? 0.92 : 0
  event(s, 'spark', e)
  if (e.hp > 0) return
  event(s, e.kind === 'leviathan' ? 'burst' : 'sink', e)
  s.kills++
  s.streak++
  s.chain = 3.7
  s.record = Math.max(s.record, s.streak)
  s.score += (e.kind === 'leviathan' ? 1500 : 100) + 10 * Math.min(12, s.streak - 1)
  s.sparks.push({ x: e.x, y: e.y, life: 6 })
}
function fire(s, from, target, n, width, v, bad = false) {
  const spread = fan(from, target, n, width, v)
  for (const velocity of spread) {
    s.bolts.push({
      x: from.x,
      y: from.y,
      vx: velocity.x,
      vy: velocity.y,
      r: bad ? 5 : 4,
      bad,
      life: bad ? 6 : 2.8,
    })
  }
  if (!bad) {
    s.shots += n
    event(s, 'fire', from)
  }
}
function move(s, input) {
  const p = s.pilot,
    stats = s.stats
  const tx = input.x || 0,
    ty = input.y || 0
  const mag = Math.hypot(tx, ty)
  if (mag > 0.01 && !p.dashLeft) p.angle = Math.atan2(ty, tx)
  if (input.dash && p.ready <= 0) {
    p.ready = stats.dash
    p.dashLeft = 0.183
    p.immune = Math.max(0.32, p.immune)
    s.dashes++
    event(s, 'dash', p)
  }
  const prev = { x: p.x, y: p.y }
  if (p.dashLeft > 0) {
    p.x += Math.cos(p.angle) * step * 790
    p.y += Math.sin(p.angle) * step * 790
    p.vx = p.vy = 0
  } else {
    const a = stats.speed / Math.max(1, mag)
    const drag = Math.exp(-step * 16.2)
    p.vx = p.vx * drag + tx * a * (1 - drag)
    p.vy = p.vy * drag + ty * a * (1 - drag)
    p.x += p.vx * step
    p.y += p.vy * step
  }
  contain(s, p, 7)
  for (const key of ['ready', 'flash', 'immune', 'reload']) p[key] = Math.max(0, p[key] - step)
  let nearest = null,
    range = Infinity
  for (const e of s.foes) {
    if (e.age < 0.42) continue
    if (p.dashLeft > 0 && e.lastDash !== s.dashes && sweep(prev, p, e, p.r + e.r + 14) != null) {
      e.lastDash = s.dashes
      damage(s, e, stats.power * 3)
    }
    const d = dist(p, e) - e.r
    if (e.hp > 0 && d < range) {
      nearest = e
      range = d
    }
  }
  if (nearest && p.reload <= 0 && p.dashLeft <= 0) {
    const d = range + nearest.r
    const target = {
      x: nearest.x + (nearest.dx ?? 0) * Math.min(0.5, d / 690),
      y: nearest.y + (nearest.dy ?? 0) * Math.min(0.5, d / 690),
    }
    fire(s, p, target, stats.shots, (stats.shots - 1) * 0.085, 670)
    p.reload = 1 / stats.hz
  }
  p.dashLeft = Math.max(0, p.dashLeft - step)
}
function prepare(s, e) {
  const boss = e.kind === 'leviathan',
    ray = e.kind === 'ray'
  const rage = boss && e.hp < e.maxHp * 0.45
  e.attack++
  e.pattern =
    e.kind === 'ram' || (boss && e.attack % 3 === 0) ? 'rush' : boss && e.attack % 3 === 2 ? 'circle' : 'shot'
  e.angle = aim(e, s.pilot)
  e.aim = point(e, e.angle, Math.max(s.width, s.height) * 2)
  e.windup = e.pattern === 'rush' ? 0.92 : boss ? 0.83 : ray ? 0.76 : 0.65
  e.warning = e.windup
  e.count = e.pattern === 'circle' ? (rage ? 30 : 21) : boss ? (rage ? 9 : 7) : ray ? 5 : s.stage > 2 ? 2 : 1
  e.spread = e.pattern === 'circle' ? (TAU * (e.count - 1)) / e.count : boss ? 1.58 : ray ? 0.98 : 0.28
}
function enemy(s, e) {
  const p = s.pilot
  const boss = e.kind === 'leviathan'
  const before = { x: e.x, y: e.y }
  const scale = (e.slow > 0 ? 1 - s.stats.slow : 1) * (s.calm ? 0.78 : 1)
  const dt = step * scale
  e.age += step
  e.hurt = Math.max(0, e.hurt - step)
  e.slow = Math.max(0, e.slow - step)
  if (e.age < 0.5) return
  if (e.charge > 0) {
    e.charge = Math.max(0, e.charge - dt)
    Object.assign(e, steer(e, e.aim, boss ? 535 : 466, dt))
    contain(s, e, 4)
  } else if (e.warning > 0) {
    e.warning = Math.max(0, e.warning - step)
    if (!e.warning) {
      if (e.pattern === 'rush') {
        e.charge = boss ? 0.83 : 0.73
        event(s, 'rush', e)
      } else {
        const speed = (boss ? 252 : 190 + s.stage * 12) * (s.calm ? 0.72 : 1)
        fire(s, e, e.aim, e.count, e.spread, speed, true)
        event(s, 'volley', e)
      }
      e.delay = e.cycle * (boss && e.hp < e.maxHp * 0.45 ? 0.55 : 0.82)
    }
  } else {
    e.angle = aim(e, p)
    const desired = boss ? 246 : e.kind === 'ray' ? 188 : e.kind === 'ram' ? 105 : 166
    const distance = dist(e, p)
    const course =
      e.angle + e.side * (distance > desired * 1.24 ? 0.18 : distance < desired * 0.8 ? 2.59 : 1.32)
    const dest = point(e, course, 130)
    Object.assign(e, steer(e, dest, e.speed, dt))
    for (const other of s.foes) {
      if (other === e || other.age < 0.49 || other.hp <= 0 || boss) continue
      const overlap = other.r + e.r + 7 - dist(e, other)
      if (overlap > 0) {
        const next = point(e, aim(other, e), Math.min(overlap, dt * 102))
        e.x = next.x
        e.y = next.y
      }
    }
    contain(s, e, 5)
    e.delay -= dt
    if (e.delay <= 0) prepare(s, e)
  }
  e.dx = (e.x - before.x) / step
  e.dy = (e.y - before.y) / step
  if (sweep(before, e, p, p.r + e.r) != null) hurt(s, e.charge > 0 ? 22 : 16)
}
function bolt(s, b) {
  const prev = { x: b.x, y: b.y }
  b.x += b.vx * step
  b.y += b.vy * step
  b.life -= step
  if (b.bad) {
    const p = s.pilot
    if (sweep(prev, b, p, b.r + p.r + (p.dashLeft > 0 ? 16 : 0)) != null) {
      hurt(s, 15)
      b.life = 0
    }
  } else {
    let match,
      t = 2
    for (const e of s.foes) {
      if (e.age < 0.42 || e.hp <= 0) continue
      const hit = sweep(prev, b, e, e.r + b.r)
      if (hit != null && hit < t) {
        match = e
        t = hit
      }
    }
    if (match) {
      damage(s, match, s.stats.power)
      s.hits++
      b.life = 0
    }
  }
  return b.life > 0 && b.x >= -12 && b.x <= s.width + 12 && b.y >= -12 && b.y <= s.height + 12
}
function harvest(s, item) {
  const d = dist(item, s.pilot)
  item.life -= step
  if (d < 30) {
    s.stats.hp = Math.min(s.stats.maxHp, s.stats.hp + 3)
    s.score += 30
    s.harvest++
    event(s, 'heal', s.pilot)
    return false
  }
  if (d < 109) Object.assign(item, steer(item, s.pilot, 299, step))
  return item.life > 0
}
export function tick(s, input = {}) {
  if (s.phase !== 'sail') return
  s.events.length = 0
  s.age += step
  s.clock += step
  s.shake = Math.max(0, s.shake - step)
  s.chain -= step
  if (s.chain <= 0) s.streak = 0
  while (s.schedule.length && s.schedule[0].at <= s.clock) spawn(s, s.schedule.shift())
  move(s, input)
  for (const e of s.foes) if (e.hp > 0) enemy(s, e)
  s.bolts = s.bolts.filter((b) => bolt(s, b))
  s.foes = s.foes.filter((e) => e.hp > 0)
  if (s.stats.hp <= 0) {
    s.phase = 'lost'
    event(s, 'sink', s.pilot)
    return
  }
  s.sparks = s.sparks.filter((item) => harvest(s, item))
  if (!s.schedule.length && !s.foes.length) {
    s.phase = s.stage === 5 ? 'won' : 'pick'
    if (s.phase === 'pick') s.choices = draft(s.seed, s.stage, s.owned)
    event(s, 'clear', s.pilot)
  }
}
