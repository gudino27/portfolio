import { useEffect, useRef, useState } from 'react'

// Renders its children once they come within `margin` of the screen: a section below the fold costs
// nothing (no code, no requests) on a slow connection until the visitor heads toward it.
export default function NearScreen({ children, margin = '800px', minHeight = '20rem' }) {
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (near) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: `${margin} 0px` })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [near, margin])
  return near ? children : <div ref={ref} style={{ minHeight }} />
}
