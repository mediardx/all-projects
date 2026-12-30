import { useEffect, useRef, type ReactNode } from 'react'

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    let animation: Animation | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      animation = element.animate([{ transform: 'translateY(12px)' }, { transform: 'translateY(0)' }], { duration: 500, easing: 'ease-out' })
    }, { threshold: .14 })
    observer.observe(element)
    return () => { observer.disconnect(); animation?.cancel() }
  }, [])
  return <div ref={ref} className={className}>{children}</div>
}
