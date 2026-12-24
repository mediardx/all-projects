import type { Db } from 'mongodb'
import type { Product } from '../src/data/catalog'

export interface Inventory {
  _id: string
  productId: string
  remaining: number
  holds?: Record<string, number>
}

// Workbook stock is physical stock, including units reserved by open orders.
export async function syncImportedInventory(db: Db, products: Product[]) {
  const inventory = db.collection<Inventory>('inventory')
  const variants = products.flatMap((product) => product.variants.map((variant) => ({
    id: JSON.stringify([product.id, variant.id]), productId: product.id, stock: variant.stock ?? 99,
  })))
  if (!variants.length) return
  await inventory.bulkWrite(variants.map((variant) => ({ updateOne: {
    filter: { _id: variant.id }, upsert: true, update: [{ $set: {
      productId: { $literal: variant.productId },
      remaining: { $subtract: [variant.stock, { $sum: { $map: {
        input: { $objectToArray: { $ifNull: ['$holds', {}] } }, as: 'hold', in: '$$hold.v',
      } } }] },
    } }],
  } })))
  // Keep removed variants while they still have reservations.
  await inventory.deleteMany({ productId: { $in: products.map((product) => product.id) },
    _id: { $nin: variants.map((variant) => variant.id) }, $or: [{ holds: { $exists: false } }, { holds: {} }] })
}
