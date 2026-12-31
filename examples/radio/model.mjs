function requireFinite(value) {
  if (!Number.isFinite(value)) throw new TypeError('Expected a finite number')
}

function requirePositive(value) {
  requireFinite(value)
  if (value <= 0) throw new RangeError('Expected a positive number')
}

function requireTarget(target) {
  if (!Array.isArray(target) || target.length !== 3) {
    throw new TypeError('Expected a three-coordinate target')
  }
  for (let i = 0; i < 3; i++) requireFinite(target[i])
}

// FM frequency in MHz; the dial reads tenths and returns radians.
export function dial(value) {
  requireFinite(value)
  const clamped = Math.min(108, Math.max(87.5, value))
  const lower = Math.floor(clamped * 10)
  const tenths = clamped >= (lower + 0.5) / 10 ? lower + 1 : lower
  const degrees = ((tenths - 875) / 205) * 270 - 135
  return { channel: tenths / 10, angle: degrees * (Math.PI / 180) }
}
// Additional displacement in millimeters, in Y-up space with +Z forward.
export function separate(part, amount) {
  requireFinite(amount)
  let offset
  switch (part) {
    case 'shell':
      offset = [0, 0, -105]
      break
    case 'board':
      offset = [0, 0, -43]
      break
    case 'driver':
      offset = [-8, 0, 4]
      break
    case 'face':
      offset = [0, 0, 53]
      break
    case 'grille':
      offset = [-14, 0, 96]
      break
    case 'dial':
      offset = [12, 0, 122]
      break
    case 'strap':
      offset = [26, 0, -78]
      break
    default:
      throw new RangeError('Unknown radio part')
  }
  const t = Math.min(1, Math.max(0, amount))
  const eased = t * t * (3 - 2 * t)
  return eased === 0 ? [0, 0, 0] : offset.map((component) => component * eased)
}
// Angles are radians; zero azimuth faces +Z and positive elevation raises Y.
// Distance, target, and camera position use the same length unit.
export function orbit(azimuth, elevation, distance, target) {
  requireFinite(azimuth)
  requireFinite(elevation)
  requirePositive(distance)
  requireTarget(target)
  const pitch = Math.min(1.4, Math.max(-1.4, elevation))
  const horizontal = distance * Math.cos(pitch)
  return [
    target[0] + horizontal * Math.sin(azimuth),
    target[1] + distance * Math.sin(pitch),
    target[2] + horizontal * Math.cos(azimuth),
  ]
}
// Centered perspective camera, ignoring clipping planes. At minimum fit,
// the limiting frustum side is tangent to the padded sphere.
// fovDegrees is vertical; the result uses the same length unit as radius.
export function fit(radius, fovDegrees, aspect, padding = 1.15) {
  requirePositive(radius)
  requirePositive(aspect)
  requireFinite(fovDegrees)
  requireFinite(padding)
  if (fovDegrees <= 0 || fovDegrees >= 180 || padding < 1) {
    throw new RangeError('Expected a vertical FOV in (0, 180) and padding >= 1')
  }
  const verticalHalf = fovDegrees * (Math.PI / 360)
  const limitingHalf = aspect < 1 ? Math.atan(aspect * Math.tan(verticalHalf)) : verticalHalf
  return (radius / Math.sin(limitingHalf)) * padding
}
function requireView(view) {
  if (view === null || typeof view !== 'object') {
    throw new TypeError('Expected a view object')
  }
  requireFinite(view.yaw)
  requireFinite(view.pitch)
  requirePositive(view.distance)
  requireFinite(view.open)
  requireTarget(view.target)
}

function interpolate(from, to, factor) {
  if (factor === 0) return from
  if (factor === 1) return to
  // Avoid overflowing the difference between opposite-signed finite values.
  return from < 0 !== to < 0 ? from * (1 - factor) + to * factor : from + (to - from) * factor
}

// Time is in seconds, rate in inverse seconds, and yaw/pitch in radians.
// Yaw follows the shortest arc while keeping the current unwrapped frame.
export function glide(current, goal, seconds, rate = 9) {
  requireView(current)
  requireView(goal)
  requireFinite(seconds)
  requirePositive(rate)
  if (seconds < 0) throw new RangeError('Expected nonnegative seconds')

  const factor = -Math.expm1(-rate * seconds)
  const turn = 2 * Math.PI
  const difference = goal.yaw - current.yaw
  let arc = Number.isFinite(difference)
    ? difference % turn
    : ((goal.yaw % turn) - (current.yaw % turn)) % turn
  if (arc > Math.PI) arc -= turn
  if (arc < -Math.PI) arc += turn

  return {
    yaw: factor === 0 ? current.yaw : current.yaw + arc * factor,
    pitch: interpolate(current.pitch, goal.pitch, factor),
    distance: interpolate(current.distance, goal.distance, factor),
    open: interpolate(current.open, goal.open, factor),
    target: [0, 1, 2].map((i) => interpolate(current.target[i], goal.target[i], factor)),
  }
}
