import { useEffect, useRef } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

const started = new Set<string>()

function prefetch(path: string) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '')) return
  const route = path.split(/[?#]/)[0]
  const key = route.startsWith('/product/') ? 'product' : route.startsWith('/shop') || route === '/search' ? 'shop' : route === '/checkout' ? 'checkout' : ''
  if (!key || started.has(key)) return
  const load = key === 'product' ? () => import('../pages/Product') : key === 'shop' ? () => import('../pages/Shop') : () => import('../pages/Checkout')
  started.add(key)
  void load().catch(() => started.delete(key))
}

/** Warm route code after sustained pointer or keyboard intent. */
export function IntentLink({ to, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: LinkProps) {
  const timer = useRef<number | undefined>(undefined)
  const cancel = () => { if (timer.current !== undefined) window.clearTimeout(timer.current); timer.current = undefined }
  const schedule = () => {
    cancel()
    if (typeof to === 'string') timer.current = window.setTimeout(() => prefetch(to), 150)
  }
  useEffect(() => () => { if (timer.current !== undefined) window.clearTimeout(timer.current) }, [])
  return <Link {...props} to={to}
    onPointerEnter={(event) => { onPointerEnter?.(event); if (event.pointerType === 'mouse') schedule() }}
    onPointerLeave={(event) => { onPointerLeave?.(event); cancel() }}
    onFocus={(event) => { onFocus?.(event); schedule() }}
    onBlur={(event) => { onBlur?.(event); cancel() }} />
}
