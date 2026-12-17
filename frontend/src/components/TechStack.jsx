import { useEffect, useRef, useState, useMemo } from 'react'
import { List, Globe } from 'lucide-react'
import NeuralBrainBg from './NeuralBrainBg'
import { uiState } from '../battleState'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const CDN = 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons'

const TECHS = [
  { name: 'React', group: 'Frontend',        img: 'react/react-original.svg',                                    projects: ['Virtual Counselor', 'CougarPark', 'Gudino Woodworking', 'Apparel Platform', 'Portfolio'] },
  { name: 'TypeScript', group: 'Languages',   img: 'typescript/typescript-original.svg',                           projects: ['Apparel Platform', 'Brain MCP'] },
  { name: 'JavaScript', group: 'Languages',   img: 'javascript/javascript-original.svg',                           projects: ['Portfolio', 'Gudino Woodworking'] },
  { name: 'Python', group: 'Languages',       img: 'python/python-original.svg',                                   projects: ['CougarPark', 'Virtual Counselor'] },
  { name: 'Swift', group: 'Languages',        img: 'swift/swift-original.svg',                                     projects: ['Gudino Woodworking'] },
  { name: 'Docker', group: 'Infrastructure',       img: 'docker/docker-original.svg',                                   projects: ['Virtual Counselor', 'Gudino Woodworking', 'Apparel Platform'] },
  { name: 'Node.js', group: 'Backend',      img: 'nodejs/nodejs-original.svg',                                   projects: ['Apparel Platform', 'Brain MCP', 'Gudino Woodworking'] },
  { name: 'Go', group: 'Languages',           img: 'go/go-original-wordmark.svg',                                  projects: [],                                                              note: 'Coursework' },
  { name: 'Java', group: 'Languages',         img: 'java/java-original.svg',                                       projects: [],                                                              note: 'Coursework' },
  { name: 'Three.js', group: 'Frontend',     img: 'threejs/threejs-original.svg',        invert: true,            projects: ['Gudino Woodworking', 'Brain MCP', 'Portfolio'] },
  { name: 'Vite', group: 'Frontend',         img: 'vitejs/vitejs-original.svg',                                   projects: ['Portfolio'] },
  { name: 'Express', group: 'Backend',      img: 'express/express-original.svg',        invert: true,            projects: ['Brain MCP', 'Gudino Woodworking', 'Virtual Counselor'] },
  { name: 'FastAPI', group: 'Backend',      img: 'fastapi/fastapi-original.svg',                                 projects: ['CougarPark'] },
  { name: 'Tailwind', group: 'Frontend',     img: 'tailwindcss/tailwindcss-original.svg',                        projects: ['Portfolio', 'Virtual Counselor', 'CougarPark', 'Gudino Woodworking', 'Brain MCP'] },
  { name: 'Git', group: 'Infrastructure',          img: 'git/git-original.svg',                                         projects: ['Virtual Counselor', 'CougarPark', 'Brain MCP', 'Gudino Woodworking', 'Portfolio'] },
  { name: 'Linux', group: 'Infrastructure',        img: 'linux/linux-original.svg',                                     projects: [],                                                              note: 'Self-hosted infrastructure' },
  { name: 'pandas', group: 'Data science',       img: 'pandas/pandas-original.svg',                                   projects: ['CougarPark', 'Virtual Counselor'] },
  { name: 'SQLite', group: 'Databases',       img: 'sqlite/sqlite-original.svg',                                   projects: ['Virtual Counselor', 'Gudino Woodworking'] },
  { name: 'Jupyter', group: 'Data science',      img: 'jupyter/jupyter-original.svg',                                 projects: ['CougarPark'] },
  { name: 'scikit-learn', group: 'Data science', img: 'scikitlearn/scikitlearn-original.svg',                        projects: ['CougarPark'] },
  { name: 'Nginx', group: 'Infrastructure',        img: 'nginx/nginx-original.svg',                                     projects: ['Virtual Counselor', 'Gudino Woodworking'] },
  { name: 'AWS', group: 'Infrastructure',          img: 'amazonwebservices/amazonwebservices-plain-wordmark.svg',       projects: [],                                                              note: 'Self-study' },
  { name: 'Cloudflare', group: 'Infrastructure',   img: 'cloudflare/cloudflare-original.svg',                          projects: ['Virtual Counselor', 'Gudino Woodworking'] },
  { name: 'Haskell', group: 'Languages',      img: 'haskell/haskell-original.svg',                                projects: [],                                                              note: 'Coursework' },
  { name: 'N8N', group: 'Services',          img: null,                                                           projects: ['Virtual Counselor'] },
  { name: 'Twilio', group: 'Services',       img: 'twilio/twilio-original.svg',                                   projects: ['Gudino Woodworking'] },
  { name: 'ZeptoMail', group: 'Services',    img: null,                                                           projects: ['Gudino Woodworking'] },
  { name: 'NestJS', group: 'Backend',       img: 'nestjs/nestjs-original.svg',                                   projects: ['Apparel Platform'] },
  { name: 'Prisma', group: 'Backend',       img: 'prisma/prisma-original.svg',          invert: true,            projects: ['Apparel Platform'] },
  { name: 'PostgreSQL', group: 'Databases',   img: 'postgresql/postgresql-original.svg',                          projects: ['Apparel Platform'] },
  { name: 'Redis', group: 'Databases',        img: 'redis/redis-original.svg',                                     projects: ['Apparel Platform'] },
  { name: 'BullMQ', group: 'Backend',       img: null,                                                           projects: ['Apparel Platform'] },
  { name: 'Stripe', group: 'Services',       img: null,                                                           projects: ['Apparel Platform'] },
  { name: 'Jest', group: 'Testing',         img: 'jest/jest-plain.svg',                                          projects: ['Apparel Platform'] },
  { name: 'Vitest', group: 'Testing',       img: 'vitest/vitest-original.svg',                                   projects: ['Apparel Platform'] },
  { name: 'GitHub Actions', group: 'Infrastructure', img: 'githubactions/githubactions-original.svg',                   projects: ['Apparel Platform'] },
  { name: 'Web3Forms', group: 'Services',    img: null,                                                           projects: ['Portfolio'] },
]

const GROUPS = ['Languages', 'Frontend', 'Backend', 'Databases', 'Infrastructure', 'Services', 'Testing', 'Data science']

function fibonacciSphere(n) {
  const pts    = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const t = golden * i
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r])
  }
  return pts
}

export default function TechStack({ embedded = false }) {
  const itemRefs   = useRef([])
  const outerRef   = useRef(null)
  const rotRef     = useRef({ x: 0.3, y: 0 })
  const velRef     = useRef({ x: 0, y: 0 })
  const dragRef    = useRef(null)
  const selRef     = useRef(null)
  const rafRef      = useRef(null)
  const visibleRef  = useRef(false)

  const [selected, setSelected]   = useState(null)
  const [hintVisible, setHintVisible] = useState(true)
  const [view, setView]           = useState('sphere') // 'sphere' | 'list'
  const [reduced]                 = useState(prefersReducedMotion)

  const bases = useMemo(() => fibonacciSphere(TECHS.length), [])

  useEffect(() => { selRef.current = selected }, [selected])

  useEffect(() => {
    if (!outerRef.current) return
    const obs = new IntersectionObserver(
      ([entry]) => { visibleRef.current = entry.isIntersecting },
      { threshold: 0 }
    )
    obs.observe(outerRef.current)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    let last = 0

    const frame = (ts) => {
      rafRef.current = requestAnimationFrame(frame)
      if (!visibleRef.current) return

      const dt = Math.min((ts - last) / 16.67, 3)
      last = ts

      if (!dragRef.current) {
        velRef.current.x *= 0.93
        velRef.current.y *= 0.93
        rotRef.current.x += velRef.current.x
        rotRef.current.y += velRef.current.y
        // idle drift; dragging still works with reduced motion on
        if (!reduced) rotRef.current.y += 0.0025 * dt
      }

      const size   = outerRef.current?.offsetWidth ?? 380
      // a narrower sphere on phones keeps the widest tiles inside the screen
      const dynR   = size * (size < 360 ? 0.38 : 0.442)
      const dynFOV = size * 1.47

      const rx   = rotRef.current.x
      const ry   = rotRef.current.y
      const cosX = Math.cos(rx), sinX = Math.sin(rx)
      const cosY = Math.cos(ry), sinY = Math.sin(ry)
      const sel  = selRef.current

      for (let i = 0; i < TECHS.length; i++) {
        const el = itemRefs.current[i]
        if (!el) continue

        const [bx, by, bz] = bases[i]
        const x1 =  bx * cosY + bz * sinY
        const z1 = -bx * sinY + bz * cosY
        const y2 =  by * cosX - z1 * sinX
        const z2 =  by * sinX + z1 * cosX

        const proj  = dynFOV / (dynFOV + z2 * dynR)
        const px    = x1 * dynR * proj
        const py    = y2 * dynR * proj
        const depth = (z2 + 1) / 2

        const isSel = sel === TECHS[i].name
        let opacity, sc

        if (!sel) {
          opacity = 0.28 + depth * 0.72
          sc      = (0.62 + depth * 0.38) * proj
        } else if (isSel) {
          opacity = 1
          sc      = (0.62 + depth * 0.38) * proj * 1.18
        } else {
          opacity = 0.06 + depth * 0.14
          sc      = (0.62 + depth * 0.38) * proj * 0.88
        }

        el.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px)) scale(${sc})`
        el.style.opacity   = opacity.toFixed(3)
        el.style.zIndex    = Math.round(depth * 100) + (isSel ? 200 : 0)
      }

    }

    rafRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafRef.current)
  }, [bases, reduced])

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current) return
      const dx = e.clientX - dragRef.current.x
      const dy = e.clientY - dragRef.current.y
      dragRef.current = { x: e.clientX, y: e.clientY }
      rotRef.current.y += dx * 0.005
      rotRef.current.x += dy * 0.005
      velRef.current.y  = dx * 0.005
      velRef.current.x  = dy * 0.005
    }
    const onUp = () => { dragRef.current = null; uiState.sphereDragging = false }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup',   onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup',   onUp)
      window.removeEventListener('pointercancel', onUp)
      uiState.sphereDragging = false
    }
  }, [])

  const selTech = TECHS.find(t => t.name === selected)

  return (
    <section id={embedded ? undefined : 'techstack'} className={`relative overflow-hidden ${embedded ? 'px-4 pt-6 pb-10' : 'pt-20 pb-48 sm:py-28 px-5 sm:px-6'}`}>
      <div className="absolute inset-0 bg-zinc-950" />
      <NeuralBrainBg />
      <div className="absolute inset-0 bg-radial-fade pointer-events-none" />

      <div className="relative max-w-5xl mx-auto">
        <div className="text-center mb-10">
          {!embedded && <>
          <p className="section-label justify-center flex">// tech stack</p>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-100">
            TECH <span className="gradient-text">STACK</span>
          </h2>
          </>}
          {view === 'sphere' ? (
            <p className="text-zinc-400 text-sm mt-3">
              <span className="hidden sm:inline">Drag</span>
              <span className="sm:hidden">Swipe</span>
              {' '}to rotate &middot;{' '}
              <span className="hidden sm:inline">click</span>
              <span className="sm:hidden">tap</span>
              {' '}a tech to see where it&apos;s used
            </p>
          ) : (
            <p className="text-zinc-400 text-sm mt-3">
              <span className="hidden sm:inline">Click</span>
              <span className="sm:hidden">Tap</span>
              {' '}a tech to see where it&apos;s used
            </p>
          )}
          <button
            onClick={() => setView(v => (v === 'sphere' ? 'list' : 'sphere'))}
            aria-pressed={view === 'list'}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 bg-zinc-950/70 font-mono text-xs text-zinc-200 hover:border-wsu-400 hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-wsu-400"
          >
            {view === 'sphere' ? <List size={14} /> : <Globe size={14} />}
            {view === 'sphere' ? 'List skills' : 'Back to the sphere'}
          </button>
        </div>

        {view === 'list' && (
          <div className="relative mx-auto max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-950/85 backdrop-blur-sm px-5 sm:px-6 py-2 text-left">
            {GROUPS.map(group => (
              <div key={group} className="py-4 border-b border-zinc-800 last:border-b-0 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-4">
                <h3 className="font-mono text-xs text-zinc-400 mb-2.5 sm:mb-0 sm:pt-2">{group}</h3>
                <ul className="flex flex-wrap gap-2">
                  {TECHS.filter(t => t.group === group).map(tech => {
                    const on = selected === tech.name
                    return (
                      <li key={tech.name}>
                        <button
                          onClick={() => setSelected(prev => (prev === tech.name ? null : tech.name))}
                          aria-pressed={on}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-wsu-400 ${
                            on
                              ? 'border-wsu-500/70 bg-wsu-500/10 text-white'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-600'
                          }`}
                        >
                          {tech.img && (
                            <img
                              src={`${CDN}/${tech.img}`}
                              alt=""
                              className={`w-4 h-4 object-contain ${tech.invert ? 'invert opacity-80' : ''}`}
                              loading="lazy"
                              draggable={false}
                            />
                          )}
                          {tech.name}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div
          ref={outerRef}
          role="region"
          aria-label="Interactive 3D tech stack sphere. Drag to rotate, click a technology to see which projects use it."
          className={`relative mx-auto w-full max-w-[380px] select-none cursor-grab active:cursor-grabbing ${view === 'list' ? 'hidden' : ''}`}
          style={{ aspectRatio: '1 / 1' }}
          onPointerDown={(e) => {
            dragRef.current = { x: e.clientX, y: e.clientY }
            velRef.current  = { x: 0, y: 0 }
            uiState.sphereDragging = true
            setHintVisible(false)
          }}
        >
          <div
            className="absolute inset-0"
            onClick={() => setSelected(null)}
          />

          {/* Mobile swipe hint — fades out after first touch */}
          {hintVisible && (
            <div className="absolute inset-0 flex items-end justify-center pb-4 pointer-events-none sm:hidden z-20">
              <div className="flex flex-col items-center gap-1.5 animate-pulse">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-zinc-400">
                  <path d="M9 3h6M12 3v4M8 7c-2 1-3 3-3 5v4a4 4 0 008 0v-3M16 9v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M8 13h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <span className="font-mono text-xs text-zinc-300">swipe to rotate</span>
              </div>
            </div>
          )}
          {TECHS.map((tech, i) => (
            <div
              key={tech.name}
              ref={el => { itemRefs.current[i] = el }}
              className="absolute"
              style={{ top: '50%', left: '50%', willChange: 'transform, opacity' }}
              onClick={(e) => {
                e.stopPropagation()
                setSelected(prev => prev === tech.name ? null : tech.name)
              }}
            >
              <div
                role="button"
                aria-pressed={selected === tech.name}
                aria-label={tech.name}
                title={tech.projects?.length ? `${tech.name}: used in ${tech.projects.join(', ')}` : tech.note ? `${tech.name}: ${tech.note}` : tech.name}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(prev => prev === tech.name ? null : tech.name) } }}
                className={`
                flex flex-col items-center gap-1 px-2.5 py-2 rounded-xl border cursor-pointer
                transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-wsu-400
                ${selected === tech.name
                  ? 'border-wsu-500/70 bg-wsu-500/10 shadow-[0_0_18px_rgba(220,18,48,0.45)]'
                  : 'border-zinc-800 bg-zinc-900/90 hover:border-zinc-600'
                }
              `}>
                <div className="w-9 h-9 flex items-center justify-center">
                  {tech.img ? (
                    <img
                      src={`${CDN}/${tech.img}`}
                      alt={tech.name}
                      className={`w-8 h-8 object-contain ${tech.invert ? 'invert opacity-80' : ''}`}
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <span className="text-[10px] font-mono font-bold text-zinc-400 text-center leading-tight">{tech.name}</span>
                  )}
                </div>
                <span className={`text-[10px] font-mono text-center leading-tight whitespace-nowrap
                  ${selected === tech.name ? 'text-wsu-400' : 'text-zinc-400'}`}>
                  {tech.name}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className={`min-h-[56px] flex flex-col items-center justify-center ${view === 'list' ? 'mt-6' : 'mt-1'}`}>
          {selTech ? (
            <div className="text-center">
              <p className="font-mono text-xs text-zinc-400 mb-2.5">
                <span className="text-wsu-400">{selTech.name}</span> used in
              </p>
              {selTech.projects.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {selTech.projects.map(p => (
                    <span
                      key={p}
                      className="px-3 py-1 rounded-lg border border-wsu-500/35 bg-wsu-500/[0.08] text-xs font-mono text-zinc-200"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="px-3 py-1 rounded-lg border border-zinc-700 bg-zinc-800/60 text-xs font-mono text-zinc-300">
                  {selTech.note ?? 'Personal use'}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs font-mono text-zinc-400">
              <span className="hidden sm:inline">click</span>
              <span className="sm:hidden">tap</span>
              {' '}any tech to explore
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
