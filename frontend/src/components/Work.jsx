import { lazy, Suspense, useState } from 'react'
import KitchenBuild from './KitchenBuild'
import LiveFrame from './LiveFrame'
import { useSiteStatus } from '../siteStatus'

// The neural brain and the tech sphere are three.js and canvas: fetched only
// when someone asks to run them.
const TechStack = lazy(() => import('./TechStack'))

// Each project with something to show gets a bench: a frame beside the text
// where the real thing runs (the kitchen build, a live site, the brain) or,
// where a site refuses to be framed, screenshots of it.
const featured = [
  {
    key: 'showroom',
    title: 'Gudino Custom Woodworking',
    when: 'January 2025 to now',
    desc: 'Website and back office for my family’s cabinet shop, in English and Spanish. Customers browse the work, lay out a kitchen in a 2D/3D designer with live pricing, request quotes and book appointments. Staff run invoices, a time clock and scheduling from a 16-tab admin panel and a native SwiftUI iPhone app.',
    detail: 'One Express and SQLite API sends the email, SMS and push notifications, self-hosted in Docker behind a Cloudflare Tunnel with zero-downtime deploys. This year the site has brought the shop over 200 customer leads.',
    stack: 'React, Three.js, React Three Fiber, Swift, SwiftUI, APNs, Express, SQLite, Twilio, Docker, Cloudflare',
    live: 'https://gudinocustom.com',
    code: 'https://github.com/gudino27/GudinoCustom',
    study: 'showroom',
    bench: [
      { label: 'Kitchen build', note: 'The kitchen from the shop’s home page, built cabinet by cabinet in 35 steps. Drag the slider to step through it.', kind: 'kitchen' },
      { label: 'Live site', note: 'The real site, scaled down.', kind: 'frame', src: 'https://gudinocustom.com', host: 'gudinocustom.com' },
    ],
  },
  {
    key: 'counselor',
    title: 'Virtual Counselor',
    when: 'January 2025 to now',
    desc: 'Academic planning for WSU students: a degree planner, course search with Rate My Professor data, a prerequisite checker, and an advising chatbot that answers from the WSU course catalog.',
    detail: 'For CPT S 440 our three-person team added retrieval to the chatbot. I built the retrieval and reranking; with a two-hop prerequisite graph, accuracy on 120 catalog-checked advising questions went from 30.83% to 81.67%.',
    stack: 'React, Express, n8n, SQLite, FAISS, llama.cpp, Claude API, Docker, Cloudflare',
    live: 'https://virtual-counselor.org',
    code: 'https://github.com/gudino27/virtual-counselor_2.0',
    study: 'counselor',
    note: 'The chatbot is offline until I replace the GPU it runs on; the planner and course search work.',
    bench: [
      { label: 'Degree planner', note: 'A screenshot, since the site does not allow itself to be shown inside another page. Click it for full size.', kind: 'image', src: '/shots/vc-planner.jpg', alt: 'Virtual Counselor degree planner with GPA, credits and a four-year plan' },
      { label: 'Course search', note: 'A screenshot, since the site does not allow itself to be shown inside another page. Click it for full size.', kind: 'image', src: '/shots/vc-courses.jpg', alt: 'Virtual Counselor course search beside a weekly schedule' },
    ],
  },
  {
    key: 'cougarpark',
    title: 'CougarPark',
    when: '2025',
    desc: 'Parking predictions for the WSU campus on a live map: how full each lot will be and when enforcement is likely, from a 12 GB dataset from WSU Transportation.',
    detail: 'A LightGBM model forecasts hourly occupancy for 62 paid zones, trained on 8.4 million zone-hours with chronological splits: test error of 0.24 cars against 2.00 for a zone-and-hour baseline. An XGBoost model scores ticket risk at ROC-AUC 0.92.',
    stack: 'Python, LightGBM, XGBoost, scikit-learn, pandas, Flask, React, Leaflet',
    live: 'https://gudino27.github.io/CougarPark/',
    code: 'https://github.com/gudino27/CougarPark',
    study: 'cougarpark',
    bench: [
      { label: 'Live app', note: 'The live app, not a recording.', kind: 'frame', src: 'https://gudino27.github.io/CougarPark/', host: 'gudino27.github.io/CougarPark' },
    ],
  },
  {
    key: 'expander',
    title: 'Expander codes, quantum codes and a nanobot swarm',
    when: 'Fall 2026, Math 453 graph theory',
    desc: 'My graph theory final project: error-correcting codes built on expander graphs, carried onto a real IBM quantum chip and into a model of a 500-bot swarm that stores what it knows as an erasure code.',
    detail: 'On IBM’s ibm_marrakesh chip, a three-qubit code laid out along the chip’s own graph had about a seventh of a bare qubit’s error (0.16% against 1.15%), and BB84 caught an eavesdropper (0.78% error without one, 25.96% with). In the swarm model, 25 memory banks rebuild 98.4% of what a 50% regional loss destroys. Every result regenerates from a fixed seed, and seven checks hold the simulations to published theory.',
    stack: 'Python, Qiskit, IBM Quantum Runtime, NetworkX, NumPy, SciPy, pytest, JavaScript',
    code: 'https://github.com/gudino27/graphy-theory-project',
    bench: [
      { label: 'Swarm simulator', note: 'The simulator from the presentation, driven by the same rules as the Python model.', kind: 'frame', src: '/demos/swarm/index.html', host: 'swarm simulator', baseH: 640 },
    ],
  },
  {
    key: 'brain',
    title: 'Neural brain and tech sphere',
    when: '2026',
    desc: 'A neural brain drawn in canvas behind a sphere of the tools I use; click a tool to see which projects use it. Open the page in two browser windows and the brains find each other through localStorage and their screen positions: each takes a side, gold or crimson, and they fire lightning across the gap. Drag one window over the other and they collide. The terminal’s battle command plays the fight in 3D.',
    stack: 'Canvas 2D, Three.js, React, localStorage',
    note: 'A personal project I built solo with AI assistance, on free credits; the brain came out of my Brain MCP project.',
    bench: [
      { label: 'Run it', note: 'Drag the sphere to turn it. For the fight, run it in a second window of this page too, or type battle in the terminal (the >_ button or the backtick key; on a phone, Terminal in the menu).', kind: 'brain' },
    ],
  },
]

const more = [
  {
    title: 'jobpipe: job-market data pipeline with LLM guardrails',
    when: '2026 to now',
    desc: 'Polls 150 company job boards across 12 applicant-tracking formats every night: about 880 new postings a day into PostgreSQL and pgvector, 107,000 stored, deduplicated, located and ranked by embedding fit. It runs unattended with self-checking health reports, and every application is still reviewed and sent by hand. Local and hosted models sit behind one interface; every quote a model cites is checked against its source, and generated text that adds facts its sources lack is refused.',
    stack: 'Python, FastAPI, PostgreSQL, pgvector, Ollama, MLX, Claude API, SwiftUI, Chrome extension',
    note: 'Not public yet.',
  },
  {
    title: 'Custom Apparel Platform',
    when: '2026, in progress',
    desc: 'E-commerce and production for a new print shop: customers design garments in the browser and check out; staff turn orders into 300 DPI press-ready artwork, job sheets and shipments. The server-side render matches the browser editor at 99.3% pixel fidelity, four BullMQ queues handle rendering and fulfilment, and Stripe webhooks are guarded against duplicate side effects.',
    stack: 'TypeScript, NestJS, Fastify, Prisma, PostgreSQL, Redis, BullMQ, React, Stripe, Fabric.js',
    note: 'Not public yet.',
  },
  {
    title: 'Volunteer CRM and social scheduler',
    when: '2026, capstone',
    desc: 'For a nonprofit that pairs college students with isolated seniors. On a two-person team I led, the scheduler replaced hand-planned Facebook, Instagram and LinkedIn posting and fills each month’s slots from a post library; it is in use. I built the Express and MariaDB backend, two-way Google Calendar sync and the n8n publishing, and ran the client demos.',
    stack: 'React, Node.js, Express, MariaDB, n8n, Google Calendar and Drive APIs, Docker',
    code: 'https://github.com/gudino27/CTR-CRM_platform',
  },
  {
    title: 'Amazon co-purchasing analysis',
    when: 'Fall 2026, CPT S 415 big data',
    desc: 'A four-person team project on Stanford’s Amazon dataset (548,552 products, 7.4 million reviews) in MongoDB and Spark. I wrote the data preparation, the MongoDB ingestion and validation with scaling runs to the full dataset, the co-purchasing queries and their benchmarks, and FP-Growth pattern mining.',
    stack: 'Python, MongoDB, Apache Spark, Docker, pytest',
    note: 'The course repository is private to the class.',
  },
  {
    title: 'Brain MCP',
    when: '2026',
    desc: 'A 3D view of Claude’s thinking as it works: an MCP server with six tools feeds a live force graph in Three.js with 18 kinds of node.',
    stack: 'Node.js, TypeScript, Three.js, WebSocket, MCP, Claude Code hooks',
    note: 'Source is private.',
    study: 'brainmcp',
  },
  {
    title: 'PostScript interpreter',
    when: 'Fall 2025, CPT S 355',
    desc: 'I learned Go by writing it: 46 operators over operand and dictionary stacks, dynamic scoping by default and a flag for lexical scoping, tested with Go’s native fuzzing.',
    stack: 'Go',
    note: 'Course code, kept private.',
  },
  {
    title: 'P2P and LAN chat',
    when: 'Fall 2025, CPT S 455',
    desc: 'Java chat that finds peers on the LAN by broadcast and reaches them across NAT with UPnP port mapping and a relay fallback, with 173 JUnit tests.',
    stack: 'Java, UDP and TCP sockets, UPnP, JUnit',
    code: 'https://github.com/gudino27/455_Project',
  },
]

function Status({ s }) {
  if (!s) return <p className="text-sm text-muted"><Dot className="bg-rule" /> Checking the live site from your browser</p>
  if (s.state === 'down') return <p className="text-sm text-muted"><Dot className="bg-accent" /> The live site is not answering right now</p>
  return (
    <p className="text-sm text-muted">
      <Dot className="bg-live" />
      {s.state === 'up' ? `Live; answered your browser in ${s.ms} ms` : 'Live; the site answered your browser'}
    </p>
  )
}
const Dot = ({ className }) => <span aria-hidden="true" className={`inline-block w-2 h-2 rounded-full mr-2 align-middle ${className}`} />

function Links({ p, onCaseStudy }) {
  const items = []
  if (p.live) items.push(<a key="live" href={p.live} target="_blank" rel="noopener noreferrer" className="text-accent underline">Open the site</a>)
  if (p.code) items.push(<a key="code" href={p.code} target="_blank" rel="noopener noreferrer" className="text-accent underline">Code on GitHub</a>)
  if (p.study) items.push(<button key="study" type="button" onClick={() => onCaseStudy(p.study)} className="text-accent underline">Read how it was built</button>)
  if (!items.length) return null
  return <p className="flex flex-wrap gap-x-5 gap-y-1">{items}</p>
}

function Bench({ items }) {
  const [i, setI] = useState(0)
  const [brainOn, setBrainOn] = useState(false)
  const item = items[i]

  let body = null
  if (item.kind === 'kitchen') {
    body = <div className="scheme-dark absolute inset-0"><KitchenBuild /></div>
  } else if (item.kind === 'frame') {
    body = <LiveFrame src={item.src} title={`${item.host} live`} host={item.host} baseH={item.baseH} />
  } else if (item.kind === 'image') {
    body = (
      <a href={item.src} target="_blank" rel="noopener noreferrer" className="block" title="Open the full-size screenshot">
        <img src={item.src} alt={item.alt} width="1280" height="800" loading="lazy" className="block w-full h-auto rounded-md border border-rule" />
      </a>
    )
  } else if (item.kind === 'brain') {
    body = brainOn ? (
      <div className="scheme-dark bg-zinc-950 min-h-[22rem]">
        <Suspense fallback={<p className="p-6 text-zinc-300 text-sm">Loading the brain…</p>}>
          <TechStack embedded />
        </Suspense>
      </div>
    ) : (
      <div className="scheme-dark absolute inset-0 bg-zinc-950 flex items-center justify-center">
        <button type="button" onClick={() => setBrainOn(true)} className="rounded-md border border-zinc-600 px-4 py-2 text-zinc-100 hover:border-zinc-300">
          Run the brain here
        </button>
      </div>
    )
  }

  const fills = item.kind === 'kitchen' || item.kind === 'brain'
  // a running brain grows with what it shows (the skills list is taller than the frame)
  const grows = item.kind === 'brain' && brainOn
  return (
    <figure className="m-0">
      {items.length > 1 && (
        <div role="group" aria-label="What to show" className="mb-3 inline-flex rounded-md border border-rule p-0.5">
          {items.map((it, k) => (
            <button
              key={it.label}
              type="button"
              aria-pressed={k === i}
              onClick={() => setI(k)}
              className={`px-3 py-1 rounded text-sm ${k === i ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
      <div className={grows ? 'relative w-full rounded-md overflow-hidden border border-rule' : fills ? 'relative w-full aspect-[16/11] rounded-md overflow-hidden border border-rule' : ''}>{body}</div>
      <figcaption className="mt-2 text-sm text-muted">{item.note}</figcaption>
    </figure>
  )
}

export default function Work({ onCaseStudy }) {
  const status = useSiteStatus()
  return (
    <section id="work" className="px-5 sm:px-8 py-16 sm:py-24 border-t border-rule">
      <div className="max-w-[68rem] mx-auto">
        <h2 className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight">Work</h2>
        <p className="mt-3 text-muted max-w-[58ch]">
          Three of these are live and checked from your browser as the page loads. Each runs or shows beside its
          description.
        </p>

        <div className="mt-12 space-y-20">
          {featured.map(p => (
            <article key={p.key} className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-6 items-start">
              <div className="space-y-4 max-w-[60ch]">
                <header>
                  <h3 className="font-cond font-semibold text-[1.75rem] leading-tight tracking-tight">{p.title}</h3>
                  <p className="text-sm text-muted">{p.when}</p>
                </header>
                <p>{p.desc}</p>
                {p.detail && <p>{p.detail}</p>}
                {p.live && <Status s={status[p.key]} />}
                <Links p={p} onCaseStudy={onCaseStudy} />
                <p className="text-sm text-muted">{p.stack}</p>
                {p.note && <p className="text-sm text-muted">{p.note}</p>}
              </div>
              <Bench items={p.bench} />
            </article>
          ))}
        </div>

        <h3 className="mt-24 font-cond font-semibold text-[1.75rem] leading-tight tracking-tight">More work</h3>
        <div className="mt-6 grid md:grid-cols-2 gap-x-12 gap-y-10">
          {more.map(p => (
            <article key={p.title} className="space-y-3 max-w-[60ch]">
              <header>
                <h4 className="font-semibold text-[1.15rem]">{p.title}</h4>
                <p className="text-sm text-muted">{p.when}</p>
              </header>
              <p>{p.desc}</p>
              <Links p={p} onCaseStudy={onCaseStudy} />
              {p.note && <p className="text-sm text-muted">{p.note}</p>}
              <p className="text-sm text-muted">{p.stack}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
