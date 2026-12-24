import { createHmac, timingSafeEqual } from 'node:crypto'

export interface GatewayOrder {
  id: string
  amount: number
  currency: string
  receipt: string
}
export interface GatewayPayment {
  id: string
  order_id: string
  amount: number
  currency: string
  status: string
  amount_refunded?: number
}
export interface GatewayRefund { id: string; status: string; amount: number }
export interface PaymentGateway {
  available: boolean
  keyId: string
  verifyCheckout(orderId: string, paymentId: string, signature: string): boolean
  verifyWebhook(body: Buffer, signature: string): boolean
  createOrder(receipt: string, amount: number): Promise<GatewayOrder>
  findOrder(receipt: string): Promise<GatewayOrder | undefined>
  payment(id: string): Promise<GatewayPayment>
  paymentsForOrder(id: string): Promise<GatewayPayment[]>
  refund(paymentId: string, amount: number, receipt: string): Promise<GatewayRefund>
}

export function verifyHmac(secret: string, data: string | Buffer, signature: string) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false
  const expected = createHmac('sha256', secret).update(data).digest()
  const actual = Buffer.from(signature, 'hex')
  return actual.length === expected.length && timingSafeEqual(expected, actual)
}

export type PaymentEnvironment = Record<string, string | undefined>

export function createRazorpayGateway(env: PaymentEnvironment = process.env): PaymentGateway {
  const keyId = env.RAZORPAY_KEY_ID?.trim() ?? ''
  const secret = env.RAZORPAY_KEY_SECRET?.trim() ?? ''
  const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? ''
  const available = Boolean(keyId && secret && webhookSecret)

  async function call<T>(path: string, body?: unknown, extra?: Record<string, string>): Promise<T> {
    if (!available) throw new Error('Payment gateway is not configured.')
    const response = await fetch('https://api.razorpay.com/v1/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(keyId + ':' + secret).toString('base64'),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(12_000),
    })
    if (!response.ok) throw new Error('Payment provider request failed.')
    return await response.json() as T
  }

  return {
    available, keyId,
    verifyCheckout: (orderId, paymentId, signature) => verifyHmac(secret, orderId + '|' + paymentId, signature),
    verifyWebhook: (body, signature) => verifyHmac(webhookSecret, body, signature),
    async createOrder(receipt, amount) {
      return call<GatewayOrder>('orders', { receipt, amount, currency: 'INR', partial_payment: false })
    },
    async findOrder(receipt) {
      const result = await call<{ items: GatewayOrder[] }>('orders?receipt=' + encodeURIComponent(receipt) + '&count=10')
      return result.items.find((order) => order.receipt === receipt)
    },
    payment: (id) => call<GatewayPayment>('payments/' + encodeURIComponent(id)),
    async paymentsForOrder(id) {
      const result = await call<{ items: GatewayPayment[] }>('orders/' + encodeURIComponent(id) + '/payments')
      return result.items
    },
    refund: (paymentId, amount, receipt) => call<GatewayRefund>('payments/' + encodeURIComponent(paymentId) + '/refund', {
      amount, receipt,
    }, { 'X-Refund-Idempotency': 'refund-' + receipt }),
  }
}
