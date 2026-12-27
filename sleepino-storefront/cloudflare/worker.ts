import { DurableObject } from 'cloudflare:workers'
import { handleAsNodeRequest } from 'cloudflare:node'
import { createServer } from 'node:http'
import { MongoClient } from 'mongodb'
import { createStorefrontApp } from '../server/app'
import metadata from '../server/catalog-meta.json'
import type { Catalog } from '../src/data/catalog'
import type { PageMeta } from '../src/data/pageMeta'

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

const internal = (env: Env, path: string) => storefront(env).fetch(new Request('https://internal/api/internal/' + path))

// Adds each URL's title, description, schema and readable content to the app shell before it is sent.
async function page(request: Request, env: Env, url: URL): Promise<Response> {
  const shell = () => env.ASSETS.fetch(new Request(new URL('/', url), { headers: { accept: 'text/html' } }))
  let meta: PageMeta
  try {
    // A slow database must not hold the page back: serve the plain shell instead.
    const result = await Promise.race([internal(env, 'page-meta?path=' + encodeURIComponent(url.pathname)),
      scheduler.wait(4000).then(() => Response.error())])
    if (!result.ok) return shell()
    meta = await result.json()
  } catch {
    return shell()
  }
  if (meta.status === 301) return Response.redirect(new URL(meta.location! + (meta.location!.includes('?') ? '' : url.search), url).href, 301)

  const attribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const tags = [
    '<link rel="canonical" data-ssr href="' + attribute(meta.canonical) + '">',
    ...(meta.noindex ? ['<meta name="robots" data-ssr content="noindex,follow">'] : ['<meta name="robots" data-ssr content="index,follow,max-image-preview:large,max-snippet:-1">']),
    '<meta property="og:url" content="' + attribute(meta.canonical) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...meta.jsonLd.map((schema) => '<script type="application/ld+json" data-ssr>' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>'),
  ].join('')
  const content = (value: string) => ({ element(element: Element) { element.setAttribute('content', value) } })
  const rewritten = new HTMLRewriter()
    .on('title', { element(element) { element.setInnerContent(meta.title) } })
    .on('meta[name="description"]', content(meta.description))
    .on('meta[property="og:title"]', content(meta.title))
    .on('meta[property="og:description"]', content(meta.description))
    .on('meta[property="og:image"]', content(meta.image))
    .on('head', { element(element) { element.append(tags, { html: true }) } })
    .on('#root', { element(element) { if (meta.html) element.setInnerContent('<main class="shell">' + meta.html + '</main>', { html: true }) } })
    .transform(await shell())
  const headers = new Headers(rewritten.headers)
  headers.delete('etag')
  headers.set('cache-control', 'public, max-age=0, must-revalidate')
  return new Response(rewritten.body, { status: meta.status, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4)
      return Response.redirect(url.href, 301)
    }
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
    if (url.pathname === '/sitemap.xml') return internal(env, 'sitemap')
    const isPage = (request.method === 'GET' || request.method === 'HEAD') && !/\.[a-z0-9]{2,11}$/i.test(url.pathname)
    return isPage ? page(request, env, url) : env.ASSETS.fetch(request)
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET) {
      await storefront(env).reconcile()
    }
  },
} satisfies ExportedHandler<Env>
