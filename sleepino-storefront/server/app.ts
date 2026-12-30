import { createHash, timingSafeEqual } from 'node:crypto'
import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import type { Db } from 'mongodb'
import type { Catalog } from '../src/data/catalog'
import { pageMeta, sitemapXml, type Rating } from '../src/data/pageMeta'
import { homeCatalog } from '../src/data/homeCatalog'
import { relatedProducts } from '../src/data/relatedProducts'
import { browseCatalog } from '../src/data/browse'
import { workbookMaxBytes, workbookType, type WorkbookResult } from '../src/data/importContract'
import { createOrderRouter } from './orders'
import { createRazorpayGateway, type PaymentEnvironment } from './razorpay'
import { syncImportedInventory } from './inventory'
import { createReviewRouter } from './reviews'
import { parseCatalogWorkbook, previewWorkbook, type ImportedProduct } from './parseWorkbook'

export interface AppOptions {
  db?: Db
  snapshot: Catalog
  uploadSecret?: string
  shippingFee?: string
  paymentEnv: PaymentEnvironment
  trustEdge?: boolean
  backgroundTasks?: boolean
}

type ProductDocument = { _id: string; updatedAt: Date; product: ImportedProduct }
const digest = (value: string) => createHash('sha256').update(value).digest()

export function createStorefrontApp(options: AppOptions) {
  const { db, snapshot } = options
  const secret = options.uploadSecret?.trim()
  const uploadKey = secret && secret.length >= 24 ? digest(secret) : undefined
  const collection = db?.collection<ProductDocument>('products')
  const app = express()
  app.set('sleepino trust edge', Boolean(options.trustEdge))
  app.disable('x-powered-by')

  app.use('/api', (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    next()
  })


  app.get('/api/health', async (_request, response) => {
    if (!db) return response.status(503).json({ status: 'unavailable' })
    try {
      await db.command({ ping: 1 })
      return response.json({ status: 'ok' })
    } catch { return response.status(503).json({ status: 'unavailable' }) }
  })

  let referenceCache: Promise<Catalog['products']> | undefined
  async function referenceProducts() {
    if (!db) return snapshot.products
    if (!referenceCache) {
      referenceCache = db.collection<{ _id: string; product: Catalog['products'][number] }>('reference_products')
        .find().batchSize(1000).toArray().then((rows) => rows.length ? rows.map((row) => row.product) : snapshot.products)
        .catch((error: unknown) => { referenceCache = undefined; throw error })
    }
    return referenceCache
  }

  async function getProducts() {
    if (!collection || !db) return snapshot.products
    const [documents, references, stock] = await Promise.all([
      collection.find().sort({ updatedAt: -1, _id: 1 }).batchSize(1000).toArray(),
      referenceProducts(),
      db.collection<{ _id: string; productId: string; remaining: number }>('inventory').find().batchSize(1000).toArray(),
    ])
    const byId = new Map<string, { product: Catalog['products'][number]; published: boolean }>()
    for (const document of documents) {
      if (!byId.has(document.product.id)) byId.set(document.product.id, { product: document.product, published: document.product.published })
    }
    for (const product of references) {
      if (!byId.has(product.id)) byId.set(product.id, { product, published: true })
    }
    const unique = [...byId.values()].filter((entry) => entry.published).map((entry) => entry.product)
    const byVariant = new Map(stock.map((entry) => [entry._id, entry.remaining]))
    return unique.map((product) => {
      const variants = product.variants.map((variant) => {
        const remaining = byVariant.get(JSON.stringify([product.id, variant.id]))
        return remaining === undefined ? variant : { ...variant, stock: Math.max(0, remaining), available: remaining > 0 && variant.available }
      })
      return { ...product, variants, available: variants.some((variant) => variant.available) }
    })
  }

  // Public reads share one in-flight query. Checkout always calls getProducts directly.
  let publicCache: { until: number; request: Promise<Catalog['products']> } | undefined
  let homeCache: { until: number; request: Promise<string> } | undefined
  function publicProducts() {
    if (publicCache && publicCache.until > Date.now()) return publicCache.request
    const request = getProducts().catch((error: unknown) => {
      if (publicCache?.request === request) publicCache = undefined
      throw error
    })
    publicCache = { until: Date.now() + 15_000, request }
    return request
  }
  function invalidatePublicCatalog() { publicCache = undefined; homeCache = undefined }
  function homeJson() {
    if (homeCache && homeCache.until > Date.now()) return homeCache.request
    const request = publicProducts().then((products) => JSON.stringify(homeCatalog({ ...snapshot, products })))
      .catch((error: unknown) => { if (homeCache?.request === request) homeCache = undefined; throw error })
    homeCache = { until: Date.now() + 15_000, request }
    return request
  }
  async function seoProducts() {
    try { return { products: await publicProducts(), complete: true } }
    catch { return { products: snapshot.products, complete: false } }
  }

  app.get('/api/internal/page-meta', async (request, response) => {
    const path = typeof request.query.path === 'string' ? request.query.path.slice(0, 300) : '/'
    const { products, complete } = await seoProducts()
    const id = path.match(/^\/product\/([^/]+)/)?.[1]
    const reviews = id && db && complete
      ? await db.collection<Rating & { productId: string; approved: boolean }>('reviews')
        .find({ productId: id, approved: true }).sort({ createdAt: -1 }).limit(100).toArray().catch(() => [])
      : []
    response.json(pageMeta(path, products, reviews, complete))
  })

  app.get('/api/internal/sitemap', async (_request, response) => {
    const { products } = await seoProducts()
    response.type('application/xml').send(sitemapXml(products))
  })

  app.get('/api/catalog/home', async (_request, response) => {
    try {
      const body = await homeJson()
      response.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30')
      return response.type('application/json').send(body)
    } catch {
      return response.status(503).json({ message: 'The live catalog database is unavailable.' })
    }
  })

  app.get('/api/catalog/product/:id', async (request, response) => {
    try {
      const products = await publicProducts()
      const product = products.find((item) => item.id === request.params.id)
      if (!product) return response.status(404).json({ message: 'Product not found.' })
      response.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30')
      return response.json({ product, ...relatedProducts(product, products) })
    } catch {
      return response.status(503).json({ message: 'The live catalog database is unavailable.' })
    }
  })

  app.get('/api/catalog/browse', async (request, response) => {
    try {
      const products = await publicProducts()
      const imported = products.filter((product) => product.id.startsWith('excel-')).map((product) => product.id)
      const params = new URL(request.originalUrl, 'http://localhost').searchParams
      const result = browseCatalog(products, [...imported, ...snapshot.newArrivals], params)
      response.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30')
      return response.json(result)
    } catch {
      return response.status(503).json({ message: 'The live catalog database is unavailable.' })
    }
  })

  app.get('/api/catalog', async (_request, response) => {
    try {
      const products = await publicProducts()
      const imported = products.filter((product) => product.id.startsWith('excel-')).map((product) => product.id)
      // Repeat visits reuse the list for a minute. Checkout always re-reads prices on the server.
      response.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30')
      return response.json({ ...snapshot, products, newArrivals: [...imported, ...snapshot.newArrivals] })
    } catch {
      return response.status(503).json({ message: 'The live catalog database is unavailable.' })
    }
  })

  const requireUploadKey: RequestHandler = (request, response, next) => {
    if (!uploadKey || !collection) {
      response.status(503).json({ message: 'Configure the upload key and MongoDB connection on the Sleepino server.' })
      return
    }

    const authorization = request.get('Authorization')
    if (!authorization?.startsWith('Bearer ') || !timingSafeEqual(uploadKey, digest(authorization.slice(7)))) {
      response.status(401).json({ message: 'Enter a valid catalog upload key.' })
      return
    }
    next()
  }

  const parseBody = express.raw({ type: workbookType, limit: workbookMaxBytes, inflate: false })
  const readUpload: (commit: boolean) => RequestHandler = (commit) => async (request, response) => {
    if (!Buffer.isBuffer(request.body) || !request.body.length) {
      return response.status(415).json({ message: 'Choose an Excel .xlsx workbook.' })
    }
    const { issues, products } = await parseCatalogWorkbook(request.body)
    if (issues.length) {
      return response.status(422).json({ message: 'Fix these workbook errors and upload it again.', issues: issues.slice(0, 80), issueCount: issues.length })
    }

    if (!commit) return response.json(previewWorkbook(products))
    if (!collection) return response.status(503).json({ message: 'MongoDB is unavailable.' })
    const updatedAt = new Date()
    try {
      const references = new Map((await referenceProducts()).map((product) => [product.sku?.toUpperCase(), product]))
      for (const product of products) {
        const reference = references.get(product.sku)
        if (!reference) continue
        product.id = reference.id
        product.variants = product.variants.map((variant) => ({
          ...variant, id: reference.variants.find((item) => item.sku?.toUpperCase() === variant.sku?.toUpperCase())?.id ?? variant.id,
        }))
      }
      const result = await collection.bulkWrite(products.map((product) => ({
        replaceOne: {
          filter: { _id: product.sku },
          replacement: { _id: product.sku, updatedAt, product },
          upsert: true,
        },
      })))
      if (db) await syncImportedInventory(db, products)
      invalidatePublicCatalog()
      const publishedCount = products.filter((product) => product.published).length
      const summary: WorkbookResult = {
        inserted: result.upsertedCount,
        updated: result.matchedCount,
        publishedCount,
        draftCount: products.length - publishedCount,
      }
      return response.json(summary)
    } catch {
      return response.status(503).json({ message: 'MongoDB could not finish the import. Try uploading the same workbook again. The same SKUs are safe to retry.' })
    }
  }

  app.post('/api/admin/catalog/validate', requireUploadKey, parseBody, readUpload(false))
  app.post('/api/admin/catalog/import', requireUploadKey, parseBody, readUpload(true))
  const orderRoutes = createOrderRouter(db, getProducts, requireUploadKey, createRazorpayGateway(options.paymentEnv), { shippingFee: options.shippingFee, backgroundTasks: options.backgroundTasks })
  app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '128kb', inflate: false }), orderRoutes.webhook)
  app.use('/api', express.json({ limit: '32kb' }))
  app.use('/api', orderRoutes.router)
  app.use('/api', createReviewRouter(db, async (id) => (await getProducts()).some((product) => product.id === id), requireUploadKey))
  app.use('/api', (_request, response) => response.status(404).json({ message: 'Endpoint not found.' }))

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error.type === 'entity.too.large') {
      response.status(413).json({ message: 'The workbook is larger than 2 MB.' })
    } else if (error.type === 'encoding.unsupported') {
      response.status(415).json({ message: 'Upload the original Excel .xlsx file.' })
    } else {
      response.status(500).json({ message: 'The request could not be processed.' })
    }
  }
  app.use(handleError)


  return { app, reconcile: orderRoutes.reconcile }
}
