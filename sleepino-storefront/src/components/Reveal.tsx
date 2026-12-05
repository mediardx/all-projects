import { useEffect, useRef, type ReactNode } from 'react'

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!element || reduced.matches || !('IntersectionObserver' in window)) return

    let active = true
    let stop: (() => void) | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      void import('motion/mini').then(({ animate }) => {
        if (!active || reduced.matches) return
        const animation = animate(element, { transform: ['translateY(12px)', 'translateY(0px)'] }, {
          duration: 0.6,
          ease: 'easeOut',
        })
        stop = () => animation.stop()
      }).catch(() => { /* content stays visible if animation fails to load */ })
    }, { threshold: 0.14 })
    observer.observe(element)

    return () => {
      active = false
      observer.disconnect()
      stop?.()
    }
  }, [])

  return <div ref={ref} className={className}>{children}</div>
}
