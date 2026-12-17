import { useEffect, useRef, useState } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'

// The kitchen that builds itself on the gudinocustom.com home page
// (KitchenBuildSection there), brought over with the same model, material
// looks, light rig and camera path. Two differences: it is plain three.js
// rather than React Three Fiber, and a timeline drives the build instead of
// page scroll, so it fits inside a project card.
//
// Every mesh in the GLB carries glTF extras (-> userData):
//   build_static : 1 = room shell (always visible), 0 = builds in
//   build_order  : reveal step, 1..35 (meshes of one cabinet share a step)
//   build_group  : room | base | counter | upper | tall | appliance | island | trim
//   build_zone   : room | back | right | island
const MODEL_URL = '/models/kitchen.glb'
const POSTER_URL = '/models/kitchen-poster.jpg'

const DURATION = 24 // seconds for one full build
const SETTLE_FRAMES = 90 // frames the camera needs to ease onto a new target

// Plan dimensions are inches; the scene is metres.
// three.js (x, y, z) = (plan east, height, plan south).
const IN = 0.0254
const at = (east, south, up) => [east * IN, up * IN, south * IN]

const TRAVEL = 0.26 // metres each part moves into place

// When each run builds, as a share of the timeline.
const WINDOW = {
  back: [0.03, 0.3],
  right: [0.35, 0.57],
  island: [0.62, 0.97],
}
const ZONE_ORDER = ['back', 'right', 'island']

// The island's window carries the finish as well: build, a beat on the
// finished working face, then round the island and out to the whole room.
const FINALE = { build: 0.52, hold: 0.6, product: 0.9 }

// Uppers, counters and trim settle down onto what is already there; everything
// that stands on the floor rises up into place.
const FALLS = new Set(['upper', 'trim', 'counter'])

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3)
const easeInOut = (v) => {
  const t = clamp01(v)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
const lerp = (a, b, t) => a + (b - a) * t

// ---------------------------------------------------------------------------
// camera: settle on the run being built, swap to the next, finish on the
// island front, then pull back for the whole room
// ---------------------------------------------------------------------------
// three.js `fov` is vertical, so a fixed value swings the horizontal framing
// with the aspect ratio. Lock the horizontal angle instead and derive fov.
const HFOV = 74
function fovForAspect(aspect) {
  const h = (HFOV * Math.PI) / 180
  const v = 2 * Math.atan(Math.tan(h / 2) / Math.max(0.55, aspect))
  return Math.min(62, Math.max(34, (v * 180) / Math.PI))
}

const CAM_ZONE = {
  back: [{ pos: at(196, 208, 68), look: at(244, 8, 50) },
         { pos: at(224, 226, 66), look: at(262, 8, 48) }],
  right: [{ pos: at(235, 212, 72), look: at(401, 150, 52) },
          { pos: at(246, 232, 68), look: at(401, 152, 48) }],
  island: [{ pos: at(364, 30, 78), look: at(214, 112, 28) },
           { pos: at(372, 30, 80), look: at(262, 146, 26) }],
}
const CAM_PRODUCT = { pos: at(86, 392, 84), look: at(262, 86, 50), fitCap: 1.15 }
// From the working face to the product shot the camera has to get round the
// island: past its east end and out south.
const CAM_ORBIT = [
  { pos: at(352, 150, 88), look: at(240, 150, 30) },
  { pos: at(318, 290, 92), look: at(240, 130, 34) },
  { pos: at(200, 360, 90), look: at(255, 100, 44) },
]
const CAM_START = CAM_ZONE.back[0]

// A narrow viewport sees less horizontally at a fixed angle, so the run would
// crop. Pull the camera back along its view vector instead.
const FIT_MAX = 2.3
function fitScale(aspect) {
  return Math.min(FIT_MAX, Math.max(1, 1.34 / Math.max(0.3, aspect)))
}

// Where the camera can stand with no solid wall between it and the kitchen.
// Plan inches, like `at`.
function cameraClear(v) {
  const east = v.x / IN
  const south = v.z / IN
  const up = v.y / IN
  if (up > 112) return false // above the ceiling
  if (south < 6) return east > 330 && east < 395 && south > -66 && up < 90 // hallway
  if (east < 6 && south < 206) return false // behind wall 9
  if (east > 395 && south < 214) return false // behind the oven wall
  if (east > 372 && south > 70 && south < 214) return false // in its cabinets
  if (south < 30 && east > 140 && east < 330) return false // in wall 1's run
  return true
}

function buildCamKeys(win, build, orbitCurve) {
  const keys = []
  ZONE_ORDER.forEach((zone) => {
    const [w0] = win[zone]
    const [, b1] = build[zone]
    const [a, b] = CAM_ZONE[zone]
    keys.push({ p: Math.max(0, w0 - 0.012), ...a })
    keys.push({ p: zone === 'island' ? b1 : b1 + 0.012, ...b })
  })
  const [i0, i1] = win.island
  const span = i1 - i0
  keys.push({ p: i0 + span * FINALE.hold, ...CAM_ZONE.island[1] })
  keys.push({ p: i0 + span * FINALE.product, ...CAM_PRODUCT, curve: orbitCurve })
  keys.push({ p: 1, ...CAM_PRODUCT })
  keys[0] = { ...keys[0], p: 0 }
  for (let i = 1; i < keys.length; i += 1) {
    if (keys[i].p <= keys[i - 1].p) keys[i].p = keys[i - 1].p + 0.001
  }
  return keys
}

// win: each run's share of the timeline. build: when its parts land (the
// island only uses the front of its window; the rest is the finale).
function deriveTiming(win, orbitCurve) {
  const [i0, i1] = win.island
  const build = { ...win, island: [i0, i0 + (i1 - i0) * FINALE.build] }
  return { win, build, camKeys: buildCamKeys(win, build, orbitCurve) }
}

function sampleCam(keys, p, outPos, outLook) {
  let i = 0
  while (i < keys.length - 2 && p > keys[i + 1].p) i += 1
  const a = keys[i]
  const b = keys[i + 1]
  const t = easeInOut(clamp01((p - a.p) / (b.p - a.p || 1)))
  // how far a narrow viewport may back this shot off (see fitScale)
  const cap = lerp(a.fitCap || FIT_MAX, b.fitCap || FIT_MAX, t)
  if (b.curve) {
    b.curve.pos.getPoint(t, outPos)
    b.curve.look.getPoint(t, outLook)
    return cap
  }
  outPos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t))
  outLook.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t))
  return cap
}

// 35 build steps: back wall (1-13), oven wall (14-23), island (24-35).
function buildLabel(p, timing) {
  const { win, build } = timing
  const phase = (w) => (p - w[0]) / (w[1] - w[0] || 1)
  if (p < win.right[0]) {
    const f = phase(build.back)
    if (f < 0.5) return 'Wall one: base cabinets'
    return f < 1 ? 'Wall one: range, hood, uppers' : 'Wall one, complete'
  }
  if (p < win.island[0]) {
    const f = phase(build.right)
    if (f < 0.5) return 'Oven wall: bases and counter'
    return f < 1 ? 'Oven wall: tower, ovens, crown' : 'Two walls down'
  }
  const f = phase(build.island)
  if (f < 0.5) return 'The island takes shape'
  return f < 1 ? 'Granite, sink, hardware' : 'Kitchen complete'
}

// ---------------------------------------------------------------------------
// lighting, as placed for this room on the shop's site
// ---------------------------------------------------------------------------
// Low sun through the three windows on wall 9. The shadow box covers the whole
// room: anything outside it counts as fully sunlit.
const SUN = {
  position: at(-45, 52, 183),
  target: at(230, 121, 45),
  intensity: 6,
  color: '#fff5e6',
  shadowBox: { near: 0.5, far: 34, left: -6.3, right: 6.3, top: 4.5, bottom: -4.5 },
}
// Recessed cans as downward spots. Three of them throw shadow.
const CANS = (low) => [
  { e: 92, s: 46 }, { e: 196, s: 46, shadow: true }, { e: 286, s: 46, shadow: !low },
  { e: 150, s: 128 }, { e: 256, s: 128, shadow: true }, { e: 196, s: 216 },
  { e: 352, s: 104 }, { e: 352, s: 180 },
].map(({ e, s, shadow }) => ({ position: at(e, s, 117.4), target: at(e, s, 0), shadow }))
const POINTS = [
  // the hallway is a recess the window light cannot reach
  { position: at(362, -36, 100), intensity: 2.4, color: '#fff4e4', distance: 2.6, decay: 2 },
  // the bright spot inside the hood
  { position: at(231, 30, 58), intensity: 0.6, color: '#ffeccc', distance: 2.4, decay: 2 },
]
// What you see through wall 9's windows.
const EXTERIOR = { position: at(-60, 105, 70), rotationY: Math.PI / 2, size: [340 * IN, 280 * IN] }

// ---------------------------------------------------------------------------
// procedural textures: the GLB ships flat colours and metre-scale box UVs, so
// one canvas texture per material reads at a consistent size across the room
// ---------------------------------------------------------------------------
function makeTextures(THREE) {
  const canvasOf = (s) => {
    const c = document.createElement('canvas')
    c.width = c.height = s
    return [c, c.getContext('2d')]
  }
  const finish = (c, repeat, srgb = true) => {
    const tex = new THREE.CanvasTexture(c)
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat, repeat)
    tex.anisotropy = 8
    return tex
  }

  const granite = (() => {
    const s = 1024
    const [c, x] = canvasOf(s)
    x.fillStyle = '#d9d9d4'
    x.fillRect(0, 0, s, s)
    // soft mineral blotches
    for (let i = 0; i < 300; i += 1) {
      const cx = Math.random() * s
      const cy = Math.random() * s
      const r = Math.random() * 60 + 18
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, Math.random() < 0.45 ? 'rgba(84,84,88,0.30)' : 'rgba(250,250,248,0.34)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.beginPath()
      x.arc(cx, cy, r, 0, Math.PI * 2)
      x.fill()
    }
    // the dense black / white speckle that gives the stone its grain
    for (let i = 0; i < 46000; i += 1) {
      const r = Math.random()
      if (r < 0.34) x.fillStyle = `rgba(28,28,32,${Math.random() * 0.75 + 0.2})`
      else if (r < 0.62) x.fillStyle = `rgba(252,252,250,${Math.random() * 0.8 + 0.2})`
      else if (r < 0.85) x.fillStyle = `rgba(126,128,132,${Math.random() * 0.5 + 0.15})`
      else x.fillStyle = `rgba(150,136,118,${Math.random() * 0.35 + 0.1})`
      const w = Math.random() * 3.4 + 0.7
      x.fillRect(Math.random() * s, Math.random() * s, w, w * (Math.random() * 0.8 + 0.5))
    }
    // faint veining
    for (let i = 0; i < 7; i += 1) {
      x.strokeStyle = `rgba(96,96,102,${Math.random() * 0.12 + 0.05})`
      x.lineWidth = Math.random() * 5 + 1.5
      x.beginPath()
      let px = -30
      let py = Math.random() * s
      x.moveTo(px, py)
      while (px < s) {
        px += 70 + Math.random() * 90
        py += (Math.random() - 0.5) * 150
        x.lineTo(px, py)
      }
      x.stroke()
    }
    return finish(c, 0.85)
  })()

  const oak = (() => {
    const s = 1024
    const [c, x] = canvasOf(s)
    x.fillStyle = '#e3c684'
    x.fillRect(0, 0, s, s)
    const plank = 146 // about 7" boards at one tile per 1.2 m
    for (let row = 0; row * plank < s; row += 1) {
      const y = row * plank
      const t = (Math.random() - 0.5) * 26
      x.fillStyle = `rgb(${226 + t},${197 + t * 0.7},${132 + t * 0.5})`
      x.fillRect(0, y, s, plank - 2)
      for (let i = 0; i < 90; i += 1) {
        x.strokeStyle = `rgba(150,110,60,${Math.random() * 0.09 + 0.02})`
        x.lineWidth = Math.random() * 1.5 + 0.2
        const ly = y + Math.random() * plank
        x.beginPath()
        x.moveTo(0, ly)
        for (let xx = 0; xx <= s; xx += 40) x.lineTo(xx, ly + Math.sin(xx * 0.017 + row) * 1.8)
        x.stroke()
      }
      x.strokeStyle = 'rgba(126,92,46,0.55)'
      x.lineWidth = 2.2
      x.beginPath()
      x.moveTo(0, y)
      x.lineTo(s, y)
      x.stroke()
      // staggered end joints
      const seam = Math.random() * s
      x.beginPath()
      x.moveTo(seam, y)
      x.lineTo(seam, y + plank - 2)
      x.stroke()
    }
    return finish(c, 0.82)
  })()

  const beam = (() => {
    const s = 512
    const [c, x] = canvasOf(s)
    x.fillStyle = '#6f4a2b'
    x.fillRect(0, 0, s, s)
    for (let i = 0; i < 200; i += 1) {
      x.strokeStyle = `#3a2412${Math.floor(Math.random() * 30 + 8).toString(16).padStart(2, '0')}`
      x.lineWidth = Math.random() * 2.4 + 0.3
      x.beginPath()
      const p0 = Math.random() * s
      x.moveTo(0, p0)
      for (let xx = 0; xx <= s; xx += 26) x.lineTo(xx, p0 + Math.sin(xx * 0.02 + i) * 3)
      x.stroke()
    }
    return finish(c, 1.2)
  })()

  // A faint blotch map. As a roughnessMap it stops painted doors reading as
  // one flat plastic sheet.
  const sheen = (() => {
    const s = 512
    const [c, x] = canvasOf(s)
    x.fillStyle = '#d8d8d8'
    x.fillRect(0, 0, s, s)
    for (let i = 0; i < 240; i += 1) {
      const cx = Math.random() * s
      const cy = Math.random() * s
      const r = Math.random() * 90 + 25
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
      const v = Math.random() < 0.5 ? 255 : 180
      g.addColorStop(0, `rgba(${v},${v},${v},0.14)`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      x.fillStyle = g
      x.beginPath()
      x.arc(cx, cy, r, 0, Math.PI * 2)
      x.fill()
    }
    return finish(c, 1.5, false)
  })()

  // Sky, a soft tree line and lawn, standing a few feet outside the windows.
  const exterior = (() => {
    const w = 1024
    const h = 768
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d')
    const horizon = h * 0.58
    const sky = x.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#a9c8e4')
    sky.addColorStop(0.7, '#d6e6f1')
    sky.addColorStop(1, '#eef3f3')
    x.fillStyle = sky
    x.fillRect(0, 0, w, horizon)
    for (let i = 0; i < 26; i += 1) {
      const cx = Math.random() * w
      const cy = Math.random() * horizon * 0.55
      const r = Math.random() * 70 + 30
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, 'rgba(255,255,255,0.55)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
    const trees = (base, spread, rMin, rMax, colours, n) => {
      for (let i = 0; i < n; i += 1) {
        x.fillStyle = colours[Math.floor(Math.random() * colours.length)]
        x.beginPath()
        x.arc(Math.random() * w, base - Math.random() * spread, Math.random() * (rMax - rMin) + rMin, 0, Math.PI * 2)
        x.fill()
      }
    }
    trees(horizon + 6, 70, 18, 46, ['#8fa98f', '#9bb39a', '#86a087'], 150)
    trees(horizon + 30, 60, 26, 60, ['#58764f', '#4d6a45', '#62804f', '#6f8b58'], 120)
    const lawn = x.createLinearGradient(0, horizon + 20, 0, h)
    lawn.addColorStop(0, '#7f9d5c')
    lawn.addColorStop(1, '#6b8a4a')
    x.fillStyle = lawn
    x.fillRect(0, horizon + 20, w, h - horizon - 20)
    for (let i = 0; i < 5000; i += 1) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? '60,84,40' : '150,176,110'},0.18)`
      x.fillRect(Math.random() * w, horizon + 20 + Math.random() * (h - horizon), 2, 3)
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })()

  return { granite, oak, beam, sheen, exterior }
}

// ---------------------------------------------------------------------------
// each material gets its finish by NAME PREFIX (the names are set by the
// script that builds the kitchen model)
// ---------------------------------------------------------------------------
function applyMaterialLook(m, tex) {
  if (!m || m.userData.__styled) return
  m.userData.__styled = true
  const name = (m.name || '').toLowerCase()

  // envMapIntensity only counts when a material carries its own envMap; the
  // shiny finishes are flagged here and handed the environment afterwards
  if (/^(granite|stainless|metal|glass|cast_iron|porcelain|wall_tile)/.test(name)) m.userData.ownEnv = true

  if (name.startsWith('granite')) {
    m.map = tex.granite
    m.color.setRGB(1, 1, 1)
    m.roughness = 0.22
    m.metalness = 0.0
    m.envMapIntensity = 0.65
  } else if (name.startsWith('oak')) {
    m.map = tex.oak
    m.color.setRGB(0.8, 0.74, 0.66)
    m.roughness = 0.62
    m.envMapIntensity = 0.22
  } else if (name.startsWith('can_lens')) {
    m.emissive.set('#fff3e2')
    m.emissiveIntensity = 1.4
  } else if (name.startsWith('beam')) {
    m.map = tex.beam
    m.color.setRGB(0.8, 0.78, 0.76)
    m.roughness = 0.72
    m.envMapIntensity = 0.4
  } else if (name.startsWith('paint') || name.startsWith('cabinterior')) {
    // painted white cabinetry: a touch of sheen, no texture
    m.roughness = 0.5
    m.roughnessMap = tex.sheen
    m.metalness = 0.0
    m.envMapIntensity = 0.32
    if (name.startsWith('paint_white_panel')) m.color.multiplyScalar(0.9)
  } else if (name.startsWith('glass_oven')) {
    m.transparent = true
    m.opacity = 0.86
    m.roughness = 0.12
    m.metalness = 0.35
    m.color.set('#23272a')
  } else if (name.startsWith('glass_window')) {
    m.transparent = true
    m.opacity = 0.1
    m.roughness = 0.04
    m.metalness = 0.0
    m.envMapIntensity = 1.0
  } else if (name.startsWith('glass')) {
    // frosted cabinet glass: the shelves read through it, softly
    m.transparent = true
    m.opacity = 0.34
    m.roughness = 0.22
    m.metalness = 0.0
    m.color.set('#e2eaee')
    m.envMapIntensity = 1.6
  } else if (name.startsWith('stainless_dark')) {
    m.color.multiplyScalar(1.35)
    m.roughness = 0.4
    m.metalness = 0.18
    m.envMapIntensity = 1.4
  } else if (name.startsWith('stainless')) {
    m.roughness = 0.28
    m.metalness = 0.8
    m.envMapIntensity = 1.8
  } else if (name.startsWith('cast_iron')) {
    m.roughness = 0.82
    m.metalness = 0.15
    m.envMapIntensity = 0.5
  } else if (name.startsWith('metal_black')) {
    m.roughness = 0.32
    m.metalness = 0.85
    m.envMapIntensity = 1.2
  } else if (name.startsWith('wall') || name.startsWith('ceiling')) {
    m.roughness = 0.95
    m.metalness = 0.0
    m.envMapIntensity = 0.18
  } else if (name.startsWith('toe')) {
    m.roughness = 0.7
  }
  m.needsUpdate = true
}

// Everything solid casts, walls and ceiling too, so daylight only gets in
// through the window openings. Glass and the floor do not.
function castsShadow(materialName) {
  const name = (materialName || '').toLowerCase()
  return !(name.startsWith('oak_floor') || name.startsWith('glass') || name.startsWith('can_lens'))
}

// ---------------------------------------------------------------------------
// the scene. Returns { api, dispose }.
// ---------------------------------------------------------------------------
async function createScene({ canvas, wrap, onLabel, onProgress, onEnd, startAtEnd }) {
  const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/environments/RoomEnvironment.js'),
  ])
  const gltf = await new GLTFLoader().loadAsync(MODEL_URL)

  // Phones and small tablets get smaller shadow maps.
  const low = window.innerWidth < 820
  const disposables = []
  const own = (o) => { disposables.push(o); return o }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1.25 : 1.5))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.3
  // the maps are redrawn on demand (when a part moves), not every frame
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#eef0ef')
  scene.fog = new THREE.Fog('#eef0ef', 16, 34)

  // RoomEnvironment as a soft fill; the lights do the modelling
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTarget = own(pmrem.fromScene(new RoomEnvironment(), 0.04))
  pmrem.dispose()
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.42

  const camera = new THREE.PerspectiveCamera(50, 1, 0.25, 42)
  camera.position.set(...CAM_START.pos)

  // --- lights
  scene.add(new THREE.AmbientLight('#ffffff', 0.08))
  scene.add(new THREE.HemisphereLight('#ffffff', '#bfb6a4', 0.12))

  const aim = (light, target) => {
    light.target.position.set(...target)
    scene.add(light.target)
  }
  const sun = new THREE.DirectionalLight(SUN.color, SUN.intensity)
  sun.position.set(...SUN.position)
  aim(sun, SUN.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048)
  Object.assign(sun.shadow.camera, SUN.shadowBox)
  sun.shadow.bias = -0.0003
  sun.shadow.normalBias = 0.012
  sun.shadow.radius = 3
  scene.add(sun)

  CANS(low).forEach((can) => {
    const spot = new THREE.SpotLight('#fff1dc', 9, 0, 0.6, 0.85, 2)
    spot.position.set(...can.position)
    aim(spot, can.target)
    if (can.shadow) {
      spot.castShadow = true
      spot.shadow.mapSize.set(low ? 512 : 1024, low ? 512 : 1024)
      spot.shadow.camera.near = 0.2
      spot.shadow.camera.far = 4
      spot.shadow.bias = -0.0004
      spot.shadow.normalBias = 0.01
      spot.shadow.radius = 4
    }
    scene.add(spot)
  })
  POINTS.forEach((pt) => {
    const light = new THREE.PointLight(pt.color, pt.intensity, pt.distance, pt.decay)
    light.position.set(...pt.position)
    scene.add(light)
  })

  // --- the view outside the windows (unlit: daylight is far brighter than the room)
  const tex = makeTextures(THREE)
  Object.values(tex).forEach(own)
  const exterior = new THREE.Mesh(
    own(new THREE.PlaneGeometry(...EXTERIOR.size)),
    own(new THREE.MeshBasicMaterial({ map: tex.exterior, fog: false })),
  )
  exterior.position.set(...EXTERIOR.position)
  exterior.rotation.y = EXTERIOR.rotationY
  exterior.renderOrder = -1
  scene.add(exterior)

  // --- the kitchen: static shell stays put, tagged parts build in
  const model = gltf.scene
  // meshes may hang under a node that carries the extras, so look upwards
  const prop = (o, key) => {
    for (let n = o; n; n = n.parent) {
      const v = n.userData ? n.userData[key] : undefined
      if (v !== undefined) return v
    }
    return undefined
  }

  // group the reveal steps by zone so each run builds inside its own window
  const byZone = new Map()
  model.traverse((o) => {
    if (!o.isMesh || Number(prop(o, 'build_static')) === 1) return
    const zone = String(prop(o, 'build_zone') || 'back')
    if (!byZone.has(zone)) byZone.set(zone, new Set())
    byZone.get(zone).add(Number(prop(o, 'build_order')) || 0)
  })
  const slotOf = new Map()
  byZone.forEach((set, zone) => {
    const sorted = [...set].sort((a, b) => a - b)
    sorted.forEach((order, i) => slotOf.set(`${zone}:${order}`, [i, sorted.length]))
  })

  const parts = []
  model.traverse((o) => {
    if (!o.isMesh) return
    own(o.geometry)
    const baseMats = Array.isArray(o.material) ? o.material : [o.material]
    baseMats.forEach((m) => { applyMaterialLook(m, tex); own(m) })

    o.receiveShadow = true
    o.castShadow = castsShadow(baseMats[0]?.name)
    if (Number(prop(o, 'build_static')) === 1) return

    // clone materials so each part fades in on its own; they flip back to
    // opaque once built (keeps overdraw off the hot path)
    const mats = baseMats.map((m) => {
      const c = own(m.clone())
      c.userData = { ...c.userData, targetOpacity: c.opacity != null ? c.opacity : 1, naturallyTransparent: m.transparent === true }
      c.transparent = true
      c.depthWrite = false
      return c
    })
    o.material = Array.isArray(o.material) ? mats : mats[0]

    // The shadow pass ignores material opacity, so a part 1% faded in would
    // already cast a full shadow. Its own alpha-hashed depth material lets the
    // shadow fade in with it.
    const depth = own(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaHash: true }))
    o.customDepthMaterial = depth

    const zone = String(prop(o, 'build_zone') || 'back')
    const [slot, slotCount] = slotOf.get(`${zone}:${Number(prop(o, 'build_order')) || 0}`) || [0, 1]
    o.visible = false
    parts.push({
      mesh: o,
      origY: o.position.y,
      dir: FALLS.has(String(prop(o, 'build_group') || '')) ? 1 : -1,
      zone, slot, slotCount, mats, depth,
      built: false,
    })
  })
  // the shiny finishes take the environment as their own envMap, so their
  // envMapIntensity applies instead of the scene's (deliberately low) one
  model.traverse((o) => {
    if (!o.isMesh) return
    const list = Array.isArray(o.material) ? o.material : [o.material]
    list.forEach((m) => {
      if (m.userData.ownEnv && !m.envMap) {
        m.envMap = scene.environment
        m.needsUpdate = true
      }
    })
  })
  scene.add(model)

  // --- timeline
  const curveOf = (key) => new THREE.CatmullRomCurve3(
    [CAM_ZONE.island[1], ...CAM_ORBIT, CAM_PRODUCT].map((k) => new THREE.Vector3(...k[key])), false, 'centripetal')
  const timing = deriveTiming(WINDOW, { pos: curveOf('pos'), look: curveOf('look') })

  const state = {
    p: startAtEnd ? 1 : 0,
    snap: true, // jump the camera instead of easing (first frame, replay, resize)
    playing: false,
    playFrom: 0, // timestamp the current run started at
    settle: 2, // frames left to draw after the last change
    visible: false,
    raf: 0,
    label: null,
  }
  const look = new THREE.Vector3(...CAM_START.look)
  const tmpPos = new THREE.Vector3()
  const tmpLook = new THREE.Vector3()
  const tmpFit = new THREE.Vector3()

  function updateParts(p) {
    // redraw the shadow maps only while a part is appearing, moving or landing
    let dirty = false
    for (let k = 0; k < parts.length; k += 1) {
      const part = parts[k]
      const [w0, w1] = timing.build[part.zone] || [0.05, 0.95]
      const span = w1 - w0
      const start = w0 + span * (part.slot / part.slotCount)
      const end = w0 + span * ((part.slot + 1) / part.slotCount) + (span * 0.3) / part.slotCount
      const e = easeOut(clamp01((p - start) / (end - start || 1)))
      const visible = e > 0.002
      if (visible !== part.mesh.visible) dirty = true
      part.mesh.visible = visible
      if (!visible) {
        part.built = false
        continue
      }
      const done = e > 0.999
      if (!done) dirty = true
      part.depth.opacity = done ? 1 : e
      part.mesh.position.y = done ? part.origY : part.origY + part.dir * (1 - e) * TRAVEL
      if (done && !part.built) {
        dirty = true
        part.built = true
        part.mats.forEach((mat) => {
          mat.opacity = mat.userData.targetOpacity
          if (!mat.userData.naturallyTransparent) {
            mat.transparent = false
            mat.depthWrite = true
            mat.needsUpdate = true
          }
        })
      } else if (!done) {
        if (part.built) {
          part.built = false
          part.mats.forEach((mat) => {
            if (!mat.userData.naturallyTransparent) {
              mat.transparent = true
              mat.depthWrite = false
              mat.needsUpdate = true
            }
          })
        }
        part.mats.forEach((mat) => { mat.opacity = e * mat.userData.targetOpacity })
      }
    }
    if (dirty) renderer.shadowMap.needsUpdate = true
  }

  function updateCamera(p) {
    const cap = sampleCam(timing.camKeys, p, tmpPos, tmpLook)
    // on a narrow viewport, back off along the view vector so the run fits,
    // but only as far as the room allows
    const fit = Math.min(cap, fitScale(camera.aspect))
    if (fit > 1.001) {
      let k = fit
      for (let i = 0; i < 8; i += 1) {
        tmpFit.copy(tmpPos).sub(tmpLook).multiplyScalar(k).add(tmpLook)
        if (cameraClear(tmpFit)) break
        k = 1 + (k - 1) * 0.6
      }
      if (cameraClear(tmpFit)) tmpPos.copy(tmpFit)
    }
    const fov = fovForAspect(camera.aspect)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const k = state.snap ? 1 : 0.08
    state.snap = false
    camera.position.lerp(tmpPos, k)
    look.lerp(tmpLook, k)
    camera.lookAt(look)
  }

  function frame(now) {
    state.raf = 0
    if (state.playing) {
      state.p = clamp01((now - state.playFrom) / (DURATION * 1000))
      onProgress(state.p)
      if (state.p >= 1) {
        state.playing = false
        state.settle = SETTLE_FRAMES
        onEnd()
      }
    } else if (state.settle > 0) {
      state.settle -= 1
    }
    updateParts(state.p)
    updateCamera(state.p)
    const label = buildLabel(state.p, timing)
    if (label !== state.label) {
      state.label = label
      onLabel(label)
    }
    renderer.render(scene, camera)
    schedule()
  }
  // draw only while something is changing and the canvas is on screen
  // The observer's word on visibility can lag a layout shift (images above
  // loading, a jump to #work), and a stale "off screen" left the canvas black
  // even on play. Check the box itself before giving up.
  function onScreen() {
    const r = wrap.getBoundingClientRect()
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight
  }
  function schedule() {
    if (state.raf) return
    if (!state.visible) {
      if (!onScreen()) return
      state.visible = true
    }
    if (state.playing || state.settle > 0) state.raf = requestAnimationFrame(frame)
  }

  const resize = () => {
    const w = wrap.clientWidth
    const h = wrap.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    state.snap = true
    state.settle = Math.max(state.settle, 2)
    schedule()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(wrap)

  const io = new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting
    if (state.visible) {
      // the clock stopped while off screen: carry on from where it was
      if (state.playing) state.playFrom = performance.now() - state.p * DURATION * 1000
      state.settle = Math.max(state.settle, 2)
      schedule()
    }
  }, { threshold: 0 })
  io.observe(wrap)

  renderer.shadowMap.needsUpdate = true
  resize()

  const api = {
    play() {
      if (state.p >= 1) { state.p = 0; state.snap = true }
      state.playing = true
      state.playFrom = performance.now() - state.p * DURATION * 1000
      schedule()
    },
    pause() {
      state.playing = false
      state.settle = SETTLE_FRAMES
      schedule()
    },
    seek(p) {
      state.playing = false
      state.p = clamp01(p)
      state.settle = SETTLE_FRAMES
      schedule()
    },
  }

  const dispose = () => {
    cancelAnimationFrame(state.raf)
    ro.disconnect()
    io.disconnect()
    disposables.forEach((d) => d.dispose?.())
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { api, dispose }
}

// ---------------------------------------------------------------------------
// component
// ---------------------------------------------------------------------------
export default function KitchenBuild() {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const rangeRef = useRef(null)
  const apiRef = useRef(null)
  // idle -> loading -> ready | error
  const [status, setStatus] = useState('idle')
  const [wanted, setWanted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [label, setLabel] = useState('')
  const [reduced] = useState(prefersReducedMotion)

  // Start loading (three.js + a 2.8 MB model, about 0.5 MB over the wire) once
  // the card is close to the screen, unless the visitor asked to save data.
  useEffect(() => {
    if (navigator.connection?.saveData) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setWanted(true); io.disconnect() }
    }, { rootMargin: '500px 0px' })
    io.observe(wrapRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!wanted) return
    let cancelled = false
    let dispose = null
    setStatus('loading')
    createScene({
      canvas: canvasRef.current,
      wrap: wrapRef.current,
      startAtEnd: reduced,
      onLabel: setLabel,
      onProgress: (p) => { if (rangeRef.current) rangeRef.current.value = String(p) },
      onEnd: () => { setPlaying(false); setEnded(true) },
    }).then((scene) => {
      if (cancelled) { scene.dispose(); return }
      dispose = scene.dispose
      apiRef.current = scene.api
      setStatus('ready')
      if (reduced) { setEnded(true); return }
      // start the build the first time the card is properly on screen
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        scene.api.play()
        setPlaying(true)
      }, { threshold: 0.5 })
      io.observe(wrapRef.current)
      const prev = dispose
      dispose = () => { io.disconnect(); prev() }
    }).catch((err) => {
      console.error('[KitchenBuild] could not start the 3D view', err)
      if (!cancelled) setStatus('error')
    })
    return () => {
      cancelled = true
      apiRef.current = null
      dispose?.()
    }
  }, [wanted, reduced])

  const toggle = () => {
    const api = apiRef.current
    if (!api) return
    if (playing) {
      api.pause()
      setPlaying(false)
    } else {
      api.play()
      setPlaying(true)
      setEnded(false)
    }
  }
  const onSeek = (e) => {
    const p = Number(e.target.value)
    apiRef.current?.seek(p)
    setPlaying(false)
    setEnded(p >= 1)
  }

  const ready = status === 'ready'
  const ButtonIcon = playing ? Pause : ended ? RotateCcw : Play
  const buttonLabel = playing ? 'Pause the build' : ended ? 'Replay the build' : 'Play the build'

  return (
    <div
      ref={wrapRef}
      role="group"
      aria-label="3D kitchen from the gudinocustom.com home page, building itself cabinet by cabinet"
      className="relative w-full h-full min-h-[240px] overflow-hidden bg-[#1c1c1f]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full block" />

      {!ready && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-cover bg-center text-center px-6"
          // the poster waits until the card is near the screen, like the model itself
          style={wanted ? { backgroundImage: `url(${POSTER_URL})` } : undefined}
        >
          {status === 'loading' && (
            <span className="font-mono text-xs text-zinc-100 bg-zinc-950/80 rounded-lg px-3 py-1.5">Loading the 3D kitchen…</span>
          )}
          {status === 'idle' && (
            <button
              onClick={() => setWanted(true)}
              className="font-mono text-xs text-zinc-100 bg-zinc-950/80 border border-zinc-600 rounded-lg px-3 py-2 hover:border-[var(--accent)] transition-colors"
            >
              Load the 3D build (about 0.5 MB)
            </button>
          )}
          {status === 'error' && (
            <span className="font-mono text-xs text-zinc-100 bg-zinc-950/80 rounded-lg px-3 py-1.5">
              The 3D view needs WebGL, which this browser did not start.
            </span>
          )}
        </div>
      )}

      {ready && (
        <>
          <div className="absolute top-3 left-3 font-mono text-xs text-zinc-900 bg-white/85 backdrop-blur rounded-md px-2.5 py-1 shadow-sm" aria-live="off">
            {label}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-3 py-2.5 bg-gradient-to-t from-black/70 to-transparent">
            <button
              onClick={toggle}
              aria-label={buttonLabel}
              title={buttonLabel}
              className="w-9 h-9 shrink-0 rounded-full bg-white/90 text-zinc-900 flex items-center justify-center hover:bg-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <ButtonIcon size={15} />
            </button>
            <input
              ref={rangeRef}
              type="range"
              min="0"
              max="1"
              step="0.001"
              defaultValue={reduced ? 1 : 0}
              onInput={onSeek}
              aria-label="Build progress"
              className="kitchen-range flex-1 min-w-0 accent-[var(--accent)]"
            />
          </div>
        </>
      )}
    </div>
  )
}
