import assert from 'node:assert/strict'
import { createHmac, randomBytes } from 'node:crypto'
import { test } from 'node:test'
import express from 'express'
import { MongoClient } from 'mongodb'
import { createOrderRouter } from '../server/orders'
import { syncImportedInventory, type Inventory } from '../server/inventory'
import { verifyHmac, type GatewayOrder, type GatewayPayment, type PaymentGateway } from '../server/razorpay'
import type { Product } from '../src/data/catalog'
import { splitPayment } from '../src/data/orders'

const sign = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest('hex')

test('minimum deposits round up to paise and preserve the total', () => {
  assert.deepEqual(splitPayment(100.01, 10), { depositPercent: 10, paidOnline: 10.01, codDue: 90 })
  assert.deepEqual(splitPayment(1000, 25), { depositPercent: 25, paidOnline: 250, codDue: 750 })
  assert.deepEqual(splitPayment(1000, 100), { depositPercent: 100, paidOnline: 1000, codDue: 0 })
})

test('checkout verifies captures, prevents duplicate orders, refunds and handles late payments', async () => {
  // The database name is unique and only this test database is dropped.
  const dbName = 'sleepino_payment_test_' + randomBytes(12).toString('hex')
  const client = new MongoClient(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { serverSelectionTimeoutMS: 3000 })
  await client.connect()
  const db = client.db(dbName)
  const providerOrders = new Map<string, GatewayOrder>()
  const payments = new Map<string, GatewayPayment>()
  const refunds = new Map<string, { id: string; status: string; amount: number }>()
  const gateway: PaymentGateway = {
    available: true, keyId: 'test_key',
    verifyCheckout: (order, payment, signature) => verifyHmac('test-secret', order + '|' + payment, signature),
    verifyWebhook: (body, signature) => verifyHmac('test-webhook', body, signature),
    async createOrder(receipt, amount) {
      const order = { id: 'order_' + (providerOrders.size + 1), receipt, amount, currency: 'INR' }
      providerOrders.set(receipt, order)
      return order
    },
    async findOrder(receipt) { return providerOrders.get(receipt) },
    async payment(id) { const payment = payments.get(id); if (!payment) throw new Error('Missing payment'); return payment },
    async paymentsForOrder(id) { return [...payments.values()].filter((payment) => payment.order_id === id) },
    async refund(id, amount, receipt) {
      if (!refunds.has(receipt)) refunds.set(receipt, { id: 'rfnd_' + id, status: 'processed', amount })
      return refunds.get(receipt)!
    },
  }
  const product: Product = {
    id: 'p1', title: 'Cotton sheet', category: 'sheets', collections: [], price: 100.01, compareAt: 100.01,
    color: 'White', material: 'Cotton', url: '', available: true,
    variants: [{ id: 'v1', size: 'Queen', price: 100.01, compareAt: 100.01, available: true, stock: 5, url: '' }],
  }
  const routes = createOrderRouter(db, async () => [product], (_req, _res, next) => next(), gateway)
  const app = express()
  app.post('/webhook', express.raw({ type: 'application/json' }), routes.webhook)
  app.use(express.json())
  app.use(routes.router)
  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port
  async function post(path: string, body: unknown, method = 'POST') {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: response.status, body: await response.json() as Record<string, any> }
  }
  const makeSession = () => ({
    checkoutId: randomBytes(16).toString('hex'), trackingCode: randomBytes(32).toString('hex'),
    address: { name: 'Test Customer', phone: '9876543210', email: '', address: '1 Test Road', city: 'Pune', state: 'Maharashtra', postcode: '411001' },
    items: [{ productId: 'p1', variantId: 'v1', quantity: 1 }], expectedTotal: 100.01, depositPercent: 10,
  })
  async function webhook(payload: unknown, valid = true) {
    const body = JSON.stringify(payload)
    return fetch(base + '/webhook', { method: 'POST', headers: {
      'Content-Type': 'application/json', 'X-Razorpay-Signature': valid ? sign('test-webhook', body) : 'bad',
    }, body })
  }
  try {
    const session = makeSession()
    assert.equal((await post('/orders', { ...session, depositPercent: 9 })).status, 400)
    assert.equal((await post('/orders', { ...session, expectedTotal: 1 })).status, 409)
    const setup = await post('/orders', session)
    assert.equal(setup.status, 201)
    assert.equal(setup.body.amount, 1001)
    assert.equal(setup.body.breakdown.codDue, 90)
    const inventory = db.collection<Inventory>('inventory')
    await syncImportedInventory(db, [{ ...product, variants: [{ ...product.variants[0], stock: 0 }] }])
    assert.equal((await inventory.findOne({}))?.remaining, -1)
    await syncImportedInventory(db, [product])
    assert.equal((await inventory.findOne({}))?.remaining, 4)
    const orderId = setup.body.gatewayOrderId as string
    const payment: GatewayPayment = { id: 'pay_1', order_id: orderId, amount: 1001, currency: 'INR', status: 'authorized' }
    payments.set(payment.id, payment)
    const verification = { ...session, gatewayOrderId: orderId, paymentId: payment.id, signature: sign('test-secret', orderId + '|' + payment.id) }
    assert.equal((await post('/orders/payment/verify', { ...verification, signature: '0'.repeat(64) })).status, 400)
    assert.equal((await post('/orders/payment/verify', verification)).status, 409)
    payment.status = 'captured'
    const completed = await post('/orders/payment/verify', verification)
    assert.equal(completed.status, 200)
    assert.equal(completed.body.paidOnline, 10.01)
    assert.equal(completed.body.codDue, 90)
    assert.equal((await post('/orders', session)).body.kind, 'complete')
    assert.equal(providerOrders.size, 1)
    assert.equal((await webhook({ event: 'payment.captured', payload: { payment: { entity: payment } } }, false)).status, 400)
    assert.equal((await webhook({ event: 'payment.captured', payload: { payment: { entity: payment } } })).status, 200)
    const cancelled = await post('/admin/orders/' + completed.body.number, { status: 'cancelled' }, 'PATCH')
    assert.equal(cancelled.status, 200)
    assert.equal(cancelled.body.refundStatus, 'processed')
    assert.equal(cancelled.body.codDue, 0)
    assert.equal(refunds.size, 1)
    assert.equal((await db.collection<{ remaining: number }>('inventory').findOne({}))?.remaining, 5)

    const late = makeSession()
    const pending = await post('/orders', late)
    assert.equal(pending.status, 201)
    await db.collection('orders').updateOne({ _id: late.checkoutId } as never, { $set: { createdAt: '2000-01-01T00:00:00.000Z' } })
    await routes.reconcile()
    assert.equal((await db.collection<{ remaining: number }>('inventory').findOne({}))?.remaining, 5)
    const latePayment: GatewayPayment = { id: 'pay_2', order_id: pending.body.gatewayOrderId as string, amount: 1001, currency: 'INR', status: 'captured' }
    payments.set(latePayment.id, latePayment)
    assert.equal((await webhook({ event: 'payment.captured', payload: { payment: { entity: latePayment } } })).status, 200)
    const issues = await fetch(base + '/admin/payment-issues').then((r) => r.json()) as Array<{ number: string }>
    assert.equal(issues.length, 1)
    assert.equal((await post('/admin/payment-issues/' + issues[0].number + '/refund', {})).status, 200)
    assert.equal(refunds.size, 2)
    assert.equal((await db.collection<{ remaining: number }>('inventory').findOne({}))?.remaining, 5)
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await db.dropDatabase()
    await client.close()
  }
})
