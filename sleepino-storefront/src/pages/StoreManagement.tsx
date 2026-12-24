import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumb, PageHeading, PageTitle } from '../components/ui'
import { apiRequest, errorMessage } from '../data/api'
import { priceText } from '../data/catalog'
import type { OrderStatus, StaffOrder } from '../data/orders'
import type { PublicReview } from './Reviews'
import './orders.css'

type PendingReview = Omit<PublicReview, 'id'> & { _id: string }
const next: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'], delivered: [], cancelled: [],
}

export default function StoreManagement() {
  const [key, setKey] = useState('')
  const [orders, setOrders] = useState<StaffOrder[]>()
  const [reviews, setReviews] = useState<PendingReview[]>([])
  const [paymentIssues, setPaymentIssues] = useState<Array<{ number: string; amount: number }>>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function refresh() {
    const [orderData, reviewData, issues] = await Promise.all([
      apiRequest<StaffOrder[]>('admin/orders', undefined, key),
      apiRequest<PendingReview[]>('admin/reviews', undefined, key),
      apiRequest<Array<{ number: string; amount: number }>>('admin/payment-issues', undefined, key),
    ])
    setOrders(orderData); setReviews(reviewData); setPaymentIssues(issues)
  }
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    try { await refresh() } catch (error) { setMessage(errorMessage(error)); setOrders(undefined) }
    finally { setBusy(false) }
  }
  async function changeOrder(number: string, status: OrderStatus) {
    setBusy(true); setMessage('')
    try { await apiRequest('admin/orders/' + encodeURIComponent(number), { status }, key, 'PATCH'); await refresh() }
    catch (error) { setMessage(errorMessage(error)) } finally { setBusy(false) }
  }
  async function moderate(id: string, approved: boolean) {
    setBusy(true); setMessage('')
    try { await apiRequest('admin/reviews/' + encodeURIComponent(id), { approved }, key, 'PATCH'); await refresh() }
    catch (error) { setMessage(errorMessage(error)) } finally { setBusy(false) }
  }
  async function refundIssue(number: string) {
    setBusy(true); setMessage('')
    try { await apiRequest('admin/payment-issues/' + encodeURIComponent(number) + '/refund', {}, key); await refresh() }
    catch (error) { setMessage(errorMessage(error)) } finally { setBusy(false) }
  }
  return <div className="shell route-shell"><PageTitle title="Store management" />
    <Breadcrumb items={[{ label: 'Store management' }]} /><PageHeading title="Store management" />
    {!orders ? <form className="checkout-form" onSubmit={unlock}><label>Staff key
      <input type="password" required autoComplete="off" value={key} onChange={(event) => setKey(event.target.value)} /></label>
      <button className="button button-primary" disabled={busy}>Open management</button></form> : <>
      <div className="management-actions"><button className="button button-outline" disabled={busy} onClick={() => { setOrders(undefined); setReviews([]); setPaymentIssues([]); setKey('') }}>Lock</button>
      <Link className="text-link" to="/admin/products">Catalog upload</Link></div>
      <h2 className="management-heading">Orders</h2>
      {orders.length ? orders.map((order) => <article className="management-card" key={order.number}>
        <h3>{order.number} · {order.status}</h3>
        <p>{order.address.name} · {order.address.phone} {order.address.email}</p>
        <p>{[order.address.address, order.address.city, order.address.state, order.address.postcode].join(', ')}</p>
        <ul>{order.items.map((item) => <li key={item.productId + ':' + item.variantId}>{item.quantity} × {item.title} · {item.size}</li>)}</ul>
        <p>Total {priceText(order.total)} · Paid online {priceText(order.paidOnline)} · COD {priceText(order.codDue)}</p>
        {order.refundStatus && <p>Refund · {order.refundStatus}</p>}
        <div className="management-actions">{next[order.status].map((status) => <button className="button button-outline" key={status} disabled={busy} onClick={() => void changeOrder(order.number, status)}>Mark {status}</button>)}</div>
      </article>) : <p>No orders yet.</p>}
      {paymentIssues.length > 0 && <section><h2 className="management-heading">Late payments requiring refund</h2>
        {paymentIssues.map((issue) => <article className="management-card" key={issue.number}>
          <h3>{issue.number} · {priceText(issue.amount)}</h3>
          <p>This payment arrived after the stock reservation expired.</p>
          <button className="button button-outline" disabled={busy} onClick={() => void refundIssue(issue.number)}>Refund deposit</button>
        </article>)}
      </section>}
      <h2 className="management-heading">Reviews awaiting moderation</h2>
      {reviews.length ? reviews.map((review) => <article className="management-card" key={review._id}>
        <h3>{review.name} · {review.rating}/5</h3><p>Product {review.productId}</p><p>{review.text}</p>
        <div className="management-actions"><button className="button button-primary" disabled={busy} onClick={() => void moderate(review._id, true)}>Approve</button>
        <button className="button button-outline" disabled={busy} onClick={() => void moderate(review._id, false)}>Reject</button></div>
      </article>) : <p>No reviews awaiting moderation.</p>}
    </>}
    {message && <p role="alert" className="form-error">{message}</p>}
  </div>
}
