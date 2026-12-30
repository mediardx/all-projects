import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Quote, Star } from 'lucide-react'
import { apiRequest } from '../../data/api'
import { feedback } from '../../data/feedback'
import { googleListing, googleReviews } from '../../data/googleReviews'
import type { PublicReview } from '../../pages/Reviews'
import '../../styles/testimonials.css'

interface Voice { key: string; name: string; text: string; rating?: number; source: string }
function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return <p className="voice-stars" role="img" aria-label={rating + ' out of 5 stars'}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={size} aria-hidden="true" fill={star <= Math.round(rating) ? 'currentColor' : 'none'} />)}</p>
}

function VoiceCard({ voice }: { voice: Voice }) {
  return <article className="voice-card">
    <Quote className="voice-mark" size={34} fill="currentColor" aria-hidden="true" />
    {voice.rating && <Stars rating={voice.rating} />}
    <p>{voice.text}</p>
    <footer><span aria-hidden="true">{voice.name.charAt(0).toUpperCase()}</span><div><h3>{voice.name}</h3><small><BadgeCheck size={13} aria-hidden="true" /> {voice.source}</small></div></footer>
  </article>
}

const facts = [
  [googleListing.rating + ' ★', 'Average rating on Google'],
  [String(googleListing.count), 'Reviews on our Google listing'],
  ['Made in India', 'Delivered across India'],
  ['Cotton to satin', 'Pick the feel you like'],
  ['From ₹495', 'Bed sheets for every room'],
  ['WhatsApp help', 'Ask us before you order'],
]

/** A row that drifts sideways forever. Repeats only keep the loop filled and are not read out. */
function Row({ items, reverse }: { items: { key: string; card: ReactNode }[]; reverse?: boolean }) {
  const filled = Array.from({ length: Math.ceil(6 / items.length) }, () => items).flat()
  return <div className="voice-row">
    <div className="voice-track" data-reverse={reverse || undefined} style={{ animationDuration: filled.length * 7 + 's' }}>
      {[0, 1].map((copy) => <ul key={copy}>{filled.map((item, index) => <li key={item.key + index} aria-hidden={copy === 1 || index >= items.length}>{item.card}</li>)}</ul>)}
    </div>
  </div>
}

/** Real customer words only: Google reviews and published reviews, then feedback the store has collected. */
export function Testimonials() {
  const [reviews, setReviews] = useState<PublicReview[]>([])

  useEffect(() => {
    let live = true
    apiRequest<PublicReview[]>('reviews').then((rows) => { if (live) setReviews(rows.slice(0, 24)) }, () => {})
    return () => { live = false }
  }, [])

  const all: Voice[] = [
    ...googleReviews.map((review, index) => ({ key: 'google-' + index, ...review, source: 'Google review' })),
    ...reviews.map((review) => ({ key: review.id, name: review.name, text: review.text, rating: review.rating, source: 'Sleepino customer' })),
    ...feedback.map((item) => ({ key: item.name, name: item.name, text: item.summary, source: 'Customer feedback' })),
  ]
  // The same words are only ever shown once.
  const voices = [...new Map(all.map((voice) => [voice.text.trim().toLowerCase(), voice])).values()]
  // The moving wall holds the newest few dozen, to stay light; Google has the full list.
  const cards = voices.slice(0, 36).map((voice) => ({ key: voice.key, card: <VoiceCard voice={voice} /> }))
  const factCards = facts.map(([big, small]) => ({ key: big, card: <div className="voice-fact"><strong>{big}</strong><span>{small}</span></div> }))
  // With 18 or more reviews every row is reviews; until then the middle row shows store facts.
  const rows = cards.length >= 18
    ? [0, 1, 2].map((row) => cards.filter((_, index) => index % 3 === row))
    : [cards.slice(0, Math.ceil(cards.length / 2)), factCards, cards.slice(Math.ceil(cards.length / 2))]

  return <section className="voices section-space" aria-labelledby="voices-title">
    <header className="shell">
      <p className="eyebrow">Customer reviews</p>
      <h2 id="voices-title">Loved in bedrooms, <em>one night at a time.</em></h2>
      <div className="google-score">
        <strong>{googleListing.rating}</strong>
        <div><Stars rating={googleListing.rating} size={20} /><p>{googleListing.count} reviews on Google <small>as of {googleListing.checked}</small></p></div>
        <a className="button" href={googleListing.url} target="_blank" rel="noreferrer">Read all on Google</a>
      </div>
    </header>
    <div className="voice-wall">{rows.map((items, row) => <Row key={row} items={items} reverse={row === 1} />)}</div>
    <p className="voices-more"><Link className="text-link" to="/reviews">More customer feedback</Link></p>
  </section>
}
