import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { lowEnd, pixelRatio } from '../lowEnd'

// The quantum sphere: 3,200 points on a sphere, coloured by the interference of
// three drifting wave sources, with the odd point tunnelling to the far side.
// Moved out of Hero.jsx unchanged except for colour, which now follows the
// page's light or dark scheme.

const rgb01 = (css) => {
  const m = css.match(/[\d.]+/g) || ['0', '0', '0']
  return m.slice(0, 3).map(v => Number(v) / 255)
}

// The page tokens are light-dark() pairs, so the resolved colours are read off
// a probe element rather than the custom properties themselves.
function readScheme() {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--accent);background-color:var(--paper);border:1px solid var(--ink)'
  document.body.appendChild(probe)
  const cs = getComputedStyle(probe)
  const accent = rgb01(cs.color)
  const paper  = rgb01(cs.backgroundColor)
  const ink    = rgb01(cs.borderTopColor)
  probe.remove()
  const lum = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2]
  return { dark: lum < 0.5, paper, accent, ink }
}

// Fires when the system scheme changes or the toggle rewrites the meta.
export function watchScheme(fn) {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const meta = document.querySelector('meta[name="color-scheme"]')
  const mo = new MutationObserver(fn)
  if (meta) mo.observe(meta, { attributes: true, attributeFilter: ['content'] })
  mq.addEventListener('change', fn)
  return () => { mo.disconnect(); mq.removeEventListener('change', fn) }
}

// backdrop: drawn faint behind the Bloch sphere; it only dephases (no relaxing points), so the Bloch points stay the data
export default function QuantumSphere({ labRef, backdrop = false }) {
  const canvasRef = useRef(null)
  const mouseRef  = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let raf
    let disposed = false
    let disposeThree = null

    import('three').then(THREE => {
      if (disposed) return

      const W = canvas.offsetWidth
      const H = canvas.offsetHeight

      const isMobile = window.innerWidth < 768
      const scene  = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(isMobile ? 45 : 55, W / H, 0.1, 100)
      camera.position.z = isMobile ? 6.5 : 3.8
      camera.position.y = 0.3
      if (backdrop) {
        // the Bloch sphere's camera, so the two share a centre
        camera.fov = 40
        camera.position.set(0, 0.9, 5.2)
        camera.lookAt(0, 0, 0)
        camera.updateProjectionMatrix()
      }

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
      renderer.setSize(W, H)
      renderer.setPixelRatio(pixelRatio())

      const N   = lowEnd() ? 1800 : 3200
      const pos = new Float32Array(N * 3)
      const col = new Float32Array(N * 3)

      const goldenAngle = Math.PI * (1 + Math.sqrt(5))
      const R = 1.25

      for (let i = 0; i < N; i++) {
        const theta = Math.acos(1 - 2 * (i + 0.5) / N)
        const angle = goldenAngle * i
        const r     = R + (Math.random() - 0.5) * 0.2

        pos[i * 3]     = r * Math.sin(theta) * Math.cos(angle)
        pos[i * 3 + 1] = r * Math.sin(theta) * Math.sin(angle)
        pos[i * 3 + 2] = r * Math.cos(theta)
      }

      const base = pos.slice()
      const orig = pos.slice()   // where each point started; the replay puts them back between steps
      let labEpoch = 0
      // Decay step: each point holds |1> until the measured T1 curve drops below its own threshold, then
      // relaxes; the measured T2 curve scrambles the wave pattern into noise as phase coherence is lost.
      const thresh = new Float32Array(N).map(() => Math.random())
      const noisePh = new Float32Array(N).map(() => Math.random() * Math.PI * 2)
      const excited = new Uint8Array(N).fill(1)

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('color',    new THREE.BufferAttribute(col, 3))

      const mat = new THREE.PointsMaterial({
        size:            0.020,
        vertexColors:    true,
        transparent:     true,
        opacity:         0.70,
        blending:        THREE.AdditiveBlending,   // swapped to normal on light paper (applyScheme)
        depthWrite:      false,
        sizeAttenuation: true,
      })

      const pts = new THREE.Points(geo, mat)
      if (backdrop) pts.scale.setScalar(1.12)   // a little outside the Bloch sphere, framing it
      scene.add(pts)


      // On dark the crimson glows additively, as it always has. Additive light
      // vanishes on light paper, so there the points are ink laid down: a mix
      // from the paper colour toward the accent, normal blending.
      let started = false
      const scheme = { dark: true, paper: [1, 1, 1], accent: [0.6, 0.12, 0.2], ink: [0.1, 0.1, 0.1] }
      const applyScheme = () => {
        const s = readScheme()
        Object.assign(scheme, s)
        mat.blending = s.dark ? THREE.AdditiveBlending : THREE.NormalBlending
        mat.opacity  = (s.dark ? 0.70 : 0.9) * (backdrop ? 0.5 : 1)
        mat.size     = s.dark ? 0.020 : 0.026
        mat.needsUpdate = true
        if (started && still) animate()   // reduced motion draws one frame; redraw it in the new colours
      }
      const offScheme = watchScheme(applyScheme)

      const LAMBDA = 0.88
      const K      = (2 * Math.PI) / LAMBDA
      const OMEGA  = 0.85
      const src = [
        [ 0,              R,       0 ],
        [ R * 0.866, -R * 0.5,    0 ],
        [-R * 0.866, -R * 0.5,    0 ],
      ]
      const srcV = src.map(() => [
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.005,
        (Math.random() - 0.5) * 0.005,
      ])

      const tunnelProg = new Float32Array(N)
      const tunnelDest = new Float32Array(N * 3)
      const TUNNEL_RATE = 0.000010

      let t   = 0
      const rot = { x: 0, y: 0 }
      const still = prefersReducedMotion()

      let visibleSphere = false
      const obsS = new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !visibleSphere) {
          t += 3 + Math.random() * 10
        }
        visibleSphere = e.isIntersecting
      }, { threshold: 0 })
      obsS.observe(canvas)

      const animate = () => {
        if (!still) raf = requestAnimationFrame(animate)
        if (!visibleSphere && !still) return

        t += 0.007

        rot.x += (-mouseRef.current.y * 0.22 - rot.x) * 0.04
        rot.y += ( mouseRef.current.x * 0.40 - rot.y) * 0.04

        for (let j = 0; j < 3; j++) {
          srcV[j][0] += (Math.random() - 0.5) * 0.0012
          srcV[j][1] += (Math.random() - 0.5) * 0.0012
          srcV[j][2] += (Math.random() - 0.5) * 0.0012
          for (let k = 0; k < 3; k++) srcV[j][k] = Math.max(-0.014, Math.min(0.014, srcV[j][k]))
          src[j][0] += srcV[j][0]
          src[j][1] += srcV[j][1]
          src[j][2] += srcV[j][2]
          const len = Math.sqrt(src[j][0]**2 + src[j][1]**2 + src[j][2]**2)
          src[j][0] = src[j][0] / len * R
          src[j][1] = src[j][1] / len * R
          src[j][2] = src[j][2] / len * R
        }

        const p = geo.attributes.position.array
        const c = geo.attributes.color.array

        const lab = labRef?.current
        if (lab && lab.epoch !== labEpoch) {
          // Reset: the qubits are prepared again in |1>
          labEpoch = lab.epoch
          base.set(orig)
          tunnelProg.fill(0)
          excited.fill(1)
          // a fresh draw: which points relax first, how each one's phase wanders, where the waves start
          for (let i = 0; i < N; i++) { thresh[i] = Math.random(); noisePh[i] = Math.random() * Math.PI * 2 }
          for (const v of srcV) for (let k = 0; k < 3; k++) v[k] = (Math.random() - 0.5) * 0.005
          t += Math.random() * 20
        }
        const decay = lab && lab.decay
        if (decay && !backdrop) {
          for (let i = 0; i < N; i++) {
            if (excited[i] && thresh[i] >= decay.p1) {
              excited[i] = 0
              if (tunnelProg[i] !== 0) continue
              const spread = 0.85 + Math.random() * 0.3
              tunnelProg[i] = 0.001
              tunnelDest[i * 3] = orig[i * 3] * spread
              tunnelDest[i * 3 + 1] = -Math.abs(orig[i * 3 + 1]) * spread
              tunnelDest[i * 3 + 2] = orig[i * 3 + 2] * spread
            }
          }
        }
        const coh = decay ? decay.coh : 1

        for (let i = 0; i < N; i++) {
          const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2]

          if (!lab && tunnelProg[i] === 0 && Math.random() < TUNNEL_RATE) {
            tunnelProg[i] = 0.001
            const spread         = 0.7 + Math.random() * 0.6
            tunnelDest[i * 3]     = -bx * spread
            tunnelDest[i * 3 + 1] = -by * spread
            tunnelDest[i * 3 + 2] = -bz * spread
          }

          let psi = 0
          for (const s of src) {
            const dx = bx - s[0], dy = by - s[1], dz = bz - s[2]
            psi += Math.sin(Math.sqrt(dx*dx + dy*dy + dz*dz) * K - OMEGA * t)
          }
          psi /= 3
          // dephasing: as coherence goes, each point's wave drifts off on a phase of its own
          if (coh < 1) psi = coh * psi + (1 - coh) * Math.sin(noisePh[i] + t * 3.1 + i * 0.37)

          const amp = (psi + 1) * 0.5
          let cr, cg, cb
          if (scheme.dark) {
            cr = 0.15 + amp * 0.85
            cg = amp * 0.10
            cb = (1 - amp) * 0.07
          } else {
            // troughs in graphite, crests in crimson, never fainter than half-strength ink
            const k = 0.5 + amp * 0.5
            const tr = scheme.ink[0] + (scheme.accent[0] - scheme.ink[0]) * amp
            const tg = scheme.ink[1] + (scheme.accent[1] - scheme.ink[1]) * amp
            const tb = scheme.ink[2] + (scheme.accent[2] - scheme.ink[2]) * amp
            cr = scheme.paper[0] + (tr - scheme.paper[0]) * k
            cg = scheme.paper[1] + (tg - scheme.paper[1]) * k
            cb = scheme.paper[2] + (tb - scheme.paper[2]) * k
          }

          const jitter = amp * 0.055
          let px = bx + jitter * Math.sin(t * 1.4 + i * 0.019)
          let py = by + jitter * Math.cos(t * 1.1 + i * 0.027)
          let pz = bz + jitter * Math.sin(t * 0.9 + i * 0.033)

          if (tunnelProg[i] > 0) {
            tunnelProg[i] += 0.016

            if (tunnelProg[i] < 1.0) {
              const fade = 1 - tunnelProg[i]
              cr *= fade * fade; cg *= fade * fade; cb *= fade * fade
              const shrink = 1 - tunnelProg[i] * 0.6
              px = bx * shrink; py = by * shrink; pz = bz * shrink

            } else if (tunnelProg[i] < 1.04) {
              base[i * 3]     = tunnelDest[i * 3]
              base[i * 3 + 1] = tunnelDest[i * 3 + 1]
              base[i * 3 + 2] = tunnelDest[i * 3 + 2]
              px = base[i * 3]; py = base[i * 3 + 1]; pz = base[i * 3 + 2]
              cr = cg = cb = 0

            } else if (tunnelProg[i] < 2.0) {
              const flash = Math.sin((tunnelProg[i] - 1.04) / 0.96 * Math.PI)
              cr = Math.min(1, cr + flash * 0.9)
              cg = Math.min(0.5, cg + flash * 0.4)
              cb = Math.min(0.2, cb + flash * 0.15)
              px = base[i * 3]; py = base[i * 3 + 1]; pz = base[i * 3 + 2]

            } else {
              tunnelProg[i] = 0
            }
          }

          p[i * 3] = px; p[i * 3 + 1] = py; p[i * 3 + 2] = pz
          c[i * 3] = cr; c[i * 3 + 1] = cg; c[i * 3 + 2] = cb
        }

        geo.attributes.position.needsUpdate = true
        geo.attributes.color.needsUpdate    = true


        pts.rotation.y = t * 0.10 + rot.y
        pts.rotation.x = Math.sin(t * 0.07) * 0.12 + rot.x

        renderer.render(scene, camera)
      }
      applyScheme()
      started = true
      animate()

      const ro = new ResizeObserver(() => {
        const W = canvas.offsetWidth, H = canvas.offsetHeight
        camera.aspect = W / H
        camera.updateProjectionMatrix()
        renderer.setSize(W, H)
        if (still) renderer.render(scene, camera)
      })
      ro.observe(canvas)

      const onMove = e => {
        const r = canvas.getBoundingClientRect()
        mouseRef.current.x = ((e.clientX - r.left) / r.width)  * 2 - 1
        mouseRef.current.y = ((e.clientY - r.top)  / r.height) * 2 - 1
      }
      window.addEventListener('mousemove', onMove)

      disposeThree = () => {
        offScheme()
        cancelAnimationFrame(raf)
        obsS.disconnect()
        ro.disconnect()
        window.removeEventListener('mousemove', onMove)
        renderer.dispose()
        geo.dispose()
        mat.dispose()
      }
    })

    return () => {
      disposed = true
      disposeThree?.()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}
