interface CheckoutResponse {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

interface RazorpayOptions {
  key: string
  order_id: string
  amount: number
  currency: 'INR'
  name: string
  description: string
  prefill: { name: string; contact: string; email: string }
  theme: { color: string }
  handler: (response: CheckoutResponse) => void
  modal: { ondismiss: () => void }
}

interface RazorpayInstance { open: () => void }
type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance
declare global { interface Window { Razorpay?: RazorpayConstructor } }

let loading: Promise<RazorpayConstructor> | undefined
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (!loading) {
    loading = new Promise<RazorpayConstructor>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      const timer = window.setTimeout(() => fail(), 20_000)
      function fail() {
        window.clearTimeout(timer); script.remove(); loading = undefined
        reject(new Error('The payment window could not load. Please try again.'))
      }
      script.onerror = fail
      script.onload = () => {
        window.clearTimeout(timer)
        if (window.Razorpay) resolve(window.Razorpay)
        else fail()
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

export async function openPayment(options: Omit<RazorpayOptions, 'handler' | 'modal'>) {
  const Checkout = await loadCheckout()
  return new Promise<CheckoutResponse>((resolve, reject) => {
    const checkout = new Checkout({ ...options, handler: resolve,
      modal: { ondismiss: () => reject(new Error('Payment window closed. You can retry this checkout.')) },
    })
    checkout.open()
  })
}

export type { CheckoutResponse }
