import { createHash, randomBytes } from 'node:crypto'
import { Router, type Request, type RequestHandler } from 'express'
import type { Db, Document } from 'mongodb'
import type { Product } from '../src/data/catalog'
import { minimumDepositPercent, splitPayment, type CheckoutConfig, type CheckoutResult, type OrderItem, type OrderReceipt, type OrderStatus, type ShippingAddress, type StaffOrder } from '../src/data/orders'
import { createRazorpayGateway, type GatewayPayment, type PaymentGateway } from './razorpay'
import { clientIp } from './clientIp'

interface Inventory extends Document {
  _id: string
  productId: string
  remaining: number
  holds?: Record<string, number>
}

interface OrderDocument extends Document, Omit<StaffOrder, 'depositPercent' | 'paidOnline' | 'codDue'> {
  _id: string
  tokenHash: string
  internalState: 'processing' | 'awaiting_payment' | 'ready' | 'expired' | 'payment_review'
  payment?: {
    percent: number
    depositPaise: number
    codPaise: number
    gatewayOrderId?: string
    paymentId?: string
    capturedAt?: string
    refundId?: string
    refundStatus?: string
  }
  setupLeaseUntil?: Date
  cancellationPending?: boolean
  releasedAt?: Date
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const inventoryId = (product: string, variant: string) => JSON.stringify([product, variant])
const money = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
const number = () => 'SL-' + randomBytes(8).toString('hex').toUpperCase()
const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

function addressFrom(value: unknown): ShippingAddress | undefined {
  if (!value || typeof value !== 'object') return
  const data = value as Record<string, unknown>
  const field = (key: string, max: number) => typeof data[key] === 'string' ? data[key].trim().slice(0, max) : ''
  const address = {
    name: field('name', 100), phone: field('phone', 20).replace(/[\s-]/g, ''),
    email: field('email', 254), address: field('address', 500), city: field('city', 100),
    state: field('state', 100), postcode: field('postcode', 6),
  }
  if (!address.name || !/^[6-9]\d{9}$/.test(address.phone) || !address.address || !address.city ||
      !address.state || !/^[1-9]\d{5}$/.test(address.postcode) ||
      (address.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email))) return
  return address
}

function receipt(order: OrderDocument): OrderReceipt {
  const { number, status, createdAt, items, subtotal, shipping, total } = order
  return { number, status, createdAt, items, subtotal, shipping, total,
    refundStatus: order.payment?.refundStatus, depositPercent: order.payment?.percent ?? 0, paidOnline: (order.payment?.depositPaise ?? 0) / 100,
    codDue: status === 'cancelled' ? 0 : order.payment ? order.payment.codPaise / 100 : total }
}

function paymentSession(order: OrderDocument): CheckoutResult {
  const payment = order.payment!
  return { kind: 'payment', keyId: '', gatewayOrderId: payment.gatewayOrderId!,
    amount: payment.depositPaise, currency: 'INR', number: order.number,
    breakdown: { depositPercent: payment.percent, paidOnline: payment.depositPaise / 100, codDue: payment.codPaise / 100 } }
}

function staffView(order: OrderDocument): StaffOrder {
  return { ...receipt(order), address: order.address, refundStatus: order.payment?.refundStatus }
}

export function createOrderRouter(db: Db | undefined, getProducts: () => Promise<Product[]>, requireStaff: RequestHandler, gateway: PaymentGateway = createRazorpayGateway(), options: { shippingFee?: string; backgroundTasks?: boolean } = {}) {
  const router = Router()
  const inventory = db?.collection<Inventory>('inventory')
  const orders = db?.collection<OrderDocument>('orders')
  const configuredFee = Number(options.shippingFee ?? process.env.SLEEPINO_SHIPPING_FEE_INR ?? 0)
  const shipping = Number.isFinite(configuredFee) && configuredFee >= 0 ? money(configuredFee) : 0
  const config: CheckoutConfig = { shipping, minimumDepositPercent, paymentAvailable: gateway.available && !!db }
  const limit = new Map<string, { count: number; reset: number }>()

  function throttle(request: Request) {
    const key = clientIp(request)
    const now = Date.now()
    if (limit.size > 10000) for (const [ip, entry] of limit) if (entry.reset < now) limit.delete(ip)
    const entry = limit.get(key)
    if (!entry || entry.reset < now) {
      limit.set(key, { count: 1, reset: now + 60_000 })
      return false
    }
    return ++entry.count > 20
  }

  router.get('/checkout/config', (_request, response) => {
    if (!db) return response.status(503).json({ message: 'Ordering is temporarily unavailable.' })
    return response.json(config)
  })

  function session(order: OrderDocument): CheckoutResult {
    const result = paymentSession(order)
    return result.kind === 'payment' ? { ...result, keyId: gateway.keyId } : result
  }

  async function release(order: OrderDocument) {
    const hold = 'holds.' + order._id
    for (const item of order.items) {
      const id = inventoryId(item.productId, item.variantId)
      await inventory!.updateOne({ _id: id, [hold]: { $exists: true } }, {
        $inc: { remaining: item.quantity }, $unset: { [hold]: '' },
      })
    }
    await orders!.updateOne({ _id: order._id }, { $set: { releasedAt: new Date() } })
  }

  async function confirmCaptured(payment: GatewayPayment) {
    if (!orders || payment.status !== 'captured' || payment.currency !== 'INR' || (payment.amount_refunded ?? 0) > 0) return
    const order = await orders.findOne({ 'payment.gatewayOrderId': payment.order_id })
    if (!order?.payment || payment.amount !== order.payment.depositPaise) return
    if (order.internalState === 'ready') {
      if (order.payment.paymentId !== payment.id) {
        // Paid twice: record it for a staff refund instead of making the webhook retry forever.
        await orders.updateOne({ _id: order._id }, { $addToSet: { 'payment.extraPaymentIds': payment.id } })
        console.error('Second payment on order ' + order.number + ' needs a refund: ' + payment.id)
      }
      return order
    }
    if (order.internalState === 'payment_review') return order
    const next = order.internalState === 'awaiting_payment' ? 'ready' : order.internalState === 'expired' ? 'payment_review' : undefined
    if (!next) return
    await orders.updateOne({ _id: order._id, internalState: order.internalState }, {
      $set: { internalState: next, 'payment.paymentId': payment.id, 'payment.capturedAt': new Date().toISOString() },
    })
    if (next === 'payment_review') await release(order)
    return await orders.findOne({ _id: order._id }) ?? undefined
  }

  router.post('/orders/payment/status', async (request, response) => {
    if (throttle(request)) return response.status(429).json({ message: 'Please wait a minute before trying again.' })
    if (!orders || !gateway.available) return response.status(503).json({ message: 'Payment status is unavailable.' })
    const { checkoutId, trackingCode } = request.body ?? {}
    if (typeof checkoutId !== 'string' || !/^[a-f0-9]{32}$/.test(checkoutId) ||
        typeof trackingCode !== 'string' || !/^[a-f0-9]{64}$/.test(trackingCode)) {
      return response.status(400).json({ message: 'Invalid checkout session.' })
    }
    try {
      const order = await orders.findOne({ _id: checkoutId, tokenHash: hash(trackingCode) })
      if (!order?.payment) return response.status(404).json({ message: 'Checkout not found.' })
      if (order.internalState === 'ready') return response.json({ kind: 'complete', order: receipt(order) } satisfies CheckoutResult)
      if (order.internalState !== 'awaiting_payment' || !order.payment.gatewayOrderId) {
        return response.status(409).json({ message: 'This checkout needs support. Check your payment before starting again.' })
      }
      const payments = await gateway.paymentsForOrder(order.payment.gatewayOrderId)
      const captured = payments.find((payment) => payment.status === 'captured')
      if (captured) {
        const finished = await confirmCaptured(captured)
        if (finished?.internalState === 'ready') return response.json({ kind: 'complete', order: receipt(finished) } satisfies CheckoutResult)
      }
      if (payments.some((payment) => payment.status === 'authorized' || payment.status === 'captured')) {
        return response.status(409).json({ message: 'Payment is being confirmed. Check again shortly without paying again.' })
      }
      return response.json(session(order))
    } catch { return response.status(503).json({ message: 'Payment status is temporarily unavailable.' }) }
  })

  router.post('/orders/payment/verify', async (request, response) => {
    if (throttle(request)) return response.status(429).json({ message: 'Please wait a minute before trying again.' })
    if (!orders || !gateway.available) return response.status(503).json({ message: 'Payment verification is unavailable.' })
    const { checkoutId, trackingCode, gatewayOrderId, paymentId, signature } = request.body ?? {}
    if (typeof checkoutId !== 'string' || !/^[a-f0-9]{32}$/.test(checkoutId) ||
        typeof trackingCode !== 'string' || !/^[a-f0-9]{64}$/.test(trackingCode) ||
        typeof gatewayOrderId !== 'string' || !/^order_[A-Za-z0-9]+$/.test(gatewayOrderId) ||
        typeof paymentId !== 'string' || !/^pay_[A-Za-z0-9]+$/.test(paymentId) ||
        typeof signature !== 'string') return response.status(400).json({ message: 'Invalid payment response.' })
    try {
      const order = await orders.findOne({ _id: checkoutId, tokenHash: hash(trackingCode) })
      const storedId = order?.payment?.gatewayOrderId
      if (!order || !storedId || storedId !== gatewayOrderId || !gateway.verifyCheckout(storedId, paymentId, signature)) {
        return response.status(400).json({ message: 'Payment verification failed. Contact support if you were charged.' })
      }
      const payment = await gateway.payment(paymentId)
      if (payment.order_id !== storedId || payment.id !== paymentId || payment.amount !== order.payment?.depositPaise || payment.currency !== 'INR') {
        return response.status(400).json({ message: 'Payment details do not match this order.' })
      }
      const finished = await confirmCaptured(payment)
      if (!finished || finished.internalState !== 'ready') {
        return response.status(409).json({ message: 'Payment is awaiting capture or needs review. Retry confirmation without paying again.' })
      }
      return response.json(receipt(finished))
    } catch { return response.status(503).json({ message: 'Payment verification is temporarily unavailable. Retry confirmation.' }) }
  })

  const webhook: RequestHandler = async (request, response) => {
    if (!orders || !gateway.available || !Buffer.isBuffer(request.body)) return response.sendStatus(503)
    const signature = request.get('X-Razorpay-Signature') ?? ''
    if (!gateway.verifyWebhook(request.body, signature)) return response.sendStatus(400)
    try {
      const event = JSON.parse(request.body.toString('utf8')) as {
        event?: string; payload?: { payment?: { entity?: GatewayPayment }; refund?: { entity?: { payment_id?: string; status?: string } } }
      }
      if (event.event === 'payment.captured') {
        const payment = event.payload?.payment?.entity
        if (!payment?.id || !payment.order_id) return response.sendStatus(400)
        // Other applications may share the same Razorpay account.
        if (!await orders.findOne({ 'payment.gatewayOrderId': payment.order_id }, { projection: { _id: 1 } })) {
          return response.json({ received: true })
        }
        const finished = await confirmCaptured(payment)
        // Retry if the provider notified us before the gateway ID was persisted.
        if (!finished) return response.sendStatus(503)
      } else if (event.event === 'refund.processed' || event.event === 'refund.failed') {
        const refund = event.payload?.refund?.entity
        if (refund?.payment_id) await orders.updateOne({ 'payment.paymentId': refund.payment_id }, {
          $set: { 'payment.refundStatus': event.event === 'refund.processed' ? 'processed' : 'failed' },
        })
      }
      return response.json({ received: true })
    } catch { return response.sendStatus(503) }
  }

  let sweeping = false
  async function reconcile() {
    if (!orders || !inventory || !gateway.available || sweeping) return
    sweeping = true
    try {
      const cutoff = new Date(Date.now() - 45 * 60_000).toISOString()
      const stale = await orders.find({ internalState: { $in: ['processing', 'awaiting_payment'] },
        'payment.percent': { $exists: true }, createdAt: { $lt: cutoff } }).limit(100).toArray()
      for (const order of stale) {
        try {
          const providerOrder = order.payment?.gatewayOrderId ? { id: order.payment.gatewayOrderId } : await gateway.findOrder(order.number)
          if (providerOrder) {
            await orders.updateOne({ _id: order._id }, { $set: { 'payment.gatewayOrderId': providerOrder.id } })
            const payments = await gateway.paymentsForOrder(providerOrder.id)
            const captured = payments.find((payment) => payment.status === 'captured')
            if (captured) {
              // Make a recovered provider order visible to the capture handler.
              await orders.updateOne({ _id: order._id, internalState: 'processing' }, { $set: { internalState: 'awaiting_payment' } })
              await confirmCaptured(captured)
              continue
            }
            if (payments.some((payment) => payment.status === 'authorized')) continue
          }
          const expired = await orders.updateOne({ _id: order._id, internalState: order.internalState,
            $or: [{ setupLeaseUntil: { $exists: false } }, { setupLeaseUntil: { $lt: new Date() } }] },
            { $set: { internalState: 'expired' } })
          if (expired.modifiedCount) await release(order)
        } catch { /* retry on the next sweep */ }
      }
      // Finish releases interrupted after an expiry was recorded.
      const expired = await orders.find({ internalState: { $in: ['expired', 'payment_review'] }, releasedAt: { $exists: false } }).limit(100).toArray()
      for (const order of expired) await release(order)
    } finally { sweeping = false }
  }
  if (options.backgroundTasks && orders && gateway.available) {
    const timer = setInterval(() => { void reconcile().catch(() => {}) }, 5 * 60_000)
    timer.unref()
  }

  router.post('/checkout/quote', async (request, response) => {
    if (!inventory) return response.status(503).json({ message: 'Ordering is temporarily unavailable.' })
    const lines = request.body?.items
    if (!Array.isArray(lines) || !lines.length || lines.length > 50) {
      return response.status(400).json({ message: 'Your bag is empty or invalid.' })
    }
    try {
      const products = new Map((await getProducts()).map((product) => [product.id, product]))
      const seen = new Set<string>()
      const items: OrderItem[] = []
      for (const line of lines as Array<Record<string, unknown>>) {
        if (!line || typeof line.productId !== 'string' || typeof line.variantId !== 'string' ||
            !Number.isInteger(line.quantity) || Number(line.quantity) < 1 || Number(line.quantity) > 99) {
          return response.status(400).json({ message: 'The bag contains an invalid item.' })
        }
        const product = products.get(line.productId)
        const variant = product?.variants.find((item) => item.id === line.variantId)
        const key = inventoryId(line.productId, line.variantId)
        if (!product || !variant?.available || (variant.stock !== undefined && variant.stock < Number(line.quantity)) || seen.has(key)) {
          return response.status(409).json({ message: (product?.title ?? 'An item') + ' is unavailable or has insufficient stock. Review your bag.' })
        }
        seen.add(key)
        items.push({ productId: product.id, variantId: variant.id, title: product.title, size: variant.size,
          colour: variant.color || product.color || '', quantity: Number(line.quantity), price: variant.price,
          image: variant.image || product.images?.[0] })
      }
      const subtotal = money(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
      return response.json({ items, subtotal, total: money(subtotal + shipping), ...config })
    } catch { return response.status(503).json({ message: 'Checkout is temporarily unavailable.' }) }
  })

  router.post('/orders', async (request, response) => {
    if (throttle(request)) return response.status(429).json({ message: 'Please wait a minute before trying again.' })
    if (!orders || !inventory || !gateway.available) return response.status(503).json({ message: 'Online payments are not configured. Checkout is temporarily unavailable.' })
    const { checkoutId, trackingCode, address: input, items: lines, expectedTotal, depositPercent } = request.body ?? {}
    if (typeof checkoutId !== 'string' || !/^[a-f0-9]{32}$/.test(checkoutId) ||
        typeof trackingCode !== 'string' || !/^[a-f0-9]{64}$/.test(trackingCode)) {
      return response.status(400).json({ message: 'Invalid checkout session. Please try again.' })
    }
    const address = addressFrom(input)
    if (!address || !Array.isArray(lines) || !lines.length || lines.length > 50 ||
        typeof expectedTotal !== 'number' || !Number.isFinite(expectedTotal) ||
        !Number.isInteger(depositPercent) || depositPercent < minimumDepositPercent || depositPercent > 100) {
      return response.status(400).json({ message: 'Enter a valid Indian delivery address and bag items.' })
    }
    try {
      let order: OrderDocument | null = await orders.findOne({ _id: checkoutId })
      if (order) {
        if (order.tokenHash !== hash(trackingCode)) return response.status(409).json({ message: 'Invalid checkout session.' })
        if (order.internalState === 'ready') return response.json({ kind: 'complete', order: receipt(order) } satisfies CheckoutResult)
        if (!order.payment || order.internalState === 'expired' || order.internalState === 'payment_review') {
          return response.status(409).json({ message: 'This checkout has expired or needs support. Start a new checkout only after checking your payment.' })
        }
        if (order.internalState === 'awaiting_payment' && order.payment.gatewayOrderId) {
          const payments = await gateway.paymentsForOrder(order.payment.gatewayOrderId)
          const captured = payments.find((payment) => payment.status === 'captured')
          if (captured) {
            const finished = await confirmCaptured(captured)
            if (finished?.internalState === 'ready') return response.json({ kind: 'complete', order: receipt(finished) } satisfies CheckoutResult)
          }
          if (payments.some((payment) => payment.status === 'authorized' || payment.status === 'captured')) {
            return response.status(409).json({ message: 'Your payment is being confirmed. Retry shortly without paying again.' })
          }
          return response.json(session(order))
        }
      } else {
        const byId = new Map((await getProducts()).map((product) => [product.id, product]))
        const items: OrderItem[] = []
        const seen = new Set<string>()
        for (const line of lines as Array<Record<string, unknown>>) {
          if (!line || typeof line.productId !== 'string' || typeof line.variantId !== 'string' ||
              !Number.isInteger(line.quantity) || Number(line.quantity) < 1 || Number(line.quantity) > 99) {
            return response.status(400).json({ message: 'The bag contains an invalid item.' })
          }
          const product = byId.get(line.productId)
          const variant = product?.variants.find((item) => item.id === line.variantId)
          const key = inventoryId(line.productId, line.variantId)
          if (!product || !variant?.available || seen.has(key)) {
            return response.status(409).json({ message: 'An item is unavailable or duplicated. Review your bag.' })
          }
          seen.add(key)
          items.push({ productId: product.id, variantId: variant.id, title: product.title,
            size: variant.size, colour: variant.color || product.color || '', quantity: Number(line.quantity),
            price: variant.price, image: variant.image || product.images?.[0] })
        }
        const subtotal = money(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
        if (money(subtotal + shipping) !== money(expectedTotal)) {
          return response.status(409).json({ message: 'Prices have changed. Refresh checkout to review the new total.' })
        }
        const split = splitPayment(money(subtotal + shipping), depositPercent)
        order = { _id: checkoutId, number: number(), tokenHash: hash(trackingCode), internalState: 'processing',
          status: 'pending', createdAt: new Date().toISOString(), address, items, subtotal, shipping,
          total: money(subtotal + shipping), payment: { percent: depositPercent,
            depositPaise: Math.round(split.paidOnline * 100), codPaise: Math.round(split.codDue * 100) } }
        await orders.insertOne(order)
      }

      const hold = 'holds.' + checkoutId
      const products = new Map((await getProducts()).map((product) => [product.id, product]))
      for (const item of order.items) {
        const id = inventoryId(item.productId, item.variantId)
        const variant = products.get(item.productId)?.variants.find((entry) => entry.id === item.variantId)
        if (!variant) {
          await release(order)
          await orders.deleteOne({ _id: checkoutId, internalState: 'processing' })
          return response.status(409).json({ message: 'An item is no longer available. Review your bag.' })
        }
        try {
          await inventory.updateOne({ _id: id }, { $setOnInsert: { productId: item.productId, remaining: variant.stock ?? 99 } }, { upsert: true })
        } catch (error) { if ((error as { code?: number }).code !== 11000) throw error }
        const reserved = await inventory.updateOne({ _id: id, remaining: { $gte: item.quantity }, [hold]: { $exists: false } },
          { $inc: { remaining: -item.quantity }, $set: { [hold]: item.quantity } })
        if (!reserved.modifiedCount) {
          const existing = await inventory.findOne({ _id: id })
          if (existing?.holds?.[checkoutId] === item.quantity) continue
          await release(order)
          await orders.deleteOne({ _id: checkoutId, internalState: 'processing' })
          return response.status(409).json({ message: item.title + ' no longer has enough stock. Review your bag.' })
        }
      }
      // A short lease prevents concurrent retries from creating multiple provider orders.
      const lease = await orders.updateOne({ _id: checkoutId, internalState: 'processing',
        $or: [{ setupLeaseUntil: { $exists: false } }, { setupLeaseUntil: { $lt: new Date() } }] },
      { $set: { setupLeaseUntil: new Date(Date.now() + 45_000) } })
      if (!lease.modifiedCount) return response.status(409).json({ message: 'Payment setup is in progress. Retry shortly.' })
      try {
        const payment = order.payment!
        const existing = await gateway.findOrder(order.number)
        const providerOrder = existing ?? await gateway.createOrder(order.number, payment.depositPaise)
        if (providerOrder.amount !== payment.depositPaise || providerOrder.currency !== 'INR' || providerOrder.receipt !== order.number) {
          throw new Error('Provider order mismatch')
        }
        const result = await orders.updateOne({ _id: checkoutId, internalState: 'processing' }, {
          $set: { internalState: 'awaiting_payment', 'payment.gatewayOrderId': providerOrder.id },
          $unset: { setupLeaseUntil: '' },
        })
        if (!result.matchedCount) return response.status(409).json({ message: 'Checkout is no longer available.' })
        order.payment = { ...payment, gatewayOrderId: providerOrder.id }
        order.internalState = 'awaiting_payment'
        return response.status(201).json(session(order))
      } finally {
        await orders.updateOne({ _id: checkoutId, internalState: 'processing' }, { $unset: { setupLeaseUntil: '' } })
      }
    } catch (error) {
      // A retry with the same private checkout session resumes any existing reservations.
      if ((error as { code?: number }).code === 11000) {
        return response.status(409).json({ message: 'This checkout is being processed. Retry shortly.' })
      }
      return response.status(503).json({ message: 'The order could not be completed. Retry this checkout to check its status.' })
    }
  })

  router.post('/orders/track', async (request, response) => {
    if (throttle(request)) return response.status(429).json({ message: 'Please wait a minute before trying again.' })
    if (!orders) return response.status(503).json({ message: 'Order tracking is temporarily unavailable.' })
    const { number, trackingCode } = request.body ?? {}
    if (typeof number !== 'string' || !/^SL-[A-F0-9]{16}$/.test(number) ||
        typeof trackingCode !== 'string' || !/^[a-f0-9]{64}$/.test(trackingCode)) {
      return response.status(404).json({ message: 'Order number or tracking code not recognised.' })
    }
    try {
      const order = await orders.findOne({ number, tokenHash: hash(trackingCode), internalState: 'ready' })
      return order ? response.json(receipt(order)) : response.status(404).json({ message: 'Order number or tracking code not recognised.' })
    } catch { return response.status(503).json({ message: 'Order tracking is temporarily unavailable.' }) }
  })

  router.get('/admin/payment-issues', requireStaff, async (_request, response) => {
    if (!orders) return response.status(503).json({ message: 'Orders are unavailable.' })
    try {
      const rows = await orders.find({ internalState: 'payment_review' }).limit(1000).toArray()
      return response.json(rows.map((order) => ({ number: order.number, amount: (order.payment?.depositPaise ?? 0) / 100 })))
    } catch { return response.status(503).json({ message: 'Payment issues are unavailable.' }) }
  })

  router.post('/admin/payment-issues/:number/refund', requireStaff, async (request, response) => {
    if (!orders || !inventory || !gateway.available) return response.status(503).json({ message: 'Refunds are unavailable.' })
    try {
      const order = await orders.findOne({ number: request.params.number, internalState: 'payment_review' })
      if (!order?.payment?.paymentId) return response.status(404).json({ message: 'Payment review not found.' })
      const refund = await gateway.refund(order.payment.paymentId, order.payment.depositPaise, order.number)
      await release(order)
      await orders.updateOne({ _id: order._id, internalState: 'payment_review' }, { $set: {
        internalState: 'ready', status: 'cancelled', 'payment.refundId': refund.id, 'payment.refundStatus': refund.status,
      } })
      return response.json({ ok: true })
    } catch { return response.status(503).json({ message: 'Refund could not be confirmed. Retry with the same order.' }) }
  })

  router.get('/admin/orders', requireStaff, async (_request, response) => {
    if (!orders) return response.status(503).json({ message: 'Orders are unavailable.' })
    try {
      const rows = await orders.find({ internalState: 'ready' }).sort({ createdAt: -1 }).limit(200).toArray()
      return response.json(rows.map(staffView))
    } catch { return response.status(503).json({ message: 'Orders are unavailable.' }) }
  })

  router.patch('/admin/orders/:number', requireStaff, async (request, response) => {
    if (!orders || !inventory) return response.status(503).json({ message: 'Orders are unavailable.' })
    const status = request.body?.status as OrderStatus
    if (!Object.hasOwn(transitions, status)) return response.status(400).json({ message: 'Invalid status.' })
    try {
      const order = await orders.findOne({ number: request.params.number, internalState: 'ready' })
      if (!order) return response.status(404).json({ message: 'Order not found.' })
      if (!transitions[order.status].includes(status)) return response.status(409).json({ message: 'That status change is unavailable.' })
      if (status === 'cancelled') {
        const claim = await orders.updateOne({ _id: order._id, status: order.status }, { $set: { cancellationPending: true } })
        if (!claim.matchedCount) return response.status(409).json({ message: 'Order changed. Refresh and try again.' })
        if (order.payment?.paymentId && !order.payment.refundId) {
          if (!gateway.available) return response.status(503).json({ message: 'Refund gateway is unavailable. Retry cancellation after configuring it.' })
          const refund = await gateway.refund(order.payment.paymentId, order.payment.depositPaise, order.number)
          await orders.updateOne({ _id: order._id }, { $set: { 'payment.refundId': refund.id, 'payment.refundStatus': refund.status } })
          order.payment.refundId = refund.id
          order.payment.refundStatus = refund.status
        }
        await release(order)
        await orders.updateOne({ _id: order._id, cancellationPending: true }, { $set: { status }, $unset: { cancellationPending: '' } })
      } else {
        const result = await orders.updateOne({ _id: order._id, status: order.status, cancellationPending: { $ne: true } }, { $set: { status } })
        if (!result.modifiedCount) return response.status(409).json({ message: 'Order changed. Refresh and try again.' })
        if (status === 'shipped') {
          for (const item of order.items) await inventory.updateOne({ _id: inventoryId(item.productId, item.variantId) }, { $unset: { ['holds.' + order._id]: '' } })
        }
      }
      return response.json(staffView({ ...order, status }))
    } catch { return response.status(503).json({ message: 'Could not update the order. Refresh before retrying.' }) }
  })
  return { router, webhook, reconcile, inventory, inventoryId }
}
