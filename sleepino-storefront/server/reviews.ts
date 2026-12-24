import { randomUUID } from 'node:crypto'
import { Router, type RequestHandler } from 'express'
import type { Db } from 'mongodb'
import { clientIp } from './clientIp'

interface Review {
  _id: string
  productId: string
  name: string
  rating: number
  text: string
  approved: boolean
  createdAt: string
}

export function createReviewRouter(db: Db | undefined, productExists: (id: string) => Promise<boolean>, staff: RequestHandler) {
  const router = Router()
  const reviews = db?.collection<Review>('reviews')
  const attempts = new Map<string, { count: number; until: number }>()
  router.get('/reviews', async (req, res) => {
    if (!reviews) return res.json([])
    try {
      const productId = typeof req.query.product === 'string' ? req.query.product.slice(0, 150) : undefined
      const data = await reviews.find({ approved: true, ...(productId ? { productId } : {}) })
        .sort({ createdAt: -1 }).limit(100).toArray()
      return res.json(data.map(({ _id, productId, name, rating, text, createdAt }) => ({ id: _id, productId, name, rating, text, createdAt })))
    } catch { return res.status(503).json({ message: 'Reviews are temporarily unavailable.' }) }
  })
  router.post('/reviews', async (req, res) => {
    if (!reviews) return res.status(503).json({ message: 'Reviews are temporarily unavailable.' })
    const ip = clientIp(req), now = Date.now()
    if (attempts.size > 10000) for (const [key, value] of attempts) if (value.until < now) attempts.delete(key)
    let attempt = attempts.get(ip)
    if (!attempt || attempt.until < now) { attempt = { count: 0, until: now + 60_000 }; attempts.set(ip, attempt) }
    if (++attempt.count > 5) return res.status(429).json({ message: 'Please wait before submitting another review.' })
    const { productId, name, rating, text } = req.body ?? {}
    if (typeof productId !== 'string' || productId.length > 150 || typeof name !== 'string' || !name.trim() ||
        name.length > 80 || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof text !== 'string' || text.trim().length < 10 || text.length > 1500) {
      return res.status(400).json({ message: 'Enter a name, rating and review of 10–1,500 characters.' })
    }
    try {
      if (!await productExists(productId)) return res.status(404).json({ message: 'Product not found.' })
      await reviews.insertOne({ _id: randomUUID(), productId, name: name.trim(), rating, text: text.trim(), approved: false, createdAt: new Date().toISOString() })
      return res.status(201).json({ message: 'Your review was submitted for moderation.' })
    } catch { return res.status(503).json({ message: 'Reviews are temporarily unavailable.' }) }
  })
  router.get('/admin/reviews', staff, async (_req, res) => {
    if (!reviews) return res.status(503).json({ message: 'Reviews are unavailable.' })
    try {
      const rows = await reviews.find({ approved: false }).sort({ createdAt: -1 }).limit(200).toArray()
      return res.json(rows)
    } catch { return res.status(503).json({ message: 'Reviews are unavailable.' }) }
  })
  router.patch('/admin/reviews/:id', staff, async (req, res) => {
    if (!reviews) return res.status(503).json({ message: 'Reviews are unavailable.' })
    const { approved } = req.body ?? {}
    if (typeof approved !== 'boolean') return res.status(400).json({ message: 'Invalid moderation action.' })
    try {
      const result = approved ? await reviews.updateOne({ _id: req.params.id, approved: false }, { $set: { approved: true } })
        : await reviews.deleteOne({ _id: req.params.id, approved: false })
      return ('modifiedCount' in result ? result.modifiedCount : result.deletedCount) ? res.json({ ok: true }) : res.status(404).json({ message: 'Review not found.' })
    } catch { return res.status(503).json({ message: 'Could not moderate the review.' }) }
  })
  return router
}
