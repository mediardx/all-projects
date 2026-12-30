import type { CategoryId } from './collections'

export interface Variant {
  id: string
  size: string
  color?: string
  price: number
  compareAt: number
  available: boolean
  url: string
  sku?: string
  stock?: number
  image?: string
}

export interface Product {
  id: string
  title: string
  category: CategoryId
  collections: string[]
  price: number
  compareAt: number
  color: string
  material: string
  url: string
  variants: Variant[]
  available: boolean
  facts?: Record<string, string>
  sku?: string
  brand?: string
  description?: string
  composition?: string
  images?: string[]
  care?: string
  delivery?: string
  returns?: string
}

export interface Catalog {
  products: Product[]
  spotlight: string[]
  newArrivals: string[]
  menu?: Record<string, string>
  availabilitySource?: 'cached' | 'snapshot'
}

let cache: { until: number; request: Promise<Catalog> } | undefined

let homeCache: { until: number; request: Promise<Catalog> } | undefined

export function invalidateCatalog() {
  cache = undefined
  homeCache = undefined
}

/** A few products for the home page. Falls back to the full list if the short one is not available. */
export function loadHomeCatalog() {
  if (cache && cache.until > Date.now()) return cache.request
  if (homeCache && homeCache.until > Date.now()) return homeCache.request
  const request = fetch(import.meta.env.BASE_URL + 'api/catalog/home', { signal: AbortSignal.timeout(8000) })
    .then((response) => {
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('No short list.')
      return response.json() as Promise<Catalog>
    })
    .catch(() => loadCatalog())
  homeCache = { until: Date.now() + 30_000, request }
  return request
}

async function fetchCatalog() {
  const base = import.meta.env.BASE_URL
  for (let attempt = 0; attempt < 2; attempt++) {
    const live = await fetch(base + 'api/catalog', { signal: AbortSignal.timeout(6000), cache: 'no-store' }).catch(() => null)
    if (live?.ok && live.headers.get('content-type')?.includes('application/json')) return live.json() as Promise<Catalog>
    if (live && live.status < 500 && live.status !== 408 && live.status !== 404 && !live.ok) throw new Error('Catalog is unavailable.')
    if (!attempt) await new Promise((resolve) => setTimeout(resolve, 350))
  }
  const snapshot = await fetch(base + 'catalog.json')
  if (!snapshot.ok) throw new Error('Catalog is unavailable.')
  const data = await snapshot.json() as Catalog
  return { ...data, availabilitySource: 'snapshot' as const }
}

export function loadCatalog() {
  if (cache && cache.until > Date.now()) return cache.request
  const request = fetchCatalog().catch((error: unknown) => {
    if (cache?.request === request) invalidateCatalog()
    throw error
  })
  cache = { until: Date.now() + 30_000, request }
  return request
}

const wholeRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const rupeesAndPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
export const priceText = (value: number) => (Number.isInteger(value) ? wholeRupees : rupeesAndPaise).format(value)
export const productPath = (product: Pick<Product, 'id' | 'title'>) =>
  '/product/' + product.id + '/' + product.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90)

const showcased: Record<string, { name: string; image: string }> = {
  A7R_aLAw: { name: 'Midnight Luxe Satin Fitted Sheet', image: 'satin-grey' },
  EmMv7l4d: { name: 'Velvet Glow Satin Bed Sheet', image: 'satin-white' },
  UtGLggFt: { name: 'Velvet Glow Satin Pillow Covers', image: 'pillows' },
  Nl6PsJ7R: { name: '200 GSM Microfiber Comforter', image: 'comforters' },
}

// Supplier text calls light comforters and dohars "heavy winter". Fixed on screen only; data and URLs stay.
export const seasonText = (title: string, text: string) => /\b(100|150|200)\s*gsm\b/i.test(title)
  ? text
    .replace(/Stay warm and cozy even during the coldest nights with (our premium \w+), designed for heavy winter use\./i, 'Stay comfortable on mild nights and in AC rooms with $1, a light layer for all-season use.')
    .replace(/\s*\b(for )?heavy winter\b( use)?/gi, '')
  : text

export const productName = (product: Pick<Product, 'id' | 'title' | 'sku'>) => seasonText(product.title,
  product.sku ? product.title : showcased[product.id]?.name ?? product.title.split(' | ')[0])
export const productImage = (product: Pick<Product, 'id' | 'category'>) =>
  showcased[product.id]?.image ?? product.category

export const variantLimit = (variant: Variant) => Math.min(99, variant.stock ?? 99)
