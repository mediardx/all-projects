import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, ChevronDown, Droplets, Moon, Ruler, Star, Thermometer, Truck } from 'lucide-react'
import { apiRequest } from '../../data/api'
import { sleepExpert } from '../../data/store'
import type { PublicReview } from '../../pages/Reviews'
import '../../styles/product-extras.css'

/** Stars from approved customer reviews only. */
export function RatingSummary({ productId, onRatings }: { productId: string; onRatings: (ratings: number[]) => void }) {
  const [ratings, setRatings] = useState<number[]>()
  useEffect(() => {
    let live = true
    apiRequest<PublicReview[]>('reviews?product=' + encodeURIComponent(productId))
      .then((rows) => {
        if (!live) return
        const values = rows.map((row) => row.rating)
        setRatings(values)
        onRatings(values)
      }, () => {})
    return () => { live = false }
  }, [productId, onRatings])
  if (!ratings) return null
  const average = ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : 0
  const halfStars = Math.round(average * 2) / 2
  const row = [1, 2, 3, 4, 5].map((star) => <Star key={star} size={18} aria-hidden="true" />)
  return <a className="rating-summary" href="#reviews">
    {ratings.length > 0 && <b>{average.toFixed(1)}</b>}
    <span className="stars" role="img" aria-label={ratings.length ? average.toFixed(1) + ' out of 5 stars' : 'Not rated yet'}>
      <span>{row}</span>
      <span className="stars-filled" style={{ width: halfStars * 20 + '%' }}>{row}</span>
    </span>
    <ChevronDown size={14} aria-hidden="true" />
    <span className="rating-count">{ratings.length ? '(' + ratings.length.toLocaleString('en-IN') + ')' : 'Be the first to review'}</span>
  </a>
}

// From the shipping policy: delivery takes 4 to 9 days.
const fastestDays = 4
const slowestDays = 9

const dateAfter = (days: number) => new Date(Date.now() + days * 86_400_000)
  .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

export function DeliveryCheck() {
  const [pin, setPin] = useState('')
  const [result, setResult] = useState('')
  function check(event: FormEvent) {
    event.preventDefault()
    setResult(/^[1-9]\d{5}$/.test(pin)
      ? 'Usual delivery: ' + dateAfter(fastestDays) + ' to ' + dateAfter(slowestDays) + '. We confirm your PIN code after the order.'
      : 'Enter a 6-digit PIN code.')
  }
  return <form className="delivery-check" onSubmit={check}>
    <label htmlFor="pin"><Truck size={18} aria-hidden="true" /> Check delivery date</label>
    <div>
      <input id="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="PIN code" value={pin}
        onChange={(event) => { setPin(event.target.value.replace(/\D/g, '')); setResult('') }} />
      <button className="button button-primary">Check</button>
    </div>
    <p role="status">{result}</p>
    <small>Estimate for in-stock items, based on our 4–9 day delivery timeline.</small>
  </form>
}

const tips = [
  { title: 'Wash before first use', text: 'Washing removes loose fibres and finishing residue, and the fabric feels softer.' },
  { title: 'Change sheets weekly', text: 'Sweat and skin collect in bedding. Weekly washing keeps the bed fresh, more often in humid weather.' },
  { title: 'Match the layer to the season', text: 'Use a light dohar on warm nights and a heavier comforter when it turns cold.' },
  { title: 'Measure the mattress depth', text: 'For a fitted sheet, check length, width and height so the elastic sits properly.' },
]

/** Shows a named expert only when a real, consenting one is set in data/store.ts. */
const tipIcons = [Droplets, CalendarDays, Thermometer, Ruler]

export function SleepAdvice() {
  return <section className="section-space advice" aria-labelledby="advice-title">
    <p className="eyebrow"><Moon size={14} aria-hidden="true" /> Sleep well</p>
    <h2 id="advice-title">{sleepExpert ? 'Expert advice' : 'Sleep care guide'}</h2>
    {sleepExpert && <figure className="advice-expert">
      <img src={sleepExpert.photo} alt={sleepExpert.name} loading="lazy" />
      <blockquote><p>“{sleepExpert.quote}”</p><cite>{sleepExpert.name}, {sleepExpert.credentials}</cite></blockquote>
    </figure>}
    <ul>{tips.map((tip, i) => { const Icon = tipIcons[i % tipIcons.length]; return <li key={tip.title}>
      <span className="advice-icon"><Icon size={26} aria-hidden="true" /></span>
      <span className="advice-step" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
      <h3>{tip.title}</h3><p>{tip.text}</p>
    </li> })}</ul>
  </section>
}
