import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import QuantumSphere from './QuantumSphere'
import QuantumLab from './QuantumLab'
import BlochSphere from './BlochSphere'

// ?sphere=bloch shows the Bloch-sphere version (a preview while choosing between the two)
const BLOCH = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sphere') === 'bloch'

// The page's one load moment: the name resolves out of the cipher, letter by
// letter, while the quantum sphere settles beside it. Everything else on the
// page waits for a click.

const CIPHER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const rnd = () => CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)]

// run: bump it to play the decryption again (a click on the name)
function useQuantumLetters(target, { startDelay = 0, charInterval = 210, run = 0 } = {}) {
  // The page is prerendered, so the first render is the plain name (what the HTML carries, readable before any
  // script runs); the decryption starts once the page is live, unless the visitor asked for less motion.
  const [letters, setLetters] = useState(() => target.split('').map(c => ({ char: c, locked: true, cracking: false })))
  const [lockedCount, setLockedCount] = useState(target.length)

  useEffect(() => {
    if (prefersReducedMotion()) return
    setLetters(target.split('').map(c => ({ char: c === ' ' ? c : rnd(), locked: c === ' ', cracking: false })))
    setLockedCount(0)
    let currentLocked = 0
    let scrambleTimer
    let lockTimer
    let done = false

    const t = setTimeout(() => {
      scrambleTimer = setInterval(() => {
        if (done) return
        setLetters(prev => prev.map(l => l.locked ? l : { ...l, char: rnd() }))
      }, 110)

      lockTimer = setInterval(() => {
        const idx = currentLocked
        if (idx >= target.length) {
          clearInterval(lockTimer)
          clearInterval(scrambleTimer)
          done = true
          return
        }
        currentLocked++

        if (target[idx] === ' ') {
          setLockedCount(currentLocked)
          return
        }

        setLetters(prev => {
          const next = [...prev]
          next[idx] = { char: target[idx], locked: true, cracking: true }
          return next
        })
        setLockedCount(currentLocked)

        setTimeout(() => {
          setLetters(prev => {
            const next = [...prev]
            if (next[idx]) next[idx] = { ...next[idx], cracking: false }
            return next
          })
        }, 900)

        if (currentLocked >= target.length) {
          clearInterval(lockTimer)
          clearInterval(scrambleTimer)
          done = true
        }
      }, charInterval)
    }, startDelay)

    return () => {
      done = true
      clearTimeout(t)
      clearInterval(scrambleTimer)
      clearInterval(lockTimer)
    }
  }, [target, startDelay, charInterval, run])

  return { letters, lockedCount }
}

function QuantumWord({ letters, target }) {
  return (
    <span className="relative inline-block" aria-hidden="true">
      {letters.map((l, i) => (
        // The real letter is always the text (stable width; the h1 reads "Jaime
        // Gudino" to crawlers and copy-paste). Unlocked, ::after paints the glyph.
        <span
          key={i}
          className={`relative inline-block ${l.locked ? (l.cracking ? 'animate-quantum-crack' : '') : 'quantum-scramble'}`}
          data-cipher={l.locked ? undefined : l.char}
        >
          {target[i]}
        </span>
      ))}
    </span>
  )
}

const links = [
  { label: 'GitHub',   href: 'https://github.com/gudino27', external: true },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/jaime-gudino', external: true },
  { label: 'Email',    href: 'mailto:jaime@jaimegudino.com' },
  { label: 'Resume',   href: '/resume.pdf', external: true },
]

export default function Hero() {
  const [sphere, setSphere] = useState(false)
  const labRef = useRef({})   // QuantumLab writes the measured decay here; the sphere reads it each frame
  const [run, setRun] = useState(0)
  const first = useQuantumLetters('Jaime',  { startDelay: run ? 0 : 250, charInterval: 170, run })
  const last  = useQuantumLetters('Gudino', { startDelay: run ? 850 : 1100, charInterval: 170, run })

  useEffect(() => {
    // The sphere is three.js (about 230 KB): fetched only after the page itself has finished loading. On a
    // connection that says it is slow or metered, it waits to be asked for.
    const c = navigator.connection
    if (c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))) { setSphere('ask'); return }
    let id
    const go = () => {
      id = typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(() => setSphere(true), { timeout: 3000 }) : setTimeout(() => setSphere(true), 900)
    }
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
    return () => {
      window.removeEventListener('load', go)
      if (typeof cancelIdleCallback !== 'undefined') cancelIdleCallback(id); else clearTimeout(id)
    }
  }, [])

  return (
    <section id="top" className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 px-5 sm:px-8 overflow-hidden">
      <div className="relative max-w-[68rem] mx-auto grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-10 items-center">
        <div>
          <h1
            aria-label="Jaime Gudino"
            title="Decrypt again"
            onClick={() => setRun(r => r + 1)}
            className="font-cond font-semibold text-ink leading-[0.92] tracking-[-0.02em] text-[clamp(3.4rem,11vw,7.5rem)] cursor-pointer select-none"
          >
            <QuantumWord letters={first.letters} target="Jaime" />
            <br />
            <QuantumWord letters={last.letters} target="Gudino" />
          </h1>

          <p className="mt-8 text-[1.3rem] sm:text-[1.45rem] leading-snug text-ink max-w-[40ch]">
            I build web applications, including the software my family&rsquo;s cabinet shop runs on, and I finished my computer science degree at
            Washington State University in December 2026.
          </p>
          <p className="mt-4 text-muted max-w-[58ch]">
            The shop&rsquo;s website, 3D kitchen designer, back office and iPhone app are mine end to end. I am building the online store and production system for a
            print shop, and I led the two-person team behind a nonprofit&rsquo;s volunteer CRM and social-media scheduler, which it
            uses today. At school I worked on retrieval for an advising chatbot and on predicting campus parking. Pullman, Washington; I work
            in English and Spanish.
          </p>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {links.map(l => (
              <li key={l.label}>
                <a
                  href={l.href}
                  {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="text-accent underline"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="w-full max-w-[26rem] mx-auto lg:max-w-none">
          <div className="relative aspect-square w-full" aria-hidden={sphere === 'ask' ? undefined : 'true'}>
            {sphere === 'ask' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button type="button" onClick={() => setSphere(true)} className="rounded-md border border-rule px-4 py-2 text-sm text-ink hover:border-ink">
                  Show the quantum sphere (about 230 KB)
                </button>
              </div>
            )}
            {sphere === true && BLOCH && <QuantumSphere labRef={labRef} backdrop />}
            {sphere === true && (BLOCH ? <BlochSphere labRef={labRef} /> : <QuantumSphere labRef={labRef} />)}
          </div>
          <QuantumLab labRef={labRef} bloch={BLOCH} />
        </div>
      </div>
    </section>
  )
}
