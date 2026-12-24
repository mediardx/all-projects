import { DurableObject } from 'cloudflare:workers'

interface Env {
  ASSETS: Fetcher
  STOREFRONT: DurableObjectNamespace<StorefrontContainer>
  MONGODB_URI: string
  MONGODB_DB: string
  SLEEPINO_UPLOAD_KEY: string
  SLEEPINO_SHIPPING_FEE_INR?: string
  RAZORPAY_KEY_ID?: string
  RAZORPAY_KEY_SECRET?: string
  RAZORPAY_WEBHOOK_SECRET?: string
}

const port = 8787
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export class StorefrontContainer extends DurableObject<Env> {
  private starting?: Promise<void>
  private ready = false

  private async ensureRunning() {
    if (this.ready && this.ctx.container?.running) return
    if (this.starting) return this.starting
    this.starting = this.startContainer().finally(() => { this.starting = undefined })
    return this.starting
  }

  private async startContainer() {
    const container = this.ctx.container
    if (!container) throw new Error('Container binding unavailable')
    if (!this.env.MONGODB_URI || !this.env.SLEEPINO_UPLOAD_KEY) throw new Error('Storefront secrets missing')
    const image = container.images.base
    const configHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([
      this.env.MONGODB_URI, this.env.MONGODB_DB, this.env.SLEEPINO_UPLOAD_KEY, this.env.SLEEPINO_SHIPPING_FEE_INR,
      this.env.RAZORPAY_KEY_ID, this.env.RAZORPAY_KEY_SECRET, this.env.RAZORPAY_WEBHOOK_SECRET,
    ])))), (byte) => byte.toString(16).padStart(2, '0')).join('')
    const previousHash = await this.ctx.storage.get<string>('configHash')
    const info = await container.inspect()
    if ((info?.image && info.image !== image) || (container.running && previousHash !== configHash)) {
      container.signal(15)
      for (let i = 0; i < 20 && container.running; i++) await wait(500)
      if (container.running) throw new Error('Previous container is still stopping')
    }
    if (!container.running) {
      const env: Record<string, string> = {
        MONGODB_URI: this.env.MONGODB_URI,
        MONGODB_DB: this.env.MONGODB_DB || 'sleepino',
        SLEEPINO_UPLOAD_KEY: this.env.SLEEPINO_UPLOAD_KEY,
        SLEEPINO_HOST: '0.0.0.0', SLEEPINO_PORT: String(port),
        SLEEPINO_CONTAINER_MODE: '1', SLEEPINO_TRUST_EDGE: '1',
        SLEEPINO_SHIPPING_FEE_INR: this.env.SLEEPINO_SHIPPING_FEE_INR || '0',
      }
      for (const key of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'] as const) {
        if (this.env[key]) env[key] = this.env[key]!
      }
      container.start({ image, instance: 'basic', enableInternet: true, env })
      await this.ctx.storage.put('configHash', configHash)
      void container.monitor().catch(() => {})
    }
    await container.setInactivityTimeout(10 * 60 * 1000)
    // Readiness requests are safe to retry. Customer requests are forwarded once.
    for (let i = 0; i < 60; i++) {
      try {
        const response = await container.getTcpPort(port).fetch('http://container/api/health')
        if (response.ok) { this.ready = true; return }
      } catch { /* the process may still be starting */ }
      if (!container.running) throw new Error('Container stopped during startup')
      await wait(1000)
    }
    throw new Error('Container or database did not become ready')
  }

  async fetch(request: Request): Promise<Response> {
    try {
      await this.ensureRunning()
      return await this.ctx.container!.getTcpPort(port).fetch(request)
    } catch {
      return Response.json({ message: 'The store service is temporarily unavailable.' }, { status: 503 })
    }
  }
}

function storefront(env: Env) {
  // One named instance keeps order processing and local rate limits consistent.
  return env.STOREFRONT.getByName('storefront')
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/api/internal' || url.pathname.startsWith('/api/internal/')) {
      return new Response('Not found', { status: 404 })
    }
    if (url.pathname.startsWith('/api/')) {
      const headers = new Headers(request.headers)
      headers.delete('x-sleepino-client-ip')
      const ip = request.headers.get('CF-Connecting-IP')
      if (ip) headers.set('x-sleepino-client-ip', ip)
      return storefront(env).fetch(new Request(request, { headers }))
    }
    return env.ASSETS.fetch(request)
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) return
    const response = await storefront(env).fetch('http://container/api/internal/reconcile', { method: 'POST' })
    if (!response.ok) throw new Error('Payment reconciliation failed')
  },
} satisfies ExportedHandler<Env>
