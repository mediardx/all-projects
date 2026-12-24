import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumb, PageHeading, PageTitle } from '../components/ui'
import { apiRequest, errorMessage } from '../data/api'
import './orders.css'
import { feedback } from '../data/feedback'

export interface PublicReview { id: string; productId: string; name: string; rating: number; text: string; createdAt: string }

export function ReviewList({ productId }: { productId?: string }) {
  const [reviews, setReviews] = useState<PublicReview[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    apiRequest<PublicReview[]>('reviews' + (productId ? '?product=' + encodeURIComponent(productId) : ''))
      .then((data) => { if (active) setReviews(data) }, (err) => { if (active) setError(errorMessage(err)) })
    return () => { active = false }
  }, [productId])
  if (error) return <p role="status">{error}</p>
  if (!reviews.length) return <p>No published reviews yet.</p>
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
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    try {
      const result = await apiRequest<{ message: string }>('reviews', { productId, name, rating, text })
      setMessage(result.message); setName(''); setText('')
    } catch (error) { setMessage(errorMessage(error)) }
    finally { setBusy(false) }
  }
  return <section className="section-space product-reviews"><h2>Customer reviews</h2>
    <ReviewList productId={productId} />
    <form className="checkout-form" onSubmit={submit}><h3>Write a review</h3>
      <label>Display name<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Rating<select value={rating} onChange={(event) => setRating(Number(event.target.value))}>{[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select></label>
      <label>Your review<textarea required minLength={10} maxLength={1500} value={text} onChange={(event) => setText(event.target.value)} /></label>
      <button className="button button-primary" disabled={busy}>Submit review</button>
      {message && <p role="status">{message}</p>}
    </form>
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
