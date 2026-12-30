import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumb, PageHeading, PageTitle } from '../components/ui'
import { apiRequest, errorMessage } from '../data/api'
import './orders.css'
import '../styles/product-reviews.css'
import { feedback } from '../data/feedback'
import { suggestLine, tidy } from '../data/reviewText'

export interface PublicReview { id: string; productId: string; name: string; rating: number; text: string; createdAt: string }

export function ReviewList({ productId, empty = <p>No published reviews yet.</p> }: { productId?: string; empty?: ReactNode }) {
  const [reviews, setReviews] = useState<PublicReview[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    apiRequest<PublicReview[]>('reviews' + (productId ? '?product=' + encodeURIComponent(productId) : ''))
      .then((data) => { if (active) setReviews(data) }, (err) => { if (active) setError(errorMessage(err)) })
    return () => { active = false }
  }, [productId])
  if (error) return <p role="status">{error}</p>
  if (!reviews.length) return empty
  return <div className="review-grid">{reviews.map((review) => <article key={review.id}>
    <p aria-label={review.rating + ' out of 5 stars'}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p>
    <p>{review.text}</p><h3>{review.name}</h3>
    {!productId && <Link className="text-link" to={'/product/' + encodeURIComponent(review.productId)}>View product</Link>}
  </article>)}</div>
}

export function ProductReviews({ productId }: { productId: string }) {
  const [name, setName] = useState('')
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [suggestion, setSuggestion] = useState('')
  const [fixing, setFixing] = useState(false)
  const [next, setNext] = useState('')
  useEffect(() => {
    setNext('')
    if (!open || text.trim().length < 8) return
    let live = true
    // Wait for a pause in typing, then offer one line that follows what they are saying.
    const timer = window.setTimeout(() => {
      apiRequest<{ text: string }>('reviews/suggest', { text, rating }).then((result) => result.text, () => suggestLine(text, rating))
        .then((line) => { if (live) setNext(line) })
    }, 900)
    return () => { live = false; window.clearTimeout(timer) }
  }, [open, text, rating])
  const accept = () => {
    const value = (tidy(text) + ' ' + next).slice(0, 1500)
    checked.current = value
    setText(value); setSuggestion(''); setNext('')
  }
  const checked = useRef('')
  // Runs by itself when the customer leaves the box; they still decide whether to use the correction.
  async function fix() {
    if (fixing || text.trim().length < 10 || checked.current === text) return
    checked.current = text
    setFixing(true); setMessage(''); setSuggestion('')
    const better = await apiRequest<{ text: string }>('reviews/polish', { text }).then((result) => result.text, () => tidy(text))
    if (better !== text) setSuggestion(better)
    setFixing(false)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    try {
      const result = await apiRequest<{ message: string }>('reviews', { productId, name, rating, text })
      setMessage(result.message); setName(''); setText(''); setSuggestion('')
    } catch (error) { setMessage(errorMessage(error)) }
    finally { setBusy(false) }
  }
  return <section className="section-space product-reviews" aria-labelledby="product-reviews-title">
    <div className="review-banner">
      <div className="review-slides" aria-hidden="true">{['story', 'comforters', 'satin-white', 'sheets'].map((name) =>
        <img key={name} src={import.meta.env.BASE_URL + 'images/' + name + '-840.webp'} alt="" loading="lazy" decoding="async" />)}</div>
      <div className="review-invite">
        <p className="eyebrow">Customer reviews</p>
        <h2 id="product-reviews-title">Slept on it? Tell us how it felt.</h2>
        <p>Your honest words help the next person pick the right one.</p>
      </div>
      <button type="button" className="button" aria-expanded={open} aria-controls="review-form" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Write a review'}</button>
    </div>
    {open && <form id="review-form" className="review-form" onSubmit={submit}>
      <fieldset className="review-wide star-picker">
        <legend>How was it?</legend>
        {[1,2,3,4,5].map((n) => <label key={n} data-lit={n <= rating}>
          <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
          <span aria-hidden="true">★</span><span className="sr-only">{n} stars</span>
        </label>)}
        <b>{['Poor', 'Could be better', 'Okay', 'Good', 'Loved it'][rating - 1]}</b>
      </fieldset>
      <label className="review-wide">Your name<input required maxLength={80} autoComplete="name" placeholder="As you want it shown" value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label className="review-wide">Your review<textarea required minLength={10} maxLength={1500} value={text} onChange={(event) => { setText(event.target.value); setSuggestion('') }} onBlur={fix} spellCheck lang="en-IN" placeholder="Start writing in your own words…"
        onKeyDown={(event) => {
          if (!next) return
          if (event.key === 'Tab' && !event.shiftKey) { event.preventDefault(); accept() } else if (event.key === 'Escape') setNext('')
        }} /></label>
      {next && !suggestion && <button type="button" className="review-wide review-next" onMouseDown={(event) => event.preventDefault()} onClick={accept}>
        <span>{next}</span><small>Tap or press Tab to add, if it is true for you</small>
      </button>}
      <div className="review-wide review-helper">
        <small role="status">{fixing ? '✨ Checking your grammar…' : '✨ AI checks grammar and spelling automatically. Your opinion stays as you wrote it.'}</small>
      </div>
      {suggestion && <div className="review-wide review-suggestion" role="status">
        <p>{suggestion}</p>
        <button type="button" className="button" onClick={() => { checked.current = suggestion; setText(suggestion); setSuggestion('') }}>Use this</button>
        <button type="button" className="text-link" onClick={() => setSuggestion('')}>Keep mine</button>
      </div>}
      <button className="button button-primary review-wide" disabled={busy}>{busy ? 'Sending…' : 'Post my review'}</button>
      {message && <p role="status">{message}</p>}
    </form>}
    <ReviewList productId={productId} empty={null} />
  </section>
}

export function Reviews() {
  return <div className="shell route-shell"><PageTitle title="Customer reviews" />
    <Breadcrumb items={[{ label: 'Customer reviews' }]} /><PageHeading title="Customer reviews" />
    <section aria-label="Customer feedback highlights"><div className="review-grid">{feedback.map((review) =>
      <article key={review.name}><span className="review-mark" aria-hidden="true">✳</span><p>{review.summary}</p><h3>{review.name}</h3></article>,
    )}</div></section>
    <section className="section-space"><h2>Recent reviews</h2><ReviewList /></section>
    <Link className="text-link" to="/shop">Explore products</Link>
  </div>
}
