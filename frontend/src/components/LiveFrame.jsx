import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, MousePointerClick } from 'lucide-react'

// A live site inside a browser-window frame. The page is laid out at a desktop
// size and scaled down to the card, so it reads as the real app in miniature.
// It ignores the pointer until asked: an embedded map would otherwise swallow
// the wheel and trap the page scroll.
const BASE_W = 1280

// baseH: the height the page is laid out at; a page shorter than 800 at
// 1280 wide (the swarm simulator) would leave an empty band under it.
export default function LiveFrame({ src, title, host, baseH = 800 }) {
  const BASE_H = baseH
  const viewRef = useRef(null)
  const [near, setNear]     = useState(false)
  const [scale, setScale]   = useState(0.4)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = viewRef.current
    const ro = new ResizeObserver(() => setScale(el.clientWidth / BASE_W))
    ro.observe(el)
    // load when close to the screen; hand the pointer back once it has left
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true)
      else setActive(false)
    }, { rootMargin: '400px 0px' })
    io.observe(el)
    return () => { ro.disconnect(); io.disconnect() }
  }, [])

  useEffect(() => {
    if (!active) return
    const onKey = (e) => { if (e.key === 'Escape') setActive(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  return (
    <div className="w-full overflow-hidden rounded-md border border-rule bg-surface">
      <div className="flex items-center gap-2 px-3 py-2 bg-paper border-b border-rule">
        <span className="w-2.5 h-2.5 rounded-full bg-rule" aria-hidden="true" />
        <span className="w-2.5 h-2.5 rounded-full bg-rule" aria-hidden="true" />
        <span className="w-2.5 h-2.5 rounded-full bg-rule" aria-hidden="true" />
        <span className="ml-2 min-w-0 font-mono text-xs text-muted truncate">{host}</span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto shrink-0 flex items-center gap-1 font-mono text-xs text-muted hover:text-ink no-underline transition-colors"
        >
          Open <ArrowUpRight size={12} />
        </a>
      </div>

      <div ref={viewRef} className="relative w-full overflow-hidden" style={{ aspectRatio: `${BASE_W} / ${BASE_H}` }}>
        {near && (
          <iframe
            src={src}
            title={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            tabIndex={active ? 0 : -1}
            // absolute, so the frame's 1280px never widens the layout it is measured from
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: BASE_W,
              height: BASE_H,
              border: 0,
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
              pointerEvents: active ? 'auto' : 'none',
            }}
          />
        )}

        {/* Phones: the scaled app is too small to operate, so the frame opens it */}
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${title} in a new tab`}
          className="absolute inset-0 flex items-end justify-center pb-3 sm:hidden"
        >
          <span className="flex items-center gap-2 font-mono text-xs text-zinc-100 bg-zinc-950/85 border border-zinc-600 rounded-lg px-3 py-1.5">
            Tap to open <ArrowUpRight size={13} />
          </span>
        </a>

        {!active && (
          <button
            onClick={() => setActive(true)}
            className="group absolute inset-0 hidden sm:flex items-end justify-center pb-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <span className="flex items-center gap-2 font-mono text-xs text-zinc-100 bg-zinc-950/85 border border-zinc-600 rounded-lg px-3 py-1.5 group-hover:border-zinc-300 transition-colors">
              <MousePointerClick size={13} /> Click to use it here
            </span>
          </button>
        )}
        {active && (
          <button
            onClick={() => setActive(false)}
            className="absolute top-2 right-2 font-mono text-xs text-zinc-100 bg-zinc-950/85 border border-zinc-600 rounded-lg px-2.5 py-1 hover:border-zinc-300 transition-colors"
          >
            Done
          </button>
        )}
      </div>
    </div>
  )
}
