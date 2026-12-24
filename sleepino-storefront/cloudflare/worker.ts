import { DurableObject } from 'cloudflare:workers'
import { handleAsNodeRequest } from 'cloudflare:node'
import { createServer } from 'node:http'
import { MongoClient } from 'mongodb'
import { createStorefrontApp } from '../server/app'
import metadata from '../server/catalog-meta.json'
import type { Catalog } from '../src/data/catalog'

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

// Keep the deployed class name so existing Worker versions can be upgraded safely.
export class StorefrontContainer extends DurableObject<Env> {
  private readonly reconcileOrders: () => Promise<void>

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const client = new MongoClient(env.MONGODB_URI, {
      maxPoolSize: 1, minPoolSize: 0, maxIdleTimeMS: 20_000, serverSelectionTimeoutMS: 10_000,
    })
    const { app, reconcile } = createStorefrontApp({
      db: client.db(env.MONGODB_DB || 'sleepino'),
      snapshot: metadata as Catalog,
      uploadSecret: env.SLEEPINO_UPLOAD_KEY,
      shippingFee: env.SLEEPINO_SHIPPING_FEE_INR,
      paymentEnv: {
        RAZORPAY_KEY_ID: env.RAZORPAY_KEY_ID,
        RAZORPAY_KEY_SECRET: env.RAZORPAY_KEY_SECRET,
        RAZORPAY_WEBHOOK_SECRET: env.RAZORPAY_WEBHOOK_SECRET,
      },
      trustEdge: true,
    })
    createServer(app).listen(port)
    this.reconcileOrders = reconcile
  }

  fetch(request: Request): Promise<Response> {
    return handleAsNodeRequest(port, request)
  }

  async reconcile(): Promise<void> {
    await this.reconcileOrders()
  }
}

function storefront(env: Env) {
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
      try {
        return await storefront(env).fetch(new Request(request, { headers }))
      } catch {
        return Response.json({ message: 'The store service is temporarily unavailable.' }, { status: 503 })
      }
    }
    return env.ASSETS.fetch(request)
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET) {
      await storefront(env).reconcile()
    }
  },
} satisfies ExportedHandler<Env>
