import { useEffect, useRef, useState } from 'react'
import DECAY from '../data/kingstonDecay.json'

// The hero sphere plays back how fast real qubits decay, measured for my graph
// theory project on IBM's ibm_kingston (graphy-theory-project, experiment 22,
// job dch530o51mas73digf80: 9 qubits side by side, 2,000 shots per point). The
// curves are the median of the nine qubits. Which points relax first and how
// each one's phase wanders are drawn fresh at random every visit and every
// reset, so no two runs look the same; the share that has decayed by each
// moment always follows the measured curve. Nothing here talks to IBM.

// value of a measured curve [[x, y], ...] at x, by straight lines between points
const interp = (curve, x) => {
  if (x <= curve[0][0]) return curve[0][1]
  for (let k = 1; k < curve.length; k++) {
    const [x1, y1] = curve[k]
    if (x <= x1) { const [x0, y0] = curve[k - 1]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0) }
  }
  return curve[curve.length - 1][1]
}
const T1_0 = DECAY.t1_curve[0][1]
const T2_0 = DECAY.t2echo_curve[0][1]
// share still in |1> and phase coherence left after waiting tau, each normalised to its curve's start
// Past the last measured wait the excited share follows the fitted T1 (an exponential from the last point).
const MEASURED_MAX = DECAY.t1_curve[DECAY.t1_curve.length - 1][0]
const P1_LAST = DECAY.t1_curve[DECAY.t1_curve.length - 1][1]
const decayAt = (tau) => ({
  p1:  Math.max(0, Math.min(1, (tau <= MEASURED_MAX
    ? interp(DECAY.t1_curve, tau)
    : P1_LAST * Math.exp(-(tau - MEASURED_MAX) / DECAY.median_t1_us)) / T1_0)),
  coh: Math.max(0, Math.min(1, (interp(DECAY.t2echo_curve, tau) - 0.5) / (T2_0 - 0.5))),
})
// play to the last measured wait; if the data stops early, carry on with the fitted T1 to about six T1s
const TAU_MAX = Math.max(MEASURED_MAX, Math.round(6 * DECAY.median_t1_us / 100) * 100)

// chip microseconds played per second
const SPEEDS = [
  { label: '1×', us: 10 },
  { label: '3×', us: 30 },
  { label: '10×', us: 100 },
]

export default function QuantumLab({ labRef, bloch = false }) {
  const [speed, setSpeed] = useState(0)
  const [tau, setTau] = useState(0)
  const live = useRef({ tau: 0, on: true })
  const panelRef = useRef(null)

  const reset = () => {
    live.current.tau = 0
    setTau(0)
    if (labRef.current) {
      labRef.current.epoch = (labRef.current.epoch || 0) + 1   // the sphere redraws its randomness
      labRef.current.decay = decayAt(0)
    }
  }

  useEffect(() => {
    if (labRef.current) labRef.current.decay = decayAt(0)
    const io = new IntersectionObserver(([e]) => { live.current.on = e.isIntersecting }, { threshold: 0 })
    if (panelRef.current) io.observe(panelRef.current)
    return () => io.disconnect()
  }, [labRef])

  useEffect(() => {
    const TICK = 100
    const id = setInterval(() => {
      const L = live.current
      if (!L.on || document.hidden || L.tau >= TAU_MAX) return
      L.tau = Math.min(TAU_MAX, L.tau + SPEEDS[speed].us * (TICK / 1000))
      if (labRef.current) labRef.current.decay = decayAt(L.tau)
      setTau(L.tau)
    }, TICK)
    return () => clearInterval(id)
  }, [speed, labRef])

  const now = decayAt(tau)
  const done = tau >= TAU_MAX

  return (
    <div ref={panelRef} className="mt-4 text-sm">
      <p className="text-muted">
        {bloch
          ? <>Real qubit decay, measured on IBM&rsquo;s {DECAY.backend} for my graph theory project. Each point is a qubit: their phases drift apart around the middle, and one by one they relax up to |0⟩. Different every time.</>
          : <>Real qubit decay, measured on IBM&rsquo;s {DECAY.backend} for my graph theory project: points fall as they relax and the waves scatter as phase is lost. Different every time.</>}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-muted">Speed</span>
        <div role="group" aria-label="Speed" className="flex gap-1">
          {SPEEDS.map((sp, k) => (
            <button
              key={sp.label}
              type="button"
              aria-pressed={k === speed}
              onClick={() => setSpeed(k)}
              className={`px-2 py-0.5 rounded border tabular-nums ${k === speed ? 'bg-ink text-paper border-ink' : 'border-rule text-muted hover:text-ink'}`}
            >
              {sp.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={reset} className="px-2.5 py-0.5 rounded border border-rule text-ink hover:border-ink">
          Reset
        </button>
      </div>

      <p className="mt-2 tabular-nums" aria-live="off">
        After {Math.round(tau)} µs: <span className="font-semibold">{Math.round(now.p1 * 100)}%</span> {bloch ? 'not yet relaxed' : 'still in |1⟩'},{' '}
        <span className="font-semibold">{Math.round(now.coh * 100)}%</span> of the phase left
        {tau > MEASURED_MAX && !done && <span className="text-muted"> (past {MEASURED_MAX} µs: the fitted T1, beyond what I measured)</span>}
        {done && <span className="text-muted">. Nearly all have relaxed; reset to prepare them again.</span>}
      </p>
    </div>
  )
}
