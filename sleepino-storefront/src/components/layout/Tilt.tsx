import { useEffect } from 'react'
import '../../styles/motion-3d.css'

const targets = '.category-card, .contact-card, .look-card, .footer-scene li a, .menu-tiles li a, .home-hero-layers, .review-banner, .page-heading.page-hero'

/** Batch pointer effects to one update per frame and avoid repeated layout reads. */
export function Tilt() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let current: HTMLElement | null = null
    let bounds: DOMRect | undefined
    let frame = 0
    let x = 0, y = 0
    const release = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      current?.style.removeProperty('--rx')
      current?.style.removeProperty('--ry')
      current?.style.removeProperty('--x')
      current?.style.removeProperty('--y')
      current?.classList.remove('tilt-target')
      current = null
      bounds = undefined
    }
    const update = () => {
      frame = 0
      if (!current) return
      const box = bounds ??= current.getBoundingClientRect()
      if (!box.width || !box.height) return
      const dx = (x - box.left) / box.width - .5
      const dy = (y - box.top) / box.height - .5
      if (current.matches('.page-heading')) {
        current.style.setProperty('--x', dx.toFixed(3))
        current.style.setProperty('--y', dy.toFixed(3))
      } else {
        current.classList.add('tilt-target')
        const lean = box.width > 700 ? 3 : 10
        current.style.setProperty('--rx', (-dy * lean).toFixed(2) + 'deg')
        current.style.setProperty('--ry', (dx * lean).toFixed(2) + 'deg')
      }
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const card = (event.target as Element).closest?.<HTMLElement>(targets) ?? null
      if (card !== current) { release(); current = card }
      if (!current) return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(update)
    }
    const invalidateBounds = () => { bounds = undefined }
    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', release)
    window.addEventListener('scroll', invalidateBounds, { passive: true })
    window.addEventListener('resize', invalidateBounds)
    return () => {
      release()
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', release)
      window.removeEventListener('scroll', invalidateBounds)
      window.removeEventListener('resize', invalidateBounds)
    }
  }, [])
  return null
}
