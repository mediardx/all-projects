import { useEffect, useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { contact } from '../../data/store'
import '../../styles/page-effects.css'

export function PageEffects() {
  const [deep, setDeep] = useState(false)
  useEffect(() => {
    let frame = 0
    let last = false
    const check = () => {
      frame = 0
      const next = window.scrollY > 700
      if (next !== last) { last = next; setDeep(next) }
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(check) }
    check()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => { window.removeEventListener('scroll', scroll); if (frame) cancelAnimationFrame(frame) }
  }, [])
  return <>
    <div className="scroll-progress" aria-hidden="true" />
    <div className="floating-actions">
      {deep && <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}><ArrowUp size={20} aria-hidden="true" /></button>}
      <a className="floating-chat" href={contact.whatsapp} aria-label="Chat with Sleepino on WhatsApp"><MessageCircle size={24} aria-hidden="true" /></a>
    </div>
  </>
}
