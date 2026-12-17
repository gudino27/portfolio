import { useEffect, useState, lazy, Suspense } from 'react'
import Nav            from './components/Nav'
import Hero           from './components/Hero'

// The redesign (2026-12): one column on paper, light and dark. Education merged into Experience,
// Projects became Work, StatusStrip's checks moved to siteStatus.js, and TechStack runs inside Work as
// the brain project; the retired components are in git history.
import About      from './components/About'
import Work       from './components/Work'
import Experience from './components/Experience'
import Contact    from './components/Contact'
import NearScreen from './components/NearScreen'
const Terminal       = lazy(() => import('./components/Terminal'))
const GitActivity    = lazy(() => import('./components/GitActivity'))
const CommandPalette = lazy(() => import('./components/CommandPalette'))
const CaseStudyModal = lazy(() => import('./components/CaseStudyModal'))

export default function App() {
  const [termOpen, setTermOpen]           = useState(false)
  const [palOpen, setPalOpen]             = useState(false)
  const [selectedStudy, setSelectedStudy] = useState(null)
  // the terminal and palette are fetched the first time they are opened, not on every visit
  const [termUsed, setTermUsed] = useState(false)
  const [palUsed, setPalUsed]   = useState(false)
  useEffect(() => { if (termOpen) setTermUsed(true) }, [termOpen])
  useEffect(() => { if (palOpen) setPalUsed(true) }, [palOpen])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === '`') {
        // Typing a backtick into a form field must not open the terminal; the
        // terminal's own prompt still closes on it.
        const field = e.target.closest?.('input, textarea, select, [contenteditable="true"]')
        if (field && !field.closest('[data-terminal]')) return
        e.preventDefault()
        setTermOpen(o => !o)
      }
      if (e.key === 'Escape') { setTermOpen(false); setPalOpen(false) }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPalOpen(o => !o)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('terminal-open', termOpen)
  }, [termOpen])

  return (
    <div className="min-h-screen">
      <div className="scheme-dark">
        {termUsed && (
        <Suspense fallback={null}>
          <Terminal open={termOpen} onClose={() => setTermOpen(false)} />
        </Suspense>
        )}
        {palUsed && (
        <Suspense fallback={null}>
          <CommandPalette
            open={palOpen}
            onClose={() => setPalOpen(false)}
            onTerminal={() => { setPalOpen(false); setTermOpen(true) }}
            onCaseStudy={(key) => { setPalOpen(false); setSelectedStudy(key) }}
          />
        </Suspense>
        )}
      </div>
      {/* The case study follows the page's theme; the terminal and palette stay dark */}
      {selectedStudy && (
        <Suspense fallback={null}>
          <CaseStudyModal studyKey={selectedStudy} onClose={() => setSelectedStudy(null)} />
        </Suspense>
      )}
      <Nav onTerminal={() => setTermOpen(o => !o)} onPalette={() => setPalOpen(o => !o)} />
      <main id="main">
        <Hero />
        <About />
        <Work onCaseStudy={setSelectedStudy} />
        <Experience />
        <NearScreen><Suspense fallback={null}><GitActivity /></Suspense></NearScreen>
        <Contact />
      </main>
      <footer className="border-t border-rule px-5 sm:px-8 py-8">
        <p className="max-w-[68rem] mx-auto text-sm text-muted">
          Built with React, Vite and Tailwind, self-hosted in Docker behind Cloudflare.{' '}
          <span className="hidden md:inline">Press the backtick key for the terminal, or ⌘K for the command palette.</span>{' '}
          <a href="https://github.com/gudino27/portfolio" target="_blank" rel="noopener noreferrer" className="text-accent underline">Source</a>
        </p>
      </footer>
    </div>
  )
}
