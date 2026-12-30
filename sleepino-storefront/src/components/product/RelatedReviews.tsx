import { useEffect, useState } from 'react'
import { BadgeCheck, ChevronLeft, ChevronRight } from 'lucide-react'
import { apiRequest } from '../../data/api'
import { feedback } from '../../data/feedback'
import { googleListing, googleReviews } from '../../data/googleReviews'
import type { PublicReview } from '../../pages/Reviews'
import '../../styles/related-reviews.css'

// Words that tie a review to a kind of product.
const topics: Record<string, RegExp> = {
  sheets: /bed ?sheet/i, fitted: /fitted/i, comforters: /comforter|dohar|quilt|blanket/i,
  pillows: /pillow/i, skirts: /skirt/i, more: /curtain|duvet/i,
}

interface Voice { name: string; text: string; rating?: number; source: string }

/**
 * Rotates the reviews that fit this product: its own first, then words about the same kind of item,
 * then words about no particular item. A review about something else is never shown.
 */
export function RelatedReviews({ productId, category }: { productId: string; category: string }) {
  const [own, setOwn] = useState<PublicReview[]>([])
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let live = true
    setOwn([]); setIndex(0)
    apiRequest<PublicReview[]>('reviews?product=' + encodeURIComponent(productId)).then((rows) => { if (live) setOwn(rows) }, () => {})
    return () => { live = false }
  }, [productId])

  const store: Voice[] = [
    ...googleReviews.map((item) => ({ ...item, source: 'Google review' })),
    ...feedback.map((item) => ({ name: item.name, text: item.summary, source: 'Customer feedback' })),
  ]
  const about = (text: string) => Object.keys(topics).filter((key) => topics[key].test(text))
  const voices: Voice[] = [
    ...own.map((item) => ({ name: item.name, text: item.text, rating: item.rating, source: 'Review of this product' })),
    ...store.filter((item) => about(item.text).includes(category)),
    ...store.filter((item) => !about(item.text).length),
  ]

  useEffect(() => {
    if (paused || voices.length < 2) return
    const timer = window.setInterval(() => setIndex((value) => value + 1), 2800)
    return () => window.clearInterval(timer)
  }, [paused, voices.length])

  const current = index % Math.max(voices.length, 1)
  const voice = voices[current]
  const step = (by: number) => setIndex((value) => (value + by + voices.length) % voices.length)

  return <div className="related-reviews" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <header className="related-head">
      <b>{googleListing.rating}</b>
      <div>
        <span className="related-stars" aria-hidden="true">★★★★★</span>
        <p>Sleepino store rating · <a href={googleListing.url} target="_blank" rel="noreferrer">{googleListing.count} Google reviews</a></p>
      </div>
      <a className="related-write" href="#reviews">Write a review</a>
    </header>
    {voice && <figure key={current}>
      {voice.rating && <span className="related-stars" role="img" aria-label={voice.rating + ' out of 5 stars'}>{'★'.repeat(voice.rating)}</span>}
      <blockquote>{voice.text}</blockquote>
      <figcaption><span aria-hidden="true">{voice.name.charAt(0).toUpperCase()}</span><b>{voice.name}<small><BadgeCheck size={13} aria-hidden="true" /> {voice.source}</small></b></figcaption>
    </figure>}
    {voices.length > 1 && <div className="related-nav">
      <span aria-hidden="true">{current + 1} / {voices.length}</span>
      <button type="button" aria-label="Previous review" onClick={() => step(-1)}><ChevronLeft size={17} aria-hidden="true" /></button>
      <button type="button" aria-label="Next review" onClick={() => step(1)}><ChevronRight size={17} aria-hidden="true" /></button>
    </div>}
  </div>
}
