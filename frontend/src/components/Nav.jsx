import { useState, useEffect } from 'react'
import { Menu, X, Search } from 'lucide-react'
import ThemeToggle from './ThemeToggle'

const links = [
  { label: 'Work',       href: '#work' },
  { label: 'Experience', href: '#experience' },
  { label: 'Contact',    href: '#contact' },
]

export default function Nav({ onTerminal, onPalette }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen]         = useState(false)

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24)
    handler()
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  const tool = 'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-rule text-muted hover:text-ink hover:border-muted font-mono text-xs transition-colors'

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-ink focus:text-paper focus:text-sm"
      >
        Skip to content
      </a>
      <header className={`fixed top-0 inset-x-0 z-50 bg-paper px-5 sm:px-8 transition-[border-color] ${scrolled ? 'border-b border-rule' : 'border-b border-transparent'}`}>
        <nav className="max-w-[68rem] mx-auto h-14 flex items-center justify-between gap-6">
          <a href="#top" className="font-cond font-semibold text-[1.05rem] tracking-tight text-ink no-underline">
            Jaime Gudino
          </a>

          <ul className="hidden md:flex items-center gap-7 text-[0.95rem]">
            {links.map(l => (
              <li key={l.href}>
                <a href={l.href} className="text-muted hover:text-ink no-underline transition-colors">{l.label}</a>
              </li>
            ))}
            <li>
              <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                Resume
              </a>
            </li>
          </ul>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={onTerminal} title="Terminal (`)" aria-label="Open the terminal" className={tool}>
              &gt;_
            </button>
            <button type="button" onClick={onPalette} title="Command palette (⌘K)" aria-label="Open the command palette" className={tool}>
              <Search size={12} /> ⌘K
            </button>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="-m-2 p-2 text-muted hover:text-ink"
              onClick={() => setOpen(o => !o)}
              aria-label={open ? 'Close the menu' : 'Open the menu'}
              aria-expanded={open}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {open && (
          <div className="md:hidden border-t border-rule bg-paper px-5 pb-5">
            <ul className="flex flex-col gap-3 pt-3">
              {links.map(l => (
                <li key={l.href}>
                  <a href={l.href} className="block py-1 text-ink no-underline" onClick={() => setOpen(false)}>{l.label}</a>
                </li>
              ))}
              <li><a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="block py-1 text-accent">Resume</a></li>
              <li>
                <button type="button" onClick={() => { setOpen(false); onTerminal() }} className="flex items-center gap-2 py-1 text-ink">
                  <span aria-hidden="true" className="font-mono text-sm">&gt;_</span> Terminal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => { setOpen(false); onPalette() }} className="flex items-center gap-2 py-1 text-ink">
                  <Search size={14} /> Command palette
                </button>
              </li>
            </ul>
          </div>
        )}
      </header>
    </>
  )
}
