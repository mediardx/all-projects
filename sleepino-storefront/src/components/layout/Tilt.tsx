import { useEffect } from 'react'
import '../../styles/motion-3d.css'

const targets = '.product-card, .best-card, .category-card, .contact-card, .look-card, .footer-scene li a, .menu-tiles li a, .detail-photo, .home-hero-layers, .review-banner'

/** One mouse listener for the whole site: whichever card is under the pointer leans towards it. */
export function Tilt() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let current: HTMLElement | null = null
    const release = () => {
      current?.style.removeProperty('--rx')
      current?.style.removeProperty('--ry')
      current = null
    }
    const move = (event: PointerEvent) => {
      const card = (event.target as Element).closest?.<HTMLElement>(targets) ?? null
      if (card !== current) release()
      if (!card) return
      current = card
      card.classList.add('tilt-target')
      const box = card.getBoundingClientRect()
      // Wide blocks lean less, so their edges do not swing too far.
      const lean = box.width > 700 ? 3 : 10
      card.style.setProperty('--rx', ((.5 - (event.clientY - box.top) / box.height) * lean).toFixed(2) + 'deg')
      card.style.setProperty('--ry', (((event.clientX - box.left) / box.width - .5) * lean).toFixed(2) + 'deg')
    }
    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', release)
    return () => {
      release()
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', release)
    }
  }, [])
  return null
}
