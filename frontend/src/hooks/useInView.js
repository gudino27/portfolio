import { useEffect, useRef, useState } from 'react'

export default function useInView(options = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      // threshold 0 + a bottom inset: fires once the element's top edge is 12% up
      // the screen. A ratio threshold never fires for sections taller than the
      // viewport allows (the projects list on a phone).
      { threshold: 0, rootMargin: '0px 0px -12% 0px', ...options }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return [ref, inView]
}
