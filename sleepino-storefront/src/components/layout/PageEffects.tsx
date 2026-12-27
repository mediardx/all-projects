import { useEffect, useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { contact } from '../../data/store'
import '../../styles/page-effects.css'

/** Back-to-top and WhatsApp buttons. The reading progress bar is pure CSS. */
export function PageEffects() {
  const [deep, setDeep] = useState(false)
  useEffect(() => {
    const check = () => setDeep(window.scrollY > 700)
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])

  return <>
    <div className="scroll-progress" aria-hidden="true" />
    <div className="floating-actions">
      {deep && <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={20} aria-hidden="true" /></button>}
      <a className="floating-chat" href={contact.whatsapp} aria-label="Chat with Sleepino on WhatsApp"><MessageCircle size={24} aria-hidden="true" /></a>
    </div>
  </>
}
