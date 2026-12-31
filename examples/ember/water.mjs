import { TAU, clamp } from './sail.mjs'

const ink = '#041723',
  dark = '#06121e',
  aqua = '#60f4ed',
  mint = '#95ffbf',
  fire = '#ff5730',
  sun = '#ffd06e',
  white = '#fffae1',
  red = '#ff5b60'
const cache = new Map()
function path(c, str, fill, edge = '', w = 1) {
  let p = cache.get(str)
  if (!p) {
    p = new Path2D(str)
    cache.set(str, p)
  }
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = w
    c.stroke(p)
  }
}
function disc(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
function ring(c, x, y, r, color, w = 1, a = TAU) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.arc(x, y, r, -Math.PI * 0.5, a - Math.PI * 0.5)
  c.stroke()
}
function stroke(c, x, y, tx, ty, color, w = 1) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(tx, ty)
  c.stroke()
}
function light(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  disc(c, x, y, r, g)
}
function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i)
}
const flip = (c, paint) => {
  c.save()
  paint()
  c.scale(1, -1)
  paint()
  c.restore()
}
function pilot(c, s, t) {
  const p = s.pilot
  c.save()
  c.translate(p.x, p.y)
  light(c, 0, 0, p.dashLeft ? 83 : 48, p.flash ? '#ff4325cf' : '#12d6b85a')
  const flash = p.immune > 0
  if (flash || s.stats.shield)
    ring(c, 0, 0, 26 + 1.8 * Math.cos(13 * t), p.flash ? red : aqua, flash ? 2.3 : 1)
  if (s.stats.shield) {
    repeat(s.stats.shield, (i) =>
      disc(
        c,
        26 * Math.cos(2 * t + (i * TAU) / s.stats.shield),
        26 * Math.sin(2 * t + (i * TAU) / s.stats.shield),
        4,
        white,
      ),
    )
  }
  if (p.ready > 0) ring(c, 0, 0, 30, '#ffd673', 2, TAU * (1 - p.ready / s.stats.dash))
  c.rotate(p.angle)
  if (p.dashLeft) {
    path(c, 'M27 0 Q17 -27 -89 -6 L-148 0 L-100 7 Q20 23 27 0', aqua)
  }
  const speed = Math.hypot(p.vx, p.vy) / s.stats.speed
  c.save()
  c.scale(1 + speed * 0.7, 1)
  flip(c, () => {
    path(c, 'M21 0Q4 -15 -28 -18L-9 -12L-27 -10L-17 -8L-42 -5L-21 -4L-32 0H22Z', '#5ce2eb68')
    path(c, 'M21 0 Q1 -15 -26 -16 Q-3 -14 7 -3Z', white)
  })
  c.restore()
  path(c, 'M-18 -10Q9 -15 25 0Q10 15 -18 10L-15 0Z', dark, white, 1.6)
  path(c, 'M-14 -6L1 -9L18 0L1 9L-14 6Z', '#8c3426', sun, 1.3)
  path(c, 'M10 0Q6 -14 -5 -16 Q-14 -12 -9 0Z', fire, sun, 1.1)
  path(c, 'M10 0Q17 8 -4 15Q-14 9 -9 0Z', '#ff9828', white, 1.2)
  path(c, 'M-5 6L3 6L-1 11Z', white)
  stroke(c, 20, 0, -21, 0, white, 1.5)
  const flutter = Math.sin(t * 8) * 3
  c.beginPath()
  c.moveTo(-3, 0)
  c.quadraticCurveTo(-17, -7, -26, flutter)
  c.quadraticCurveTo(-32, flutter + 4, -40, -1)
  c.lineTo(-36, 3)
  c.quadraticCurveTo(-29, flutter + 7, -22, flutter + 2)
  c.lineTo(-4, 4)
  c.fillStyle = fire
  c.fill()
  disc(c, -2, 0, 3.5, sun)
  disc(c, -2, 0, 2.1, white)
  c.restore()
}
function foe(c, e, t) {
  c.save()
  c.translate(e.x, e.y)
  const r = e.r
  const boss = e.kind === 'leviathan'
  if (e.age < 0.5) {
    const k = e.age / 0.5
    ring(c, 0, 0, (2.15 - k) * r, '#ff8f7c', 1.5)
    c.globalAlpha = 0.2 + k * 0.8
    c.scale(0.47 + 0.53 * k, 0.47 + 0.53 * k)
  }
  c.rotate(e.angle)
  if (e.warning) light(c, r * 0.83, 0, r * 1.95, '#f9592877')
  if (e.charge) path(c, 'M3 -15L-74 -2L-64 2L-108 12L3 14Z', '#ff5c4675')
  light(c, 0, 3, r * 1.65, '#031a22de')
  if (boss) {
    // Paired fins bend about the spine as the animal swims.
    const turn = Math.sin(t * 3.8) * 0.095
    flip(c, () => {
      c.save()
      c.rotate(turn)
      path(
        c,
        'M25 -32 Q-12 -88 -74 -92 Q-39 -72 -57 -65L-48 -59L-79 -50L-46 -38L-17 -24Z',
        '#103448',
        '#61b6be',
        2,
      )
      path(c, 'M12 -33L-37 -72L-11 -46L-43 -51L-27 -33Z', '#2b7282')
      path(c, 'M18 -32L-23 -64L-30 -62L-56 -81L-28 -57L-21 -60Z', fire)
      c.restore()
      path(
        c,
        'M60 0Q55 -36 -17 -62L-11 -56L-43 -57L-37 -52L-68 -50L-57 -44L-95 -34L-60 -19L-111 -3L-74 1Z',
        dark,
        '#44768b',
        2,
      )
      path(c, 'M34 -31Q-6 -61 -60 -48L-31 -43L-47 -37L-1 -26Z', '#20576b')
      path(c, 'M55 -4Q71 -43 32 -72Q49 -42 25 -25Z', '#572525', '#ffb451', 1.8)
      path(c, 'M56 -16L50 -40L48 -29L34 -51L40 -28Z', fire)
      path(c, 'M-90 -27L-46 -31L-27 -24L-49 -13Z', '#1d495d')
      path(c, 'M-65 -18L-43 -36L-35 -28L-16 -43L-12 -41L-35 -24L-45 -32Z', red)
      for (let i = 0; i < 4; i++) {
        c.save()
        c.translate(-8 - i * 13, 1)
        path(c, 'M0 -36Q-4 -33 -12 -16L-3 -19L-9 -2L4 -18L-7 -17Z', i % 2 ? fire : '#932632')
        c.restore()
      }
      light(c, 19, -22, 23, '#ff3403de')
      path(c, 'M3 -30Q25 -30 34 -12Q19 -11 3 -30Z', fire)
      path(c, 'M9 -27Q22 -26 30 -15L20 -17Z', sun)
      disc(c, 22, -20, 2.7, white)
      path(c, 'M51 -7L42 -26L39 -14L20 -8Z', '#1a4e60')
    })
    path(c, 'M-9 0L10 -12L51 0L10 12Z', '#194154')
    path(c, 'M-3 0L10 -6L24 0L10 6Z', fire)
  } else if (e.kind === 'ram') {
    path(c, 'M25 0L11 -16L-21 -13L-9 -6L-21 0L-10 6L-21 13L12 16Z', '#692442', '#fd8492', 1.7)
    path(c, 'M26 0L8 -8L-1 0L8 8Z', fire)
    path(c, 'M4 -10L-6 -11L-13 0L-5 12L3 10L-5 0Z', ink)
    path(c, 'M-18 0L-26 -9L-24 0L-26 9Z', red)
    disc(c, 10, 0, 3.6, white)
  } else if (e.kind === 'ray') {
    flip(c, () => {
      c.save()
      c.rotate(Math.sin(t * 5 + e.id) * 0.11)
      path(c, 'M17 0Q20 -17 -15 -29L-10 -13L-20 -12L-7 0Z', '#341e50', '#df89ea', 1.6)
      path(c, 'M12 0L-8 -20L-3 -2Z', '#a959a9')
      c.restore()
    })
    path(c, 'M18 0L1 -9L-32 0L1 9Z', dark, '#ec87c8', 1.2)
    disc(c, 4, 0, 5, '#d4487b')
    disc(c, 6, 0, 2.5, white)
  } else {
    path(c, 'M17 0L0 -14L-9 -13L-18 -4L-12 0L-18 4L-9 13L1 14Z', '#431d3b', '#ff7b71', 1.7)
    path(c, 'M15 0L-5 -10L-12 -4L-6 0L-12 4L-5 10Z', dark)
    flip(c, () => path(c, 'M-9 -9L-16 -17L6 -10L-1 -4Z', '#d43a3f'))
    disc(c, 3, 0, 6, fire)
    disc(c, 4, 0, 3, white)
  }
  if (e.hurt > 0) disc(c, 0, 0, e.r, '#fffcda99')
  c.restore()
  if (!boss && e.hp < e.maxHp) {
    stroke(c, e.x - 13, e.y - r - 8, e.x + 13, e.y - r - 8, ink, 4)
    stroke(
      c,
      e.x - 13,
      e.y - r - 8,
      e.x - 13 + (26 * e.hp) / e.maxHp,
      e.y - r - 8,
      e.slow ? aqua : '#ff8479',
      2,
    )
  }
}
function warn(c, e) {
  if (e.warning <= 0) return
  const f = 1 - e.warning / e.windup
  const rush = e.pattern === 'rush'
  c.save()
  c.translate(e.x, e.y)
  ring(c, 0, 0, e.r + 6, '#ff6149', 2.5, TAU * f)
  c.rotate(e.angle)
  if (rush) {
    const w = e.r + 2
    const dist = e.kind === 'leviathan' ? 447 : 345
    c.fillStyle = '#fc442335'
    c.fillRect(0, -w, dist, w * 2)
    flip(c, () => stroke(c, 0, w, dist, w, '#ff8763', 1.5))
    for (let x = 35 + f * 42; x < dist; x += 43) {
      stroke(c, x, -8, x + 9, 0, '#ffc191', 2)
      stroke(c, x, 8, x + 9, 0, '#ffc191', 2)
    }
  } else {
    const circle = e.pattern === 'circle'
    const length = circle ? 174 : 342
    const da = e.count === 1 ? 0 : e.spread / (e.count - 1)
    if (da) c.rotate(-e.spread * 0.5)
    c.setLineDash([5, 6])
    for (let i = 0; i < e.count; i++) {
      stroke(c, e.r, 0, length, 0, '#ff906c90', 1.4)
      stroke(c, e.r, 0, e.r + 96 * f, 0, '#ff7963', 2.3)
      c.rotate(da)
    }
  }
  c.restore()
}

export function painter(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  let ground,
    fx = [],
    ripples = [],
    phase = -1
  function background(s) {
    const { width: w, height: h } = s
    ground = document.createElement('canvas')
    ground.width = canvas.width
    ground.height = canvas.height
    const g = ground.getContext('2d')
    g.scale(ground.width / w, ground.height / h)
    const grad = g.createLinearGradient(0, 0, w * 0.5, h)
    grad.addColorStop(0, '#061729')
    grad.addColorStop(0.45, s.stage === 5 ? '#122538' : '#073945')
    grad.addColorStop(1, '#051424')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    light(g, w * 0.44, h * 0.43, h * 0.86, s.stage === 5 ? '#5e27596b' : '#007c8a55')
    let seed = 5042
    const rand = (n = 1) => ((seed = (Math.imul(seed, 16807) + 17) >>> 0) / 4294967296) * n
    repeat(18, (i) => {
      const x = rand(w),
        y = rand(h)
      const r = 60 + rand(240)
      g.save()
      g.translate(x, y)
      g.rotate(i * 0.47)
      g.scale(1, 0.52)
      for (let j = 0; j < 22; j++) {
        g.beginPath()
        g.strokeStyle = j % 4 ? '#55e0f10a' : '#020c1d24'
        g.lineWidth = j % 4 ? 0.8 : 5
        g.arc(0, 0, r + j * 4, 0, 0.46 + rand(0.66))
        g.stroke()
      }
      g.restore()
    })
    // Faint navigation marks under the surface
    g.save()
    g.translate(w / 2, h / 2)
    const radius = Math.min(w, h) * 0.42
    ring(g, 0, 0, radius, '#b2dbbc23')
    ring(g, 0, 0, radius - 4, '#b2dbbc12')
    ring(g, 0, 0, radius * 0.62, '#b2dbbc1a')
    repeat(144, (i) => {
      g.rotate(TAU / 144)
      stroke(g, 0, -radius + 4, 0, -radius + (i % 6 ? 8 : 16), '#c3f3ce2f')
      if (i % 18 === 17) path(g, 'M-13 -13L0 -128L13 -13L0 -29Z', '#a2daa710')
    })
    g.restore()
    repeat(4200, () => {
      const x = rand(w),
        y = rand(h)
      const fade = rand(1)
      stroke(
        g,
        x,
        y,
        x + rand(1) ** 4 * 17 + 0.4,
        y - rand(1.5),
        fade < 0.92 ? '#b9fff411' : '#cce7d536',
        rand(1.3) + 0.25,
      )
    })
    const under = g.createRadialGradient(
      w * 0.5,
      h * 0.5,
      h * 0.28,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.56,
    )
    under.addColorStop(0, '#030d1900')
    under.addColorStop(1, '#0208198f')
    g.fillStyle = under
    g.fillRect(0, 0, w, h)
    phase = s.stage
  }
  function reset() {
    fx = []
    ripples = []
    ground = null
  }
  function burst(x, y, n, shade, v) {
    for (let i = 0; i < n && fx.length < 420; i++) {
      const a = Math.random() * TAU,
        r = Math.random() ** 0.52 * v
      const end = 0.2 + Math.random() * 0.48
      fx.push({
        x,
        y,
        vx: r * Math.cos(a),
        vy: r * Math.sin(a),
        r: 1 + Math.random() * 2.3,
        color: i % 4 ? shade : white,
        life: end,
        end,
      })
    }
  }
  function advance(s, quiet) {
    const p = s.pilot
    for (const e of s.events) {
      if (e.name === 'fire') continue
      const kind = e.name
      const tint =
        kind === 'heal'
          ? mint
          : ['dash', 'guard', 'clear'].includes(kind)
            ? aqua
            : kind === 'spark'
              ? sun
              : fire
      if (!quiet)
        burst(e.x, e.y, kind === 'spark' ? 5 : kind === 'burst' ? 85 : 21, tint, kind === 'spark' ? 108 : 248)
      if (kind !== 'spark') ripples.push({ x: e.x, y: e.y, size: 6, life: 1, color: tint })
    }
    if (!quiet && (p.dashLeft || Math.hypot(p.vx, p.vy) > 30)) {
      for (const side of [-1, 1]) {
        const a = p.angle + side * 2.65
        fx.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 30,
          vy: Math.sin(a) * 30,
          r: Math.random() * 2 + 1,
          color: p.dashLeft ? sun : '#73dacc',
          life: 0.55,
          end: 0.55,
        })
      }
    }
    for (const pt of fx) {
      pt.x += pt.vx / 60
      pt.y += pt.vy / 60
      pt.vx *= 0.952
      pt.vy *= 0.952
      pt.life -= 1 / 60
    }
    fx = fx.filter((v) => v.life > 0)
    for (const r of ripples) {
      r.life -= 0.033
      r.size += 1.54
    }
    ripples = ripples.filter((v) => v.life > 0)
  }
  function paint(s, quiet, target) {
    const t = s.age,
      w = s.width,
      h = s.height
    if (!ground || ground.width !== canvas.width || ground.height !== canvas.height || phase !== s.stage)
      background(s)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(ground, 0, 0)
    c.scale(canvas.width / w, canvas.height / h)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (!quiet && s.shake > 0) c.translate(s.shake * 20 * Math.cos(t * 170), s.shake * 20 * Math.sin(t * 160))
    if (!quiet) {
      repeat(137, (i) => {
        const speed = (i % 7) * 1.9 + 6
        const x = (i * 173 + t * speed) % w
        const y = (i * 115.7 + Math.sin(i + t) * 6) % h
        c.globalAlpha = 0.12 + 0.08 * Math.cos(t * speed * 0.3 + i)
        stroke(c, x, y, x + speed * 0.65, y - 1, '#9dfbff', 1)
      })
      c.globalAlpha = 1
    }
    if (target) {
      ring(c, target.x, target.y, 13, '#bffde8aa', 1.7)
      disc(c, target.x, target.y, 2, aqua)
    }
    for (const e of s.foes) warn(c, e)
    for (const pt of s.sparks) {
      c.save()
      c.translate(pt.x, pt.y)
      if (pt.life < 1.8) c.globalAlpha = 0.72 + 0.26 * Math.sin(10 * t)
      light(c, 0, 0, 20, '#36ff8b64')
      path(c, 'M0 -9L7 0L0 9L-7 0Z', '#0e8c60', mint, 1.4)
      stroke(c, -3, 0, 3, 0, white, 1.8)
      stroke(c, 0, -3, 0, 3, white, 1.8)
      c.restore()
    }
    for (const r of ripples) {
      c.globalAlpha = r.life
      ring(c, r.x, r.y, r.size, r.color, 1.7)
    }
    for (const pt of fx) {
      c.globalAlpha = pt.life / pt.end
      disc(c, pt.x, pt.y, pt.r, pt.color)
    }
    c.globalAlpha = 1
    for (const e of s.foes) foe(c, e, t)
    if (s.phase !== 'lost') pilot(c, s, t)
    for (const b of s.bolts) {
      const x = b.x,
        y = b.y
      if (b.bad) {
        stroke(c, x, y, x - b.vx * 0.068, y - b.vy * 0.068, '#ff492979', 6)
        disc(c, x, y, b.r + 2, '#77091d')
        disc(c, x, y, b.r + 1, '#ff3c33')
        disc(c, x, y, 3, '#fff1a4')
      } else {
        stroke(c, x, y, x - b.vx * 0.038, y - b.vy * 0.038, '#5fffed96', 4.6)
        stroke(c, x, y, x - b.vx * 0.017, y - b.vy * 0.017, white, 3)
        disc(c, x, y, 3.5, white)
      }
    }
    if (s.pilot.flash > 0) {
      c.globalAlpha = s.pilot.flash * 2.1
      c.lineWidth = 9
      c.strokeStyle = '#ff7656'
      c.strokeRect(0, 0, w, h)
      c.globalAlpha = 1
    }
  }
  return { paint, advance, reset }
}
