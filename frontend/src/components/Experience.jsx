// Experience and education in one place. Dates and titles match the resume.
const jobs = [
  {
    role: 'Software Developer and IT',
    org: 'Gudino Custom Woodworking LLC, part-time',
    when: 'January 2025 to now',
    desc: 'Built and run the shop’s whole web platform: a bilingual customer site with a 2D/3D kitchen designer, live pricing, quote requests and booking, and a back office as a 16-tab admin panel and a native SwiftUI iPhone app (invoices with PDF receipts, a time clock with approvals and overtime, project timelines). One Express and SQLite API sends the email, SMS and push notifications, self-hosted in Docker behind nginx and a Cloudflare Tunnel with zero-downtime deploys. I also run the shop’s IT, n8n workflows and SEO monitoring.',
  },
  {
    role: 'Student Manager',
    org: 'WSU Catering, part-time',
    when: '2022 to now',
    desc: 'Promoted from server to student manager within a year and a half. I lead teams of 5 to 30 at WSU events of 5 to over 1,000 guests and keep an event on track when plans change.',
  },
  {
    role: 'IT Infrastructure Manager',
    org: 'Master Build Cabinets LLC, part-time',
    when: '2019 to 2025',
    desc: 'Maintained the internal systems, network and workstations; the DevOps habits I use at Gudino Custom started here.',
  },
]

const completed = [
  'Computer Architecture (CPT S 260)', 'Data Mining (315)', 'Automata and Formal Languages (317)',
  'Software Engineering I (322)', 'Cybersecurity and Cryptography (327)', 'Algorithms (350)',
  'Programming Language Design (355)', 'Systems Programming (360)', 'Parallel Computing (411)',
  'Software Design Project I (421)', 'Machine Learning (437)', 'Artificial Intelligence (440)',
  'Computer Networks and Security (455)', 'Web Development (489)',
]
const fall2026 = [
  'Professional Skills for Computing Engineers (302)', 'Big Data (415)', 'Software Design Project II (423)',
  'Database Systems (451)', 'Graph Theory (453)',
]

export default function Experience() {
  return (
    <section id="experience" className="px-5 sm:px-8 py-16 sm:py-24 border-t border-rule">
      <div className="max-w-[68rem] mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-8">
        <h2 className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight">Experience</h2>
        <ol className="space-y-10 max-w-[62ch]">
          {jobs.map(j => (
            <li key={j.role}>
              <h3 className="font-semibold text-[1.15rem]">{j.role}</h3>
              <p className="text-sm text-muted">{j.org}; {j.when}</p>
              <p className="mt-2">{j.desc}</p>
            </li>
          ))}
        </ol>

        <h2 id="education" className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight mt-6 lg:mt-10">Education</h2>
        <div className="space-y-6 max-w-[62ch] lg:mt-10">
          <div>
            <h3 className="font-semibold text-[1.15rem]">B.S. in Computer Science, Washington State University</h3>
            <p className="text-sm text-muted">August 2022 to December 2026</p>
          </div>
          <div>
            <h4 className="font-semibold">Completed</h4>
            <p className="mt-1 text-muted">{completed.join('; ')}.</p>
          </div>
          <div>
            <h4 className="font-semibold">Fall 2026</h4>
            <p className="mt-1 text-muted">{fall2026.join('; ')}.</p>
          </div>
          <div>
            <h3 className="font-semibold text-[1.15rem]">AWS Certified Cloud Practitioner</h3>
            <p className="text-sm text-muted">December 2025.{' '}
              <a href="https://cp.certmetrics.com/amazon/en/public/verify/credential/e1e429c95b7542fda23e01c4ecee6303" target="_blank" rel="noopener noreferrer" className="text-accent underline">Verify the credential</a>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
