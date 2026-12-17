import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// How each project was built, in Jaime's words: a walk through what a person
// sees, then what is behind it. Every number here is checked against the code
// or the notebooks; keep it that way.
const STUDIES = {
  showroom: {
    title:    'Gudino Custom Woodworking',
    subtitle: 'The website and back office my family’s cabinet shop runs on',
    live:     'https://gudinocustom.com',
    github:   'https://github.com/gudino27/GudinoCustom',
    numbers: [
      { value: '200+', label: 'customer leads from the site' },
      { value: '16',   label: 'admin panel tabs' },
      { value: '290',  label: 'API route handlers' },
      { value: '~5 min', label: 'image builds, down from over an hour' },
    ],
    sections: [
      { heading: 'Where it started', paras: [
        'It started as a simple portfolio site in React for my web development course. I kept working on it until it became the full-stack site the shop runs on, plus a native iPhone app for the admins. Every public page is in English and Spanish.',
      ]},
      { heading: 'The public site', paras: [
        'The home page keeps it simple: a video hero in WebM so it serves fast, text that loads as you scroll so the first load stays light, and parallax image sections with links placed along the way.',
        'The portfolio shows the shop’s work with pagination, so it never loads everything at once. When an admin uploads photos they are saved by category, and sharp makes a thumbnail so the grid does not pull full-size images. Uploaded videos go through FFmpeg into 720p, 480p and 360p, with a thumbnail from the first frame. There is also a before-and-after view so you can see a space change once the new cabinets are in.',
        'The contact page has phone numbers for English and Spanish speakers and a map that opens directions in whatever maps app your device uses.',
      ]},
      { heading: 'The kitchen designer', paras: [
        'This is the fun part. You set up the room, kitchen or bathroom, with its width, depth and wall height, then drag cabinets onto the floor plan. They snap to the walls and to each other and avoid overlapping. You can add custom walls, doors, or a pantry, switch from the floor plan to a 3D view built with Three.js, see a running estimate from the shop’s own price tables, and send the design in for a quote. If you would rather not design it yourself, a quick quote lets you just describe what you want.',
      ]},
      { heading: 'The back office', paras: [
        'Login is rate limited against brute force, and access is split into three roles. Employees get the time clock, where they track their hours and see an estimate of their take-home pay. Admins also get the price manager, employee profiles, the photo manager, the inbox of submitted designs (a text message goes out the second one comes in, so we do not miss it), invoices, appointment availability, project timelines customers can follow up to installation, and testimonial requests sent by email or text. Those links track when they are opened and stop working once submitted.',
        'Super admins can invite users by email or text, in English or Spanish, change permissions, and see an analytics dashboard and a security log of failed logins. The iPhone app gives the admins the same back office in SwiftUI, with Face ID and push notifications.',
      ]},
      { heading: 'Running it', paras: [
        'One Express and SQLite API sits behind the site and the app. It is self-hosted in Docker behind nginx and a Cloudflare Tunnel, and deploys are blue-green: the new containers start beside the old ones and are health-checked before traffic switches, so the site never goes down for an update. Parallel image builds took deploys from over an hour to about five minutes.',
      ]},
    ],
    stack: ['React', 'Three.js', 'React Three Fiber', 'Express', 'SQLite', 'sharp', 'FFmpeg', 'Twilio', 'ZeptoMail', 'Swift', 'SwiftUI', 'APNs', 'Docker', 'nginx', 'Cloudflare Tunnel'],
  },

  counselor: {
    title:    'Virtual Counselor',
    subtitle: 'Degree planning, course search and an advising chatbot for WSU students',
    live:     'https://virtual-counselor.org',
    github:   'https://github.com/gudino27/virtual-counselor_2.0',
    numbers: [
      { value: '81.67%', label: 'correct on 120 advising questions with retrieval' },
      { value: '30.83%', label: 'the same model with no retrieval' },
      { value: '6',      label: 'stages from question to answer' },
      { value: '2 hops', label: 'of prerequisites followed' },
    ],
    sections: [
      { heading: 'Where it started', paras: [
        'It began as a group project in software engineering: a C# version that was rough at scraping and not great to use. After my web development course I rebuilt it from the ground up in JavaScript and n8n.',
      ]},
      { heading: 'Degree planner', paras: [
        'A student picks their degree from the 2020 to 2026 catalogs and sees it laid out term by term. They can set how many credits they want per semester, from a lighter 12 up to 18 or more, and see how that changes when they graduate. They can search for courses and filter UCORE requirements to fill the gaps, run a what-if on their grades before finals, see what happens if they add a degree or switch majors, and download an Excel tracker to use offline or re-import on another device.',
      ]},
      { heading: 'Course search', paras: [
        'It takes some inspiration from Coursicle: search any term or campus by course code or by name, and see each section split into lectures and labs with open seats and the waitlist. Rate My Professor ratings show right in the course view, with a link to the professor’s page. Your schedule sits beside it as a weekly calendar, and it will not let you add a course from another campus unless it is a summer global course.',
      ]},
      { heading: 'The advising chatbot', paras: [
        'This grew out of research for my Introduction to AI course. Instead of clicking through fixed options, you ask in plain language. It already knows your major, the courses you have taken and your credits, because it reads your degree plan when you hit send. Before anything reaches the server, a topic check keeps it on academics and a prompt-injection check blocks phrases like “ignore previous instructions”.',
        'First, hybrid retrieval: FAISS finds catalog entries by meaning, BM25 catches exact course codes, and the two lists are fused, with any course code you typed pinned to the top. Second, NVIDIA’s reranker picks the best three passages. Third, context is added for the kind of question: the UCORE chart, degree progress, prerequisite chains two hops deep, or live seat counts. Fourth, a deterministic prerequisite check, separate from the model, decides whether you can take a course, and the model is told to treat that as fact. Fifth, the prompt is built from a template with few-shot examples, and every change to it is tracked so we knew which version produced which result. Sixth, Claude Haiku answers at temperature 0 with up to 400 tokens, and the catalog sources show under the answer.',
        'With retrieval, the answers were right on 81.67% of 120 catalog-checked questions, against 30.83% for the same model with no retrieval.',
      ]},
    ],
    stack: ['React', 'Express', 'n8n', 'SQLite', 'Python', 'FAISS', 'BM25', 'all-MiniLM-L6-v2', 'NVIDIA reranker', 'Claude API', 'Docker', 'Cloudflare'],
  },

  cougarpark: {
    title:    'CougarPark',
    subtitle: 'Parking predictions for the WSU Pullman campus',
    live:     'https://gudino27.github.io/CougarPark/',
    github:   'https://github.com/gudino27/CougarPark',
    numbers: [
      { value: '0.24', label: 'cars off per zone-hour, against 2.00 for a baseline' },
      { value: '0.92', label: 'ROC-AUC for ticket risk' },
      { value: '12 GB', label: 'of WSU Transportation data' },
      { value: '13',   label: 'API endpoints' },
    ],
    sections: [
      { heading: 'Why', paras: [
        'Parking on campus is hard to find, and you end up paying more or getting a ticket for leaving your car five minutes. For my class project I built an end-to-end system that predicts how full each lot will be and how likely you are to get a ticket, so you can show up knowing where to go instead of driving around hoping.',
      ]},
      { heading: 'The data', paras: [
        'Everything runs on real data from the WSU Transportation Department: over five years of records from paid-parking sensors across 62 zones and license-plate cameras covering 185 lots. On top of that I pulled in the academic calendar (dead week, finals, breaks), football schedules, and hourly weather. That comes to about 12 GB across 50-plus files, walked through step by step in 27 Jupyter notebooks.',
      ]},
      { heading: 'Occupancy', paras: [
        'I tested linear regression, random forest, XGBoost and LightGBM, and settled on LightGBM with 27 features: time, calendar and game-day flags, weather, and lag features for what the lot looked like an hour ago, a day ago, and on average. The lags matter because parking changes over a semester: 9 a.m. on a Monday in week three is not week fourteen. On chronological splits it is off by 0.24 cars per zone-hour, against 2.00 for a zone-and-hour average.',
      ]},
      { heading: 'Ticket risk', paras: [
        'A separate XGBoost model predicts the chance of a ticket in a zone at a given time from 58 features, including enforcement scan counts, payment rates and compliance. Most hours have no enforcement, so the classes are lopsided; weighting the rare class got it to a ROC-AUC of 0.92. The result becomes one of five risk levels with a plain message, compounded over how long you plan to park.',
      ]},
      { heading: 'The app', paras: [
        'A Flask API with 13 endpoints serves zone and lot predictions, ticket risk, a best-lot recommendation and a feedback endpoint for whether you found parking. It runs in Docker on my own server behind a Cloudflare Tunnel. The React front end on GitHub Pages shows every lot on a satellite map; pick a time and how long you will stay, or press “Find Best Parking Now” for the lot with the most space and the lowest risk. It is built to work on a phone while you walk to your car.',
      ]},
    ],
    stack: ['Python', 'pandas', 'LightGBM', 'XGBoost', 'scikit-learn', 'Jupyter', 'Flask', 'React', 'Vite', 'Leaflet', 'Docker', 'Cloudflare Tunnel', 'GitHub Pages'],
  },

  brainmcp: {
    title:    'Brain MCP',
    subtitle: 'A live 3D view of what Claude Code is doing',
    live:     null,
    github:   null,
    numbers: [
      { value: '6',  label: 'MCP tools' },
      { value: '18', label: 'kinds of node' },
    ],
    sections: [
      { heading: 'What it does', paras: [
        'When you work with Claude Code you see text, not the tool calls behind it. Brain MCP shows them: Claude Code hooks send each event to an MCP server, and every tool call, file read or command becomes a node in a live 3D force graph, linked to what caused it.',
        'The neural brain on this site came out of this project.',
      ]},
    ],
    stack: ['Node.js', 'TypeScript', 'Three.js', 'WebSocket', 'MCP', 'Claude Code hooks'],
  },
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function CaseStudyModal({ studyKey, onClose }) {
  const study = STUDIES[studyKey]

  const panelRef = useRef(null)
  const closeRef = useRef(null)

  // Dialog behaviour: Escape closes, Tab stays inside, the page behind does
  // not scroll, and focus goes back to whatever opened it.
  useEffect(() => {
    const opener = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handler = (e) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null)
      if (items.length === 0) return
      const first = items[0], last = items[items.length - 1]
      if (!panelRef.current.contains(document.activeElement)) { e.preventDefault(); first.focus() }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handler)
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = prevOverflow
      opener?.focus?.()
    }
  }, [onClose])

  if (!study) return null

  return (
    <>
      <div
        className="anim-fade-in fixed inset-0 z-[99980] flex items-end sm:items-center justify-center p-0 sm:p-6"
        style={{ background: 'color-mix(in srgb, var(--ink) 45%, transparent)' }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          className="anim-rise-in w-full sm:max-w-3xl bg-paper text-ink border border-rule rounded-t-lg sm:rounded-lg overflow-hidden flex flex-col"
          style={{ maxHeight: '90vh' }}
        >
          <header className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-5 border-b border-rule shrink-0">
            <div className="min-w-0">
              <h2 id="case-study-title" className="font-cond font-semibold text-[2rem] leading-none tracking-tight">{study.title}</h2>
              <p className="mt-2 text-muted">{study.subtitle}</p>
              {(study.live || study.github) && (
                <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                  {study.live && <a href={study.live} target="_blank" rel="noopener noreferrer" className="text-accent underline">Open the site</a>}
                  {study.github && <a href={study.github} target="_blank" rel="noopener noreferrer" className="text-accent underline">Code on GitHub</a>}
                </p>
              )}
            </div>
            <button onClick={onClose} ref={closeRef} aria-label="Close"
              className="shrink-0 w-9 h-9 -mr-2 rounded-md flex items-center justify-center text-muted hover:text-ink">
              <X size={18} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
            <div className="max-w-[64ch] space-y-8">
              {study.numbers?.length > 0 && (
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 border-b border-rule pb-6">
                  {study.numbers.map(n => (
                    <div key={n.label}>
                      <dt className="sr-only">{n.label}</dt>
                      <dd className="font-cond font-semibold text-[1.75rem] leading-none">{n.value}</dd>
                      <dd className="mt-1 text-sm text-muted leading-snug">{n.label}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {study.sections.map(s => (
                <section key={s.heading}>
                  <h3 className="font-semibold text-[1.15rem]">{s.heading}</h3>
                  {s.paras.map((para, i) => <p key={i} className="mt-2">{para}</p>)}
                </section>
              ))}

              <p className="text-sm text-muted border-t border-rule pt-6">Built with {study.stack.join(', ')}.</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
