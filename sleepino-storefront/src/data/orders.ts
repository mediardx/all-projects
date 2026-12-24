export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'

export interface ShippingAddress {
  name: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  postcode: string
}

export interface OrderItem {
  productId: string
  variantId: string
  title: string
  size: string
  colour: string
  quantity: number
  price: number
  image?: string
}

export interface PaymentBreakdown {
  depositPercent: number
  paidOnline: number
  codDue: number
}

export interface OrderReceipt extends PaymentBreakdown {
  number: string
  status: OrderStatus
  createdAt: string
  items: OrderItem[]
  subtotal: number
  shipping: number
  total: number
  refundStatus?: string
}

export interface StaffOrder extends OrderReceipt {
  address: ShippingAddress
}

export interface PaymentSession {
  kind: 'payment'
  keyId: string
  gatewayOrderId: string
  amount: number
  currency: 'INR'
  number: string
  breakdown: PaymentBreakdown
}

export type CheckoutResult = PaymentSession | { kind: 'complete'; order: OrderReceipt }

export interface CheckoutConfig {
  shipping: number
  minimumDepositPercent: 10
  paymentAvailable: boolean
}

export const minimumDepositPercent = 10 as const

// All payment arithmetic uses paise. Round up to keep the minimum at or above 10%.
export function splitPayment(totalRupees: number, percent: number): PaymentBreakdown {
  const totalPaise = Math.round(totalRupees * 100)
  const depositPaise = Math.ceil(totalPaise * percent / 100)
  return { depositPercent: percent, paidOnline: depositPaise / 100, codDue: (totalPaise - depositPaise) / 100 }
}
