import type { CategoryId } from './collections'

export interface Variant {
  id: string
  size: string
  color?: string
  price: number
  compareAt: number
  available: boolean
  url: string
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
}

interface Catalog {
  products: Product[]
  spotlight: string[]
  newArrivals: string[]
}

let request: Promise<Catalog> | undefined
export function loadCatalog() {
  request ??= fetch(import.meta.env.BASE_URL + 'catalog.json')
    .then((response) => {
      if (!response.ok) throw new Error('Catalog is unavailable.')
      return response.json() as Promise<Catalog>
    })
    .catch((error: unknown) => {
      request = undefined
      throw error
    })
  return request
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const priceText = (value: number) => rupees.format(value)
export const productPath = (product: Pick<Product, 'id' | 'title'>) =>
  '/product/' + product.id + '/' + product.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90)

const showcased: Record<string, { name: string; image: string }> = {
  A7R_aLAw: { name: 'Midnight Luxe Satin Fitted Sheet', image: 'satin-grey' },
  EmMv7l4d: { name: 'Velvet Glow Satin Bed Sheet', image: 'satin-white' },
  UtGLggFt: { name: 'Velvet Glow Satin Pillow Covers', image: 'pillows' },
  Nl6PsJ7R: { name: '200 GSM Microfiber Comforter', image: 'comforters' },
}

export const productName = (product: Pick<Product, 'id' | 'title'>) =>
  showcased[product.id]?.name ?? product.title.split(' | ')[0]
export const productImage = (product: Pick<Product, 'id' | 'category'>) =>
  showcased[product.id]?.image ?? product.category

export function officialProductUrl(path: string) {
  return 'https://sleepino.in' + path
}
