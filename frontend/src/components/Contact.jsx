import { useState } from 'react'

const inputCls = 'w-full rounded-md border border-rule bg-surface px-3 py-2 text-ink placeholder:text-muted focus:border-accent'

export default function Contact() {
  const [status, setStatus] = useState('idle')

  const onSubmit = async (e) => {
    e.preventDefault()
    setStatus('submitting')
    const fd = new FormData(e.target)
    fd.append('access_key', import.meta.env.VITE_WEB3FORMS)

    try {
      const res  = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success) {
        setStatus('success')
        e.target.reset()
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contact" className="px-5 sm:px-8 py-16 sm:py-24 border-t border-rule">
      <div className="max-w-[68rem] mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-8">
        <div className="space-y-4">
          <h2 className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight">Contact</h2>
          <p className="max-w-[40ch]">
            I finished my degree in December and am looking for full-time software work. Email is the fastest way to reach
            me.
          </p>
          <p><a href="mailto:jaime@jaimegudino.com" className="text-accent underline">jaime@jaimegudino.com</a></p>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <a href="https://github.com/gudino27" target="_blank" rel="noopener noreferrer" className="text-accent underline">GitHub</a>
            <a href="https://linkedin.com/in/jaime-gudino" target="_blank" rel="noopener noreferrer" className="text-accent underline">LinkedIn</a>
            <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="text-accent underline">Resume (PDF)</a>
          </p>
          <p className="text-sm text-muted">Pullman, Washington; open to remote and hybrid roles.</p>
        </div>

        <div className="max-w-[40rem]">
          {status === 'success' ? (
            <div role="status" className="space-y-3">
              <p className="font-semibold">Message sent.</p>
              <p className="text-muted">I will reply to the email you gave.</p>
              <button type="button" onClick={() => setStatus('idle')} className="text-accent underline">Send another message</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <input type="hidden" name="botcheck" value="" />
              <input type="hidden" name="subject" value="Portfolio Contact — Hiring Inquiry" />
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-sm font-semibold mb-1">Name</span>
                  <input type="text" name="name" autoComplete="name" required className={inputCls} />
                </label>
                <label className="block">
                  <span className="block text-sm font-semibold mb-1">Email</span>
                  <input type="email" name="email" autoComplete="email" required className={inputCls} />
                </label>
              </div>
              <label className="block">
                <span className="block text-sm font-semibold mb-1">Message</span>
                <textarea name="message" required rows={5} placeholder="The role, the team, or what you would like to talk about" className={`${inputCls} resize-y`} />
              </label>
              {status === 'error' && (
                <p role="alert" className="text-sm text-accent">
                  The message did not send. Email me at jaime@jaimegudino.com instead.
                </p>
              )}
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="rounded-md bg-ink text-paper px-5 py-2.5 font-medium hover:opacity-90 disabled:opacity-50"
              >
                {status === 'submitting' ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
