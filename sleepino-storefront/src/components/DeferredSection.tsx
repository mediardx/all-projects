import { Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** Mount expensive home sections shortly before they enter the viewport. */
export function DeferredSection({ children, desktop, mobile, label }: { children: ReactNode; desktop: number; mobile: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window)) { setVisible(true); return }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect() }
    }, { rootMargin: '320px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const style = { '--reserve-desktop': desktop + 'px', '--reserve-mobile': mobile + 'px' } as CSSProperties
  const placeholder = <div className="section-reserve" aria-hidden="true" style={style} />
  return <div ref={ref} tabIndex={-1}>{visible ? <Suspense fallback={placeholder}>{children}</Suspense> : <>
    <button type="button" className="deferred-load sr-only" onClick={() => { ref.current?.focus({ preventScroll: true }); setVisible(true) }}>Load {label}</button>
    {placeholder}
  </>}</div>
}
