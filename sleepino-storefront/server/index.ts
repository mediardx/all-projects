import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import compression from 'compression'
import { MongoClient } from 'mongodb'
import type { Catalog } from '../src/data/catalog'
import { createStorefrontApp } from './app'

try { process.loadEnvFile() } catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}

const project = fileURLToPath(new URL('../', import.meta.url))
const dist = join(project, 'dist')
const snapshot = JSON.parse(await readFile(join(project, 'public/catalog.json'), 'utf8')) as Catalog
const mongoUrl = process.env.MONGODB_URI?.trim()
const client = mongoUrl ? new MongoClient(mongoUrl, { serverSelectionTimeoutMS: 8000 }) : undefined
const { app: storefront } = createStorefrontApp({
  db: client?.db(process.env.MONGODB_DB || 'sleepino'),
  snapshot, uploadSecret: process.env.SLEEPINO_UPLOAD_KEY,
  shippingFee: process.env.SLEEPINO_SHIPPING_FEE_INR,
  paymentEnv: process.env, trustEdge: process.env.SLEEPINO_TRUST_EDGE === '1',
  backgroundTasks: true,
})
const app = express()
app.disable('x-powered-by')
app.use(compression())
app.use(storefront)
if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist, { setHeaders(response, path) {
    if (/[\\/](?:products|assets)[\\/]/.test(path)) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  } }))
  app.get('/{*path}', (_request, response) => response.sendFile('index.html', { root: dist }))
}
const host = process.env.SLEEPINO_HOST || '127.0.0.1'
const port = Number(process.env.SLEEPINO_PORT || 8787)
const server = app.listen(port, host, () => console.log('Sleepino server listening on http://' + host + ':' + port))
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => { void client?.close() }))
}
