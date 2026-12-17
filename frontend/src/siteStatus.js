import { useEffect, useState } from 'react'

// Moved from StatusStrip.jsx: the same checks, now shown as one line under
// each project instead of a section of their own.
// How each site is checked, strongest first:
//   cors   : the site allows cross-origin reads, so the real status code is seen
//   image  : loads a known image; an error page or a dead origin fails the load
//   opaque : the site sends no CORS headers and has no stable image, so all the
//            browser can tell is that something answered ("reachable")
export const SITES = [
  {
    key:   'showroom',
    label: 'gudinocustom.com',
    desc:  'Customer site · admin panel + iOS app · zero-downtime deploys',
    url:   'https://gudinocustom.com',
    probe: { type: 'image', src: 'https://gudinocustom.com/favicon-32x32.png' },
  },
  {
    key:   'counselor',
    label: 'virtual-counselor.org',
    desc:  'Degree planner, course search and advising chat for WSU students',
    url:   'https://virtual-counselor.org',
    probe: { type: 'opaque' },
  },
  {
    key:   'cougarpark',
    label: 'cougarpark',
    desc:  'Parking predictions for WSU campus lots',
    url:   'https://gudino27.github.io/CougarPark/',
    probe: { type: 'cors' },
  },
]

const TIMEOUT_MS = 7000

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    // gudinocustom.com refuses images requested with another site's referrer
    img.referrerPolicy = 'no-referrer'
    const timer = setTimeout(() => { img.src = ''; resolve(false) }, TIMEOUT_MS)
    img.onload  = () => { clearTimeout(timer); resolve(true) }
    img.onerror = () => { clearTimeout(timer); resolve(false) }
    img.src = `${src}?t=${Date.now()}`
  })
}

// -> { state: 'up' | 'reachable' | 'down', ms }
async function check(site) {
  const t = Date.now()
  const done = (state) => ({ state, ms: state === 'down' ? null : Date.now() - t })
  try {
    if (site.probe.type === 'image') return done((await loadImage(site.probe.src)) ? 'up' : 'down')
    const cors = site.probe.type === 'cors'
    const res = await fetch(site.url, {
      mode: cors ? 'cors' : 'no-cors',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (cors) return done(res.ok ? 'up' : 'down')
    return done('reachable')
  } catch {
    return done('down')
  }
}


// -> { [key]: { state, ms } }, rechecked every minute while the tab is visible
export function useSiteStatus() {
  const [statuses, setStatuses] = useState({})
  useEffect(() => {
    let alive = true
    const run = async () => {
      if (document.visibilityState === 'hidden') return
      const results = await Promise.all(SITES.map(check))
      if (alive) setStatuses(Object.fromEntries(SITES.map((s, i) => [s.key, results[i]])))
    }
    // first check once the page has loaded and gone idle, so it never competes with the page itself
    let id, idle
    const start = () => {
      const go = () => { run(); id = setInterval(run, 60_000) }
      idle = typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    return () => {
      alive = false
      clearInterval(id)
      window.removeEventListener('load', start)
      if (typeof cancelIdleCallback !== 'undefined') cancelIdleCallback(idle); else clearTimeout(idle)
    }
  }, [])
  return statuses
}
