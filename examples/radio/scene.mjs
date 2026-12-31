import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { fit, glide, orbit, separate, dial } from './model.mjs'

const finishes = { hero: [0xe5dfd2, 0xd9d2be], kelp: [0x64837c, 0x567368], ember: [0xf26039, 0xb74324] }
// Local design coordinates in millimetres. Each marker lies on its own mesh.
const anchors = {
  shell: [84, 36, 18],
  board: [42, 15, 12],
  driver: [-33, 0, 22],
  face: [47, 26, 36],
  grille: [-46, 19, 39.8],
  dial: [51, -15.8, 47],
  strap: [113, 25, -9],
}

function readout() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 216
  const ctx = c.getContext('2d')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(34, 15.6),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  )
  mesh.position.set(49, 29, 36.15)
  let value
  return {
    mesh,
    set(channel) {
      if (value === channel) return
      value = channel
      ctx.clearRect(0, 0, c.width, c.height)
      ctx.fillStyle = '#fff0c5'
      ctx.font = 'bold 176px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(channel.toFixed(1), 256, 113, 490)
      map.needsUpdate = true
    },
  }
}

export async function createViewer({ canvas, pins, fallback, reduced }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!gl) throw Error('WebGL 2 is not available')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, Math.max(1.3, devicePixelRatio)))
  renderer.toneMapping = T.AgXToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, 1, 1, 15000)
  scene.add(camera)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  let raw
  try {
    const data = await fetch(new URL('./assets/vela.glb', document.baseURI), {
      signal: AbortSignal.timeout(25000),
    })
    if (!data.ok) throw Error('Missing model')
    raw = await loader.parseAsync(await data.arrayBuffer(), '')
  } catch (e) {
    renderer.dispose()
    throw e
  }
  const room = new RoomEnvironment(),
    generator = new T.PMREMGenerator(renderer)
  const environment = generator.fromScene(room, 0.045)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.97
  room.dispose()
  generator.dispose()
  const sun = new T.DirectionalLight(0xfff4e1, 1.6)
  sun.position.set(-260, 350, 460)
  scene.add(sun)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -236, right: 236, bottom: -236, top: 236, near: 32, far: 970 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.32
  sun.shadow.bias = -0.00006
  sun.shadow.radius = 2.8
  const rim = new T.DirectionalLight(0xe9f5ff, 1.1)
  rim.position.set(160, 100, -170)
  scene.add(rim)
  const groups = {},
    skin = {},
    centers = {},
    radii = {}
  const lcd = readout()
  for (const key of Object.keys(anchors)) {
    const node = raw.scene.getObjectByName(key)
    if (!node) throw Error('Missing assembly')
    node.traverse((o) => {
      if (o.isMesh) {
        o.geometry.scale(1000, 1000, 1000)
        o.castShadow = true
        o.receiveShadow = true
        skin[o.material.name] = o.material
      }
    })
    const g = (groups[key] = new T.Group())
    g.add(node)
    if (key === 'face') g.add(lcd.mesh)
    const bounds = new T.Box3().setFromObject(g, true)
    const sphere = bounds.getBoundingSphere(new T.Sphere())
    centers[key] = sphere.center.toArray()
    radii[key] = sphere.radius
    scene.add(g)
  }
  const knob = new T.Group()
  knob.position.set(51, -15.8, 41)
  groups.dial.add(knob)
  const dialBody = groups.dial.children[0]
  knob.add(dialBody)
  dialBody.position.sub(knob.position)

  const handlers = new AbortController()
  const on = (node, event, fn, options = {}) =>
    node.addEventListener(event, fn, { ...options, signal: handlers.signal })
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
  let current = null,
    goal = null,
    last = 0,
    zoom = 1,
    job = 0,
    disposed = false,
    hasSize = false
  let mode = '',
    picked = ''
  function distance() {
    const open = mode === 'parts'
    const fullWidth = picked
      ? Math.max(34, radii[picked] * 1.06)
      : open
        ? camera.aspect < 0.98
          ? 166
          : 202
        : 123
    const fullHeight = picked ? Math.max(33, radii[picked]) : open ? 115 : 85
    // fit() also accounts for portrait viewports.
    const radius = camera.aspect > 1 ? Math.max(fullHeight, fullWidth / camera.aspect) : fullWidth
    return fit(radius, camera.fov, camera.aspect, 1.065) * zoom
  }
  function home() {
    const open = mode === 'parts'
    zoom = 1
    const target = picked
      ? centers[picked].map((v, i) => v + separate(picked, 1)[i])
      : open
        ? [6, 0, 14]
        : [16, 1, 0]
    const yaw = picked
      ? picked === 'shell'
        ? -0.52
        : 0.36
      : open
        ? 1.22
        : mode === 'front'
          ? 0
          : mode === 'rear'
            ? Math.PI + 0.35
            : 0.45
    goal = {
      yaw,
      pitch: mode === 'front' ? 0 : open ? 0.2 : 0.27,
      distance: distance(),
      target,
      open: open ? 1 : 0,
    }
    if (!current) current = goal
    request()
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    if (width < 1 || height < 1) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    hasSize = true
    if (goal) goal.distance = distance()
    if (current && goal) current = { ...current, distance: goal.distance }
    request()
  }
  function request() {
    if (!job && !disposed) job = requestAnimationFrame(render)
  }
  function markers() {
    const taken = []
    for (const pin of pins) {
      const key = pin.dataset.key
      const visible = mode === 'parts' && !picked && current.open > 0.93
      pin.hidden = !visible
      if (!visible) continue
      const pos = new T.Vector3(...anchors[key]).add(groups[key].position).project(camera)
      let x = (canvas.clientWidth * (pos.x + 1)) / 2,
        y = (canvas.clientHeight * (1 - pos.y)) / 2
      const shift = [0, -36, 36, -58, 58, -79, 79].find(
        (dy) =>
          y + dy >= 18 &&
          y + dy <= canvas.clientHeight - 18 &&
          !taken.some(([u, v]) => Math.hypot(x - u, y + dy - v) < 36),
      )
      pin.hidden =
        pos.z > 1 || x < 16 || x > canvas.clientWidth - 16 || Math.abs(pos.y) > 0.96 || shift === undefined
      if (!pin.hidden) {
        pin.style.left = x + 'px'
        pin.style.top = y + shift + 'px'
        pin.style.setProperty('--leader', Math.max(0, Math.abs(shift) - 14) + 'px')
        pin.classList.toggle('below', shift > 0)
        taken.push([x, y + shift])
      }
    }
  }
  function render(now) {
    job = 0
    if (!hasSize || !goal || disposed) return
    const seconds = last ? Math.min(0.08, (now - last) / 1000) : 0.016
    last = now
    current = reduced.matches ? goal : glide(current, goal, seconds, 11)
    const delta = Math.max(
      Math.abs(current.open - goal.open),
      Math.abs(current.pitch - goal.pitch),
      Math.abs(Math.sin((current.yaw - goal.yaw) / 2)),
      Math.abs(current.distance - goal.distance) / 400,
      ...current.target.map((v, i) => Math.abs(v - goal.target[i]) / 200),
    )
    if (delta < 0.00008) current = goal
    camera.position.set(...orbit(current.yaw, current.pitch, current.distance, current.target))
    camera.lookAt(...current.target)
    if (camera.aspect < 0.98 && !picked) camera.rotateZ(-0.69 * current.open)
    camera.updateMatrixWorld()
    for (const [name, g] of Object.entries(groups)) {
      g.position.set(...separate(name, current.open))
      g.visible = !picked || name === picked
    }
    const nextShadow = picked + ':' + current.open + ':' + knob.rotation.z
    if (nextShadow !== shadowsAt) {
      shadowsAt = nextShadow
      renderer.shadowMap.needsUpdate = true
    }
    renderer.render(scene, camera)
    markers()
    if (current !== goal) request()
  }
  function tune(value) {
    const { channel, angle } = dial(value)
    lcd.set(channel)
    knob.rotation.z = -angle
    request()
  }
  function command(key) {
    if (key === 'reset') return home()
    zoom = clamp(zoom * (key === 'plus' ? 0.86 : 1 / 0.86), 0.55, 1.75)
    goal = { ...goal, distance: distance() }
    request()
  }
  function turn(x, y, immediate = false) {
    goal = { ...goal, yaw: goal.yaw + x, pitch: clamp(goal.pitch + y, -1.39, 1.39) }
    if (immediate) current = goal
    request()
  }

  let shadowsAt = ''
  const drag = new Map()
  on(canvas, 'pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag.set(e.pointerId, [e.clientX, e.clientY])
  })
  on(canvas, 'pointermove', (e) => {
    const point = drag.get(e.pointerId)
    if (!point) return
    drag.set(e.pointerId, [e.clientX, e.clientY])
    if (drag.size === 2) {
      const other = [...drag].find(([key]) => key !== e.pointerId)[1]
      const d = (p) => Math.hypot(other[0] - p[0], other[1] - p[1])
      zoom = clamp((zoom * d(point)) / Math.max(1, d(drag.get(e.pointerId))), 0.55, 1.75)
      goal = { ...goal, distance: distance() }
      request()
    } else if (drag.size === 1) turn((point[0] - e.clientX) * 0.009, (e.clientY - point[1]) * 0.009, true)
  })
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel'])
    on(canvas, type, (e) => drag.delete(e.pointerId))
  on(
    canvas,
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      zoom = clamp(zoom * Math.exp(clamp(e.deltaY, -120, 120) * 0.0017), 0.55, 1.75)
      goal = { ...goal, distance: distance() }
      request()
    },
    { passive: false },
  )
  on(canvas, 'keydown', (e) => {
    const delta = { ArrowRight: [0.18, 0], ArrowLeft: [-0.18, 0], ArrowUp: [0, 0.14], ArrowDown: [0, -0.14] }[
      e.key
    ]
    const action = { Home: 'reset', '+': 'plus', '=': 'plus', '-': 'minus' }[e.key]
    if (delta) turn(...delta)
    else if (action) command(action)
    else return
    e.preventDefault()
  })
  on(canvas, 'webglcontextlost', fallback)
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  return {
    command,
    tune,
    set(config) {
      const different = mode !== config.mode || picked !== config.picked
      mode = config.mode
      picked = config.picked
      if (different) home()
      const [body, edge] = finishes[config.color]
      skin.Powder.color.set(body)
      skin.Edge.color.set(edge)
      tune(config.frequency)
    },
    destroy() {
      disposed = true
      handlers.abort()
      size.disconnect()
      cancelAnimationFrame(job)
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      lcd.mesh.material.map.dispose()
      environment.dispose()
      renderer.dispose()
    },
  }
}
