export function sweep(a, b, c, r) {
  if (![a.x, a.y, b.x, b.y, c.x, c.y, r].every(Number.isFinite) || r < 0) {
    throw new RangeError('Expected finite coordinates and a nonnegative radius')
  }
  const originalRadius = r
  let dx = b.x - a.x,
    dy = b.y - a.y
  let cx = c.x - a.x,
    cy = c.y - a.y
  let scale = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(cx), Math.abs(cy), r)
  if (scale === Infinity) {
    // Halve before subtracting if a finite coordinate difference overflowed.
    dx = b.x / 2 - a.x / 2
    dy = b.y / 2 - a.y / 2
    cx = c.x / 2 - a.x / 2
    cy = c.y / 2 - a.y / 2
    r /= 2
    scale = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(cx), Math.abs(cy), r)
  }
  // Keep the products below away from overflow and underflow at extreme scales.
  if (scale > 1e150 || (scale > 0 && scale < 1e-150)) {
    dx /= scale
    dy /= scale
    cx /= scale
    cy /= scale
    r /= scale
  }
  const distance = Math.hypot(cx, cy)
  if (distance <= r) return 0
  const length = Math.hypot(dx, dy)
  if (length === 0) return null
  const along = (cx * dx + cy * dy) / length
  if (along <= 0) return null
  const perpendicular = Math.abs(cx * dy - cy * dx) / length
  if (perpendicular > r) return null
  const halfChord = Math.sqrt((r - perpendicular) * (r + perpendicular))
  const entry =
    halfChord > along / 2 ? ((distance - r) * (distance + r)) / (along + halfChord) : along - halfChord
  const t = entry / length
  if (t <= 1) return t
  // The projection and division can round an endpoint hit just above 1.
  return Math.hypot(b.x - c.x, b.y - c.y) <= originalRadius ? 1 : null
}
export function steer(pos, target, speed, dt) {
  if (![pos.x, pos.y, target.x, target.y, speed, dt].every(Number.isFinite) || speed < 0 || dt < 0) {
    throw new RangeError('Expected finite coordinates, speed and time, with nonnegative speed and time')
  }
  let dx = target.x - pos.x,
    dy = target.y - pos.y
  let distance = Math.hypot(dx, dy)
  let travel = speed * dt
  if (distance === Infinity) {
    dx = target.x / 2 - pos.x / 2
    dy = target.y / 2 - pos.y / 2
    distance = Math.hypot(dx, dy)
    travel = speed >= dt ? (speed / 2) * dt : speed * (dt / 2)
    if (travel >= distance) return { x: target.x, y: target.y }
    const t = travel / distance
    return { x: (1 - t) * pos.x + t * target.x, y: (1 - t) * pos.y + t * target.y }
  }
  if (travel >= distance) return { x: target.x, y: target.y }
  return { x: pos.x + (dx / distance) * travel, y: pos.y + (dy / distance) * travel }
}
export function fan(origin, target, n, spread, speed) {
  if (!Number.isInteger(n) || n < 1 || n > 64) throw new RangeError('Expected 1 to 64 shots')
  if (
    ![origin.x, origin.y, target.x, target.y, spread, speed].every(Number.isFinite) ||
    spread < 0 ||
    speed < 0
  ) {
    throw new RangeError('Expected finite coordinates and nonnegative spread and speed')
  }
  let dx = target.x - origin.x,
    dy = target.y - origin.y
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    dx = target.x / 2 - origin.x / 2
    dy = target.y / 2 - origin.y / 2
  }
  const aim = dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx)
  const shots = []
  for (let i = 0; i < n; i++) {
    const offset = n === 1 ? 0 : ((i - (n - 1) / 2) / (n - 1)) * spread
    const angle = aim + offset
    shots.push({ x: speed * Math.cos(angle), y: speed * Math.sin(angle) })
  }
  return shots
}
export function wave(stage) {
  if (!Number.isInteger(stage) || stage < 1 || stage > 5) throw new RangeError('Expected stage 1 to 5')
  const count = stage === 5 ? 7 : 3 * stage + 2
  const kinds = ['skiff', 'ray', 'ram']
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  const spawns = []
  for (let i = 0; i < count; i++) {
    const kind = stage === 5 && i === 0 ? 'leviathan' : kinds[i % Math.min(stage, 3)]
    spawns.push({ at: i * 0.75, kind, angle: ((stage - 1 + i) * goldenAngle) % (2 * Math.PI) })
  }
  return spawns
}
export function draft(seed, stage, owned) {
  if (!Number.isInteger(seed)) throw new RangeError('Expected an integer seed')
  if (!Number.isInteger(stage)) throw new RangeError('Expected an integer stage')
  const eligible = ['ember', 'split', 'tide', 'ward', 'pulse', 'wake', 'surge', 'chill'].filter(
    (id) => !Object.hasOwn(owned, id) || !(owned[id] >= 3),
  )
  if (eligible.length <= 3) return eligible
  // Fold both words of the seed into a local, stage-specific 32-bit state.
  let state =
    (seed | 0) ^ Math.imul(Math.floor(seed / 0x100000000), 0x85ebca6b) ^ Math.imul(stage, 0x9e3779b9)
  for (let i = 0; i < 3; i++) {
    state = (state + 0x9e3779b9) | 0
    let bits = state
    bits = Math.imul(bits ^ (bits >>> 16), 0x21f0aaad)
    bits = Math.imul(bits ^ (bits >>> 15), 0x735a2d97)
    const j = i + (((bits ^ (bits >>> 15)) >>> 0) % (eligible.length - i))
    ;[eligible[i], eligible[j]] = [eligible[j], eligible[i]]
  }
  return eligible.slice(0, 3)
}
export function upgrade(stats, id) {
  const next = { ...stats }
  switch (id) {
    case 'ember':
      next.power += 5
      break
    case 'split':
      next.shots = Math.min(5, next.shots + 1)
      break
    case 'tide':
      next.maxHp += 16
      next.hp = Math.min(next.maxHp, next.hp + 24)
      break
    case 'ward':
      next.shield += 1
      break
    case 'pulse':
      next.hz *= 1.2
      break
    case 'wake':
      next.dash = Math.max(0.38, next.dash * 0.8)
      break
    case 'surge':
      next.speed += 20
      break
    case 'chill':
      next.slow = Math.min(0.65, next.slow + 0.15)
      break
    default:
      throw new RangeError('Unknown upgrade')
  }
  return next
}
