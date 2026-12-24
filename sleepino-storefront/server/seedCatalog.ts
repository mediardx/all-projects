import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { MongoClient } from 'mongodb'
import type { Catalog } from '../src/data/catalog'

try { process.loadEnvFile() } catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env before seeding the catalog.')
const catalog = JSON.parse(await readFile(fileURLToPath(new URL('../public/catalog.json', import.meta.url)), 'utf8')) as Catalog
const client = new MongoClient(process.env.MONGODB_URI)
try {
  const collection = client.db(process.env.MONGODB_DB || 'sleepino').collection<{ _id: string; product: Catalog['products'][number]; seededAt: Date }>('reference_products')
  let inserted = 0
  for (let offset = 0; offset < catalog.products.length; offset += 200) {
    const batch = catalog.products.slice(offset, offset + 200)
    const result = await collection.bulkWrite(batch.map((product) => ({
      updateOne: { filter: { _id: product.id }, update: { $setOnInsert: { product, seededAt: new Date() } }, upsert: true },
    })))
    inserted += result.upsertedCount
  }
  console.log('Reference catalog seeded. Inserted ' + inserted + ' of ' + catalog.products.length + ' products.')
} finally { await client.close() }
