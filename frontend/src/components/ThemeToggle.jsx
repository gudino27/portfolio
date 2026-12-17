import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

// Two states, as the scheme guidance has it: follow the system, or the
// opposite of what is on screen. Picking the system's own scheme again clears
// the stored choice instead of pinning it. theme-init.js applies a stored
// choice before first paint; index.css maps the meta back onto color-scheme.
const KEY = 'color-scheme'
const meta = () => document.querySelector('meta[name="color-scheme"]')
const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches
const stored = () => {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : null } catch { return null }
}
const rendered = () => stored() ?? (systemDark() ? 'dark' : 'light')

function apply(value) {
  const m = meta()
  if (m) m.content = value ?? 'light dark'
}

export default function ThemeToggle({ className = '' }) {
  // null until mounted: the page is prerendered, and the server cannot know the visitor's scheme
  const [scheme, setScheme] = useState(null)

  useEffect(() => {
    setScheme(rendered())
    const sync = () => { apply(stored()); setScheme(rendered()) }
    const mq = matchMedia('(prefers-color-scheme: dark)')
    window.addEventListener('storage', sync)     // another tab changed it
    mq.addEventListener('change', sync)
    return () => { window.removeEventListener('storage', sync); mq.removeEventListener('change', sync) }
  }, [])

  const toggle = () => {
    const target = rendered() === 'dark' ? 'light' : 'dark'
    const matchesSystem = (target === 'dark') === systemDark()
    try {
      if (matchesSystem) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, target)
    } catch { /* not stored, still applied */ }
    apply(matchesSystem ? null : target)
    setScheme(target)
  }

  const next = scheme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-md border border-rule text-muted hover:text-ink hover:border-muted transition-colors ${className}`}
    >
      {scheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  )
}
