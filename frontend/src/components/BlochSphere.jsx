import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { watchScheme } from './QuantumSphere'
import { lowEnd, pixelRatio } from '../lowEnd'

// The Bloch sphere: the textbook picture of one qubit. A point on the sphere is
// a state: the north pole is |0>, the south pole |1>, and the angle around the
// vertical axis is the qubit's phase. Here every point is one qubit of an
// ensemble, all prepared in the same state (on the equator, one phase), then
// left alone. The two decays measured on ibm_kingston (QuantumLab passes them in
// as labRef.current.decay = { p1, coh }) move them:
//   T2, dephasing: each qubit's phase wanders off by its own random amount. The
//     spread grows so the ensemble's coherence, |mean of e^(i phi)|, equals the
//     measured value: for a normal spread sigma that is exp(-sigma^2 / 2), so
//     sigma = sqrt(-2 ln coh). The cluster fans out around the axis.
//   T1, relaxation: a qubit drops to |0> when the measured share still excited
//     falls below its own random threshold (the "quantum jump" picture of decay).
// Which qubits jump first and which way each phase wanders are random, drawn
// again on every reset; the ensemble always follows the measured curves.

const N = typeof navigator !== 'undefined' && lowEnd() ? 800 : 1400
const THETA0 = Math.PI / 2   // prepared on the equator, |+>, as the T2 run did (an H gate)
const PHI0 = -0.6                      // its phase, facing the viewer a little to the left

const rgb01 = (css) => (css.match(/[\d.]+/g) || ['0', '0', '0']).slice(0, 3).map(v => Number(v) / 255)
function readScheme() {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--accent);background-color:var(--paper);border:1px solid var(--ink)'
  document.body.appendChild(probe)
  const cs = getComputedStyle(probe)
  const s = { accent: rgb01(cs.color), paper: rgb01(cs.backgroundColor), ink: rgb01(cs.borderTopColor) }
  probe.remove()
  s.dark = 0.2126 * s.paper[0] + 0.7152 * s.paper[1] + 0.0722 * s.paper[2] < 0.5
  return s
}

// a standard normal draw
const gauss = () => {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export default function BlochSphere({ labRef }) {
  const canvasRef = useRef(null)
  const labelsRef = useRef(null)
  const mouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let raf, disposed = false, disposeThree = null

    import('three').then(THREE => {
      if (disposed) return
      const W = canvas.offsetWidth, H = canvas.offsetHeight
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100)
      camera.position.set(0, 0.9, 5.2)
      camera.lookAt(0, 0, 0)
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
      renderer.setSize(W, H)
      renderer.setPixelRatio(pixelRatio())

      const R = 1.28
      const world = new THREE.Group()
      scene.add(world)

      // the sphere's frame: equator, two meridians, the |0>-|1> axis
      const frameMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.35 })
      const circle = (rot) => {
        const pts = []
        for (let k = 0; k <= 128; k++) { const a = (k / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)) }
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), frameMat)
        l.rotation.set(...rot)
        world.add(l)
        return l
      }
      const frame = [circle([0, 0, 0]), circle([Math.PI / 2, 0, 0]), circle([Math.PI / 2, 0, Math.PI / 2])]
      const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -R * 1.12, 0), new THREE.Vector3(0, R * 1.12, 0)]), frameMat)
      world.add(axis)

      // the ensemble
      const pos = new Float32Array(N * 3)
      const col = new Float32Array(N * 3)
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
      const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true })
      const pts = new THREE.Points(geo, mat)
      world.add(pts)

      // per-qubit randomness, redrawn on every reset
      const z = new Float32Array(N)          // which way and how far this qubit's phase wanders
      const thresh = new Float32Array(N)     // when it relaxes
      const prepT = new Float32Array(N)      // small preparation spread, so the start reads as a cluster
      const prepP = new Float32Array(N)
      const jumpAt = new Float32Array(N)     // frame clock when it relaxed (-1: not yet)
      const jumpPhi = new Float32Array(N)
      const draw = () => {
        for (let i = 0; i < N; i++) {
          z[i] = gauss(); thresh[i] = Math.random()
          prepT[i] = gauss() * 0.05; prepP[i] = gauss() * 0.05
          jumpAt[i] = -1
        }
      }
      draw()
      let epoch = labRef?.current?.epoch
      let clock = 0

      const scheme = { dark: true, accent: [0.93, 0.49, 0.56], paper: [0.1, 0.1, 0.12], ink: [0.9, 0.9, 0.9] }
      const applyScheme = () => {
        Object.assign(scheme, readScheme())
        mat.blending = scheme.dark ? THREE.AdditiveBlending : THREE.NormalBlending
        mat.opacity = scheme.dark ? 0.85 : 0.9
        mat.needsUpdate = true
        frameMat.color.setRGB(...scheme.ink)
        frameMat.opacity = scheme.dark ? 0.28 : 0.35
        if (labelsRef.current) labelsRef.current.style.color = `rgb(${scheme.ink.map(v => Math.round(v * 255)).join(',')})`
      }
      applyScheme()
      const offScheme = watchScheme(applyScheme)

      const still = prefersReducedMotion()
      let visible = true
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
      io.observe(canvas)
      const rot = { x: 0, y: 0 }

      const frameFn = () => {
        if (!still) raf = requestAnimationFrame(frameFn)
        if (!visible && !still) return
        clock += 1
        const lab = labRef?.current
        if (lab && lab.epoch !== epoch) { epoch = lab.epoch; draw() }
        const d = (lab && lab.decay) || { p1: 1, coh: 1 }
        const sigma = Math.sqrt(-2 * Math.log(Math.max(1e-4, Math.min(1, d.coh))))

        for (let i = 0; i < N; i++) {
          let th, ph, glow = 0
          if (jumpAt[i] < 0 && thresh[i] >= d.p1) { jumpAt[i] = clock; jumpPhi[i] = PHI0 + prepP[i] + z[i] * sigma }
          if (jumpAt[i] >= 0) {
            // relaxed: slides up to |0> over ~40 frames, then rests near the pole
            const k = Math.min(1, (clock - jumpAt[i]) / 40)
            const e = 1 - (1 - k) * (1 - k)
            th = (THETA0 + prepT[i]) * (1 - e) + Math.abs(prepT[i]) * 0.6 * e
            ph = jumpPhi[i]
            glow = 1 - k
          } else {
            th = THETA0 + prepT[i]
            ph = PHI0 + prepP[i] + z[i] * sigma
          }
          // Bloch coordinates: |0> at the top (y up), phase around the vertical axis
          pos[i * 3] = R * Math.sin(th) * Math.cos(ph)
          pos[i * 3 + 1] = R * Math.cos(th)
          pos[i * 3 + 2] = R * Math.sin(th) * Math.sin(ph)
          for (let q = 0; q < 3; q++) {
            const base = scheme.accent[q]
            const hot = scheme.dark ? 1 : scheme.ink[q]
            col[i * 3 + q] = base + (hot - base) * glow * 0.8
          }
        }
        geo.attributes.position.needsUpdate = true
        geo.attributes.color.needsUpdate = true

        rot.x += (-mouseRef.current.y * 0.15 - rot.x) * 0.04
        rot.y += (mouseRef.current.x * 0.35 - rot.y) * 0.04
        world.rotation.y = 0.25 + rot.y + (still ? 0 : Math.sin(clock * 0.002) * 0.15)
        world.rotation.x = rot.x
        renderer.render(scene, camera)

        // |0> and |1> labels follow the poles
        if (labelsRef.current) {
          const put = (el, y) => {
            const v = new THREE.Vector3(0, y, 0).applyMatrix4(world.matrixWorld).project(camera)
            el.style.transform = `translate(${((v.x + 1) / 2) * canvas.offsetWidth}px, ${((1 - v.y) / 2) * canvas.offsetHeight}px) translate(-50%, -50%)`
          }
          put(labelsRef.current.children[0], R * 1.26)
          put(labelsRef.current.children[1], -R * 1.26)
        }
      }
      frameFn()

      const ro = new ResizeObserver(() => {
        const W = canvas.offsetWidth, H = canvas.offsetHeight
        camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setSize(W, H)
        if (still) frameFn()
      })
      ro.observe(canvas)
      const onMove = e => {
        const r = canvas.getBoundingClientRect()
        mouseRef.current.x = ((e.clientX - r.left) / r.width) * 2 - 1
        mouseRef.current.y = ((e.clientY - r.top) / r.height) * 2 - 1
      }
      window.addEventListener('mousemove', onMove)

      disposeThree = () => {
        offScheme(); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect()
        window.removeEventListener('mousemove', onMove)
        renderer.dispose(); geo.dispose(); mat.dispose(); frameMat.dispose()
        frame.forEach(l => l.geometry.dispose()); axis.geometry.dispose()
      }
    })
    return () => { disposed = true; disposeThree?.() }
  }, [labRef])

  return (
    <>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div ref={labelsRef} className="absolute inset-0 pointer-events-none font-mono text-sm" aria-hidden="true">
        <span className="absolute left-0 top-0">|0⟩</span>
        <span className="absolute left-0 top-0">|1⟩</span>
      </div>
    </>
  )
}
