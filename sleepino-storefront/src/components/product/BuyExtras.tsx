import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Banknote, Flame, Lock, PackageCheck, RotateCcw, Share2, ShoppingBag, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import '../../styles/buy-extras.css'
import { PaymentLogos } from '../PaymentLogos'

// Each line repeats what the store's shipping, returns and checkout pages already say.
const promises = [
  { icon: Truck, title: '4–9 day delivery', text: 'All over India', link: '/shipping-policy' },
  { icon: PackageCheck, title: 'Quick dispatch', text: 'In stock: within 2 business days', link: '/shipping-policy' },
  { icon: Banknote, title: 'Cash on delivery', text: 'With a 10% online deposit', link: '/shipping-policy' },
  { icon: RotateCcw, title: 'Returns', text: '3 days on most products', link: '/return-policy' },
]

/** Urgency from real facts only: the latest delivery date, and stock when it is truly low. */
export function Urgency({ stock }: { stock?: number }) {
  // Orders are delivered within 9 days at most, so this is the date to promise.
  const by = new Date(Date.now() + 9 * 86400000).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const low = stock !== undefined && stock > 0 && stock <= 5
  return <div className="urgency">
    {low && <p className="urgency-low"><Flame size={17} aria-hidden="true" /> <span><b>Only {stock} left</b> in this size</span></p>}
    <p><span className="urgency-dot" aria-hidden="true" /> <span>Order today, get it <b>by {by}</b></span></p>
  </div>
}

export function BuyPromises() {
  return <ul className="buy-promises">{promises.map(({ icon: Icon, title, text, link }) => <li key={title}>
    <Link to={link}><Icon size={20} aria-hidden="true" /><span><b>{title}</b>{text}</span></Link>
  </li>)}
    <li className="pay-box">
      <p><Lock size={15} aria-hidden="true" /> <b>Secure payment</b> Online payments by Razorpay</p>
      <PaymentLogos />
    </li>
  </ul>
}

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href })
      else { await navigator.clipboard.writeText(location.href); setCopied(true) }
    } catch { /* The shopper closed the share sheet. */ }
  }
  return <button type="button" className="share-link" onClick={share}><Share2 size={18} aria-hidden="true" /> <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span></button>
}

/** Appears once the main button has scrolled away, so buying never needs a scroll back up. */
export function BuyBar({ name, price, disabled, onAdd }: { name: string; price: string; disabled: boolean; onAdd: () => void }) {
  const marker = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    // Hidden again over the footer, so it never covers the footer's own buttons.
    const check = () => setShown((marker.current?.getBoundingClientRect().top ?? 1) < 0
      && (document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity) > window.innerHeight)
    window.addEventListener('scroll', check, { passive: true })
    check()
    return () => window.removeEventListener('scroll', check)
  }, [])
  return <>
    <span ref={marker} />
    {shown && <div className="buy-bar">
      <p><b>{name}</b><span>{price}</span></p>
      <button type="button" className="button cta-bag" disabled={disabled} onClick={onAdd}><ShoppingBag size={18} aria-hidden="true" /> {disabled ? 'Unavailable' : 'Add to bag'}</button>
    </div>}
  </>
}

// Mouse users can look closely by moving over the main photo.
export function zoom(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--zx', ((event.clientX - box.left) / box.width) * 100 + '%')
  event.currentTarget.style.setProperty('--zy', ((event.clientY - box.top) / box.height) * 100 + '%')
}
