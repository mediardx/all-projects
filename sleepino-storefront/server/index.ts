import { createHash, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import compression from 'compression'
import { MongoClient } from 'mongodb'
import type { Catalog } from '../src/data/catalog'
import { workbookMaxBytes, workbookType, type WorkbookResult } from '../src/data/importContract'
import { createOrderRouter } from './orders'
import { syncImportedInventory } from './inventory'
import { createReviewRouter } from './reviews'
import { parseCatalogWorkbook, previewWorkbook, type ImportedProduct } from './parseWorkbook'

try { process.loadEnvFile() } catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}

const project = fileURLToPath(new URL('../', import.meta.url))
const dist = join(project, 'dist')
const snapshot = JSON.parse(await readFile(join(project, 'public/catalog.json'), 'utf8')) as Catalog
const host = process.env.SLEEPINO_HOST || '127.0.0.1'
const port = Number(process.env.SLEEPINO_PORT || 8787)
const secret = process.env.SLEEPINO_UPLOAD_KEY?.trim()
const digest = (value: string) => createHash('sha256').update(value).digest()
const uploadKey = secret && secret.length >= 24 ? digest(secret) : undefined

type ProductDocument = { _id: string; updatedAt: Date; product: ImportedProduct }
const mongoUrl = process.env.MONGODB_URI?.trim()
const client = mongoUrl ? new MongoClient(mongoUrl, { serverSelectionTimeoutMS: 8000 }) : undefined
const collection = client?.db(process.env.MONGODB_DB || 'sleepino').collection<ProductDocument>('products')
const app = express()
app.disable('x-powered-by')
app.use(compression())

app.use('/api', (_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})

const db = client?.db(process.env.MONGODB_DB || 'sleepino')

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
      .find().toArray().then((rows) => rows.length ? rows.map((row) => row.product) : snapshot.products)
      .catch((error: unknown) => { referenceCache = undefined; throw error })
  }
  return referenceCache
}

async function getProducts() {
  if (!collection || !db) return snapshot.products
  const documents = await collection.find()
    .sort({ updatedAt: -1, _id: 1 }).toArray()
  const byId = new Map<string, { product: Catalog['products'][number]; published: boolean }>()
  for (const document of documents) {
    if (!byId.has(document.product.id)) byId.set(document.product.id, { product: document.product, published: document.product.published })
  }
  for (const product of await referenceProducts()) {
    if (!byId.has(product.id)) byId.set(product.id, { product, published: true })
  }
  const unique = [...byId.values()].filter((entry) => entry.published).map((entry) => entry.product)
  const stock = await db.collection<{ _id: string; productId: string; remaining: number }>('inventory').find().toArray()
  const byVariant = new Map(stock.map((entry) => [entry._id, entry.remaining]))
  return unique.map((product) => {
    const variants = product.variants.map((variant) => {
      const remaining = byVariant.get(JSON.stringify([product.id, variant.id]))
      return remaining === undefined ? variant : { ...variant, stock: Math.max(0, remaining), available: remaining > 0 && variant.available }
    })
    return { ...product, variants, available: variants.some((variant) => variant.available) }
  })
}

app.get('/api/catalog', async (_request, response) => {
  try {
    const products = await getProducts()
    const imported = products.filter((product) => product.id.startsWith('excel-')).map((product) => product.id)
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
const orderRoutes = createOrderRouter(db, getProducts, requireUploadKey)
if (process.env.SLEEPINO_CONTAINER_MODE === '1') {
  app.post('/api/internal/reconcile', async (_request, response) => {
    await orderRoutes.reconcile()
    return response.json({ ok: true })
  })
}
app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '128kb', inflate: false }), orderRoutes.webhook)
app.use('/api', express.json({ limit: '32kb' }))
app.use('/api', orderRoutes.router)
app.use('/api', createReviewRouter(db, async (id) => (await getProducts()).some((product) => product.id === id), requireUploadKey))
app.use('/api', (_request, response) => response.status(404).json({ message: 'Endpoint not found.' }))

if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist, { setHeaders(response, path) {
    if (/[\\/](?:products|assets)[\\/]/.test(path)) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  } }))
  app.get('/{*path}', (_request, response) => response.sendFile(join(dist, 'index.html')))
}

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

const server = app.listen(port, host, () => {
  console.log('Sleepino server listening on http://' + host + ':' + port)
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => { void client?.close() }))
}
