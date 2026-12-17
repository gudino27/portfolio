import { useEffect, useState } from 'react'

function timeAgo(dateStr) {
  const diff  = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

function parseBranch(ref) {
  return ref?.replace('refs/heads/', '') ?? 'main'
}

const USER      = 'gudino27'
const API       = 'https://api.github.com'
const CACHE_KEY = 'git_activity_v3'
const CACHE_MS  = 10 * 60 * 1000

// The events feed stopped carrying commit messages, so it is only used to find
// which repos were pushed to recently; the messages come from each repo's
// commit list. Cached per tab so reloads stay inside GitHub's anonymous limit.
async function loadActivity() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null')
    if (cached && Date.now() - cached.t < CACHE_MS) return cached.items
  } catch { /* no storage: just fetch */ }

  const events = await fetch(`${API}/users/${USER}/events/public`).then(r => r.json())
  if (!Array.isArray(events)) return []

  const pushes = events.filter(ev => ev.type === 'PushEvent')
  const repos  = [...new Set(pushes.map(ev => ev.repo.name))].slice(0, 4)

  const lists = await Promise.all(repos.map(full =>
    fetch(`${API}/repos/${full}/commits?author=${USER}&per_page=6`)
      .then(r => (r.ok ? r.json() : []))
      .catch(() => [])
  ))

  // merges say nothing about the work, so they are left out
  let items = lists.flatMap((list, i) => (Array.isArray(list) ? list : []).filter(c => (c.parents?.length ?? 1) < 2 && !/^Merge (branch|pull request)/.test(c.commit.message)).map(c => ({
    id:      c.sha,
    kind:    'commit',
    repo:    repos[i].split('/')[1],
    message: c.commit.message.split('\n')[0].replace(/^#+\s*/, ''),
    time:    c.commit.author.date,
    url:     c.html_url,
  })))
  items.sort((a, b) => new Date(b.time) - new Date(a.time))
  items = items.slice(0, 8)

  // Rate-limited or nothing readable: one line per repo, not one per push
  if (items.length === 0) {
    items = repos.map(full => {
      const mine   = pushes.filter(ev => ev.repo.name === full)
      const branch = parseBranch(mine[0].payload.ref)
      return {
        id:      mine[0].id,
        kind:    'push',
        repo:    full.split('/')[1],
        message: `${mine.length} ${mine.length === 1 ? 'push' : 'pushes'} to ${branch}`,
        time:    mine[0].created_at,
        url:     `https://github.com/${full}/commits/${branch}`,
      }
    })
  }

  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items })) } catch { /* ignore */ }
  return items
}

export default function GitActivity() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    loadActivity()
      .then(list => { if (alive) setItems(list) })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  return (
    <section id="recent" className="px-5 sm:px-8 py-16 sm:py-20 border-t border-rule">
      <div className="max-w-[68rem] mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-6">
        <div>
          <h2 className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight">Recent commits</h2>
          <p className="mt-3 text-sm text-muted">Read from GitHub as the page loads.</p>
        </div>
        <div className="max-w-[62ch]">
          {loading && <p className="text-muted">Loading recent commits from GitHub…</p>}
          {!loading && items.length === 0 && (
            <p className="text-muted">
              GitHub did not answer just now.{' '}
              <a href="https://github.com/gudino27" target="_blank" rel="noopener noreferrer" className="text-accent underline">See the activity on GitHub</a>
            </p>
          )}
          {items.length > 0 && (
            <ul className="divide-y divide-[var(--rule)] border-y border-rule">
              {items.map(it => (
                <li key={it.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
                  <a href={it.url} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:underline line-clamp-2" title={it.message}>
                    {it.message}
                  </a>
                  <span className="text-sm text-muted whitespace-nowrap">{timeAgo(it.time)}</span>
                  <span className="text-sm text-muted">{it.repo}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
