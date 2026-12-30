import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumb, Empty, Loading, PageHeading, PageTitle } from '../components/ui'
import { priceText } from '../data/catalog'
import { minimumDepositPercent, splitPayment, type CheckoutResult, type OrderItem, type OrderReceipt, type OrderStatus, type ShippingAddress } from '../data/orders'
import { openPayment, type CheckoutResponse } from '../data/razorpay'
import { useStore } from '../state/store'
import './orders.css'

const api = (path: string) => import.meta.env.BASE_URL + 'api/' + path
const labels: Record<OrderStatus, string> = { pending: 'Pending confirmation', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }
const trackingStorage = 'sleepino-tracking-v1'
const pendingStorage = 'sleepino-checkout-v1'
type Tracking = { number: string; trackingCode: string }
type CheckoutSession = { fingerprint: string; checkoutId: string; trackingCode: string; itemsKey: string; started?: boolean; confirmation?: CheckoutResponse }
const emptyAddress: ShippingAddress = { name: '', phone: '', email: '', address: '', city: '', state: '', postcode: '' }

function randomHex(bytes: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (value) => value.toString(16).padStart(2, '0')).join('')
}
function readStored<T>(storage: Storage, key: string, fallback: T): T {
  try { return JSON.parse(storage.getItem(key) ?? 'null') as T ?? fallback } catch { return fallback }
}
function saveStored(storage: Storage, key: string, value: unknown) {
  try { storage.setItem(key, JSON.stringify(value)) } catch { /* storage may be unavailable */ }
}
async function request<T>(path: string, data?: unknown, key?: string, method = 'POST'): Promise<T> {
  const response = await fetch(api(path), {
    method: data === undefined ? 'GET' : method,
    headers: { ...(data === undefined ? {} : { 'Content-Type': 'application/json' }), ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('The order server is unavailable. Please try again.')
  const result = await response.json()
  if (!response.ok) throw new Error(result.message ?? 'The request could not be completed.')
  return result as T
}

function Receipt({ order }: { order: OrderReceipt }) {
  return <section className="order-summary receipt">
    <h2>Order {order.number}</h2><p className="order-status">{labels[order.status]}</p>
    <ul>{order.items.map((item) => <li key={item.productId + ':' + item.variantId}>
      <span>{item.quantity} × {item.title} · {item.size}</span><strong>{priceText(item.price * item.quantity)}</strong>
    </li>)}</ul>
    <p className="subtotal"><span>Delivery</span><strong>{priceText(order.shipping)}</strong></p>
    <p className="subtotal"><span>Total</span><strong>{priceText(order.total)}</strong></p>
    <p className="subtotal"><span>Paid online</span><strong>{priceText(order.paidOnline)}</strong></p>
    <p className="subtotal"><span>Cash on delivery</span><strong>{priceText(order.codDue)}</strong></p>
    {order.refundStatus && <p>Refund · {order.refundStatus}</p>}
  </section>
}

export function Checkout() {
  const { bag, clearBag } = useStore()
  const [address, setAddress] = useState(emptyAddress)
  const [quote, setQuote] = useState<{ items: OrderItem[]; subtotal: number; shipping: number; total: number; paymentAvailable: boolean }>()
  const [percent, setPercent] = useState<number>(minimumDepositPercent)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState<OrderReceipt>()
  const [code, setCode] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [recovery, setRecovery] = useState<CheckoutSession | undefined>(() => {
    const saved = readStored<CheckoutSession | null>(sessionStorage, pendingStorage, null)
    return saved?.started ? saved : undefined
  })
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    if (!bag.length) { setLoading(false); return () => { active = false } }
    const items = bag.map(({ product, variant, quantity }) => ({ productId: product.id, variantId: variant.id, quantity }))
    request<{ items: OrderItem[]; subtotal: number; shipping: number; total: number; paymentAvailable: boolean }>('checkout/quote', { items })
      .then((data) => { if (active) setQuote(data) },
        (err: unknown) => { if (active) { setQuote(undefined); setError(err instanceof Error ? err.message : 'Checkout is unavailable.') } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [attempt, bag])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    const items = bag.map(({ product, variant, quantity }) => ({ productId: product.id, variantId: variant.id, quantity }))
    try {
      // Retain the same private session on retries after a connection failure.
      const payload = JSON.stringify({ address, items, percent })
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload))), (v) => v.toString(16).padStart(2, '0')).join('')
      const previous = readStored<CheckoutSession | null>(sessionStorage, pendingStorage, null)
      const session: CheckoutSession = previous?.fingerprint === fingerprint ? previous : {
        fingerprint, checkoutId: randomHex(16), trackingCode: randomHex(32), itemsKey: JSON.stringify(items),
      }
      saveStored(sessionStorage, pendingStorage, session)
      let result: OrderReceipt
      if (session.confirmation) {
        result = await verify(session, session.confirmation)
      } else {
        const setup = await request<CheckoutResult>('orders', { checkoutId: session.checkoutId, trackingCode: session.trackingCode,
          address, items, expectedTotal: quote?.total, depositPercent: percent })
        if (setup.kind === 'complete') result = setup.order
        else {
          session.started = true
          saveStored(sessionStorage, pendingStorage, session); setRecovery(session)
          result = await pay(session, setup)
        }
      }
      finish(result, session)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not place the order. Please try again.') }
    finally { setBusy(false) }
  }

  function finish(result: OrderReceipt, session: CheckoutSession) {
    const tracked = readStored<Tracking[]>(localStorage, trackingStorage, [])
    saveStored(localStorage, trackingStorage, [{ number: result.number, trackingCode: session.trackingCode }, ...tracked].slice(0, 20))
    try { sessionStorage.removeItem(pendingStorage) } catch { /* storage may be unavailable */ }
    setCode(session.trackingCode); setOrder(result); setRecovery(undefined)
    const current = JSON.stringify(bag.map(({ product, variant, quantity }) => ({ productId: product.id, variantId: variant.id, quantity })))
    if (current === session.itemsKey) clearBag()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  async function pay(session: CheckoutSession, setup: Extract<CheckoutResult, { kind: 'payment' }>) {
    const confirmation = await openPayment({
      key: setup.keyId, order_id: setup.gatewayOrderId, amount: setup.amount, currency: setup.currency,
      name: 'Sleepino', description: 'Online deposit · ' + setup.number,
      prefill: { name: address.name, contact: address.phone, email: address.email }, theme: { color: '#48252d' },
    })
    session.confirmation = confirmation
    saveStored(sessionStorage, pendingStorage, session); setRecovery({ ...session })
    return verify(session, confirmation)
  }

  async function recover() {
    if (!recovery || busy) return
    setBusy(true); setError('')
    try {
      if (recovery.confirmation) {
        finish(await verify(recovery, recovery.confirmation), recovery)
      } else {
        const result = await request<CheckoutResult>('orders/payment/status', {
          checkoutId: recovery.checkoutId, trackingCode: recovery.trackingCode,
        })
        finish(result.kind === 'complete' ? result.order : await pay(recovery, result), recovery)
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Payment status is unavailable.') }
    finally { setBusy(false) }
  }

  async function verify(session: { checkoutId: string; trackingCode: string }, response: CheckoutResponse) {
    return request<OrderReceipt>('orders/payment/verify', {
      checkoutId: session.checkoutId, trackingCode: session.trackingCode,
      gatewayOrderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature,
    })
  }

  const split = quote ? splitPayment(quote.total, percent) : undefined
  const fields: Array<{ key: keyof ShippingAddress; label: string; auto: string; type?: string; required?: boolean; pattern?: string; max: number }> = [
    { key: 'name', label: 'Full name', auto: 'name', required: true, max: 100 },
    { key: 'phone', label: 'Mobile number', auto: 'tel-national', type: 'tel', required: true, pattern: '[6-9][0-9]{9}', max: 10 },
    { key: 'email', label: 'Email (optional)', auto: 'email', type: 'email', max: 254 },
    { key: 'address', label: 'Street address', auto: 'street-address', required: true, max: 500 },
    { key: 'city', label: 'City', auto: 'address-level2', required: true, max: 100 },
    { key: 'state', label: 'State', auto: 'address-level1', required: true, max: 100 },
    { key: 'postcode', label: 'PIN code', auto: 'postal-code', required: true, pattern: '[1-9][0-9]{5}', max: 6 },
  ]
  return <div className="shell route-shell">
    <PageTitle title="Checkout" /><Breadcrumb items={[{ label: 'Your bag', to: '/bag' }, { label: 'Checkout' }]} />
    <PageHeading title={order ? 'Order received' : 'Checkout'} />
    {order ? <><Receipt order={order} /><div className="order-note"><p>Keep your private tracking code with your order number.</p><code>{code}</code>
      <p>Orders placed in this browser can also be found on the orders page.</p><Link className="button button-primary" to="/orders">Track order</Link></div></> :
      recovery ? <section className="order-summary"><h2>Complete your payment</h2>
        <p>Check the existing payment before starting another checkout.</p>
        <button type="button" className="button button-primary" disabled={busy} onClick={() => void recover()}>
          {busy ? 'Checking payment…' : 'Check or resume payment'}
        </button>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="button" className="text-link" disabled={busy} onClick={() => {
          if (!window.confirm('Start over only if no money left your account. Continue?')) return
          try { sessionStorage.removeItem(pendingStorage) } catch { /* storage may be unavailable */ }
          setRecovery(undefined); setError('')
        }}>Start over</button>
        <Link className="text-link" to="/contact">Contact support</Link>
      </section> :
      !bag.length ? <Empty title="Your bag is empty."><Link className="button button-primary" to="/shop">Shop bedding</Link></Empty> :
      loading ? <Loading message="Loading checkout…" /> :
      !quote ? <div role="alert"><p>{error}</p><button className="button button-primary" onClick={() => setAttempt(attempt + 1)}>Try again</button></div> :
      <div className="bag-layout"><form className="checkout-form" onSubmit={submit}>
        <h2>Delivery details</h2>
        {fields.map(({ key, label, auto, type, required, pattern, max }) => <label key={key}>{label}
          <input name={key} autoComplete={auto} type={type ?? 'text'} required={required} pattern={pattern} maxLength={max}
            value={address[key]} onChange={(event) => setAddress({ ...address, [key]: event.target.value })} />
        </label>)}
        <fieldset className="deposit-picker"><legend>Online deposit</legend>
          <p>Pay at least 10% now. The remaining balance is due on delivery.</p>
          <label htmlFor="deposit-percent">Pay now · {percent}%</label>
          <input id="deposit-percent" type="range" min={minimumDepositPercent} max={100} step={1} value={percent}
            onChange={(event) => setPercent(Number(event.target.value))} />
        </fieldset>
        <p>Delivery within India. By placing your order, you agree to the <Link to="/terms-and-conditions">terms of service</Link> and acknowledge the <Link to="/privacy-policy">privacy policy</Link>.</p>
        {error && <div><p role="alert" className="form-error">{error}</p>
          <button type="button" className="text-link" disabled={busy} onClick={() => setAttempt((value) => value + 1)}>Refresh totals</button>
        </div>}
        {!quote.paymentAvailable && <p role="status" className="form-error">Online payments are temporarily unavailable. Checkout will open when the payment service is configured.</p>}
        <button className="button button-primary" disabled={busy || !quote.paymentAvailable} type="submit">
          {busy ? 'Confirming payment…' : 'Pay ' + priceText(split?.paidOnline ?? 0) + ' and place order'}
        </button>
      </form><aside className="order-summary"><h2>Order summary</h2>
        <p className="subtotal"><span>Items</span><strong>{priceText(quote.subtotal)}</strong></p>
        <p className="subtotal"><span>Delivery</span><strong>{priceText(quote.shipping)}</strong></p>
        <p className="subtotal"><span>Total</span><strong>{priceText(quote.total)}</strong></p>
        <p className="subtotal"><span>Pay online now ({percent}%)</span><strong>{priceText(split?.paidOnline ?? 0)}</strong></p>
        <p className="subtotal"><span>Cash on delivery</span><strong>{priceText(split?.codDue ?? 0)}</strong></p>
        <Link className="text-link" to="/bag">Edit your bag</Link>
      </aside></div>}
  </div>
}

export function Orders() {
  const [saved] = useState(() => readStored<Tracking[]>(localStorage, trackingStorage, []))
  const [number, setNumber] = useState('')
  const [code, setCode] = useState('')
  const [order, setOrder] = useState<OrderReceipt>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function track(tracking: Tracking) {
    setBusy(true); setError(''); setOrder(undefined)
    try { setOrder(await request<OrderReceipt>('orders/track', tracking)) }
    catch (err) { setError(err instanceof Error ? err.message : 'Tracking is unavailable.') }
    finally { setBusy(false) }
  }
  return <div className="shell route-shell">
    <PageTitle title="My orders" /><Breadcrumb items={[{ label: 'My orders' }]} /><PageHeading title="My orders">Track an order using the number and private code shown after checkout.</PageHeading>
    <div className="bag-layout"><form className="checkout-form" onSubmit={(event) => { event.preventDefault(); void track({ number: number.trim().toUpperCase(), trackingCode: code.trim().toLowerCase() }) }}>
      <label>Order number<input required value={number} onChange={(event) => setNumber(event.target.value)} placeholder="SL-…" /></label>
      <label>Private tracking code<input required value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" /></label>
      <button className="button button-primary" disabled={busy}>Track order</button>
      {saved.length > 0 && <div><h2>Orders in this browser</h2>{saved.map((entry) => <button className="text-link" type="button" key={entry.number} disabled={busy} onClick={() => void track(entry)}>{entry.number}</button>)}</div>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form><div>{busy && <Loading message="Checking order…" />}{order && <Receipt order={order} />}</div></div>
    <Link className="text-link" to="/contact">Get order support</Link>
  </div>
}
