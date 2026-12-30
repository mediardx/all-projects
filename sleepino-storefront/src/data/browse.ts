import { categories, inCollection } from './collections'
import type { Catalog, Product } from './catalog'

export const browseStep = 16
export const browsePageLimit = 96
export type BrowseProduct = Pick<Product, 'id' | 'title' | 'category' | 'color' | 'price' | 'compareAt' | 'url' | 'material' | 'images' | 'sku'>
export interface BrowseResult {
  products: BrowseProduct[]
  total: number
  page: number
  facets: { material: string[]; color: string[]; size: string[] }
}

const colours = (product: Product) => [product.color, ...product.variants.map((variant) => variant.color ?? '')]
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
const normalize = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const integer = (value: string | null, fallback: number) => {
  const n = Number(value)
  return value && Number.isSafeInteger(n) && n > 0 ? n : fallback
}

/** Shared catalogue browsing rules. Only the requested page of card data leaves the server. */
export function browseCatalog(products: Product[], newArrivals: Catalog['newArrivals'], params: URLSearchParams): BrowseResult {
  const collection = params.get('collection') ?? ''
  const query = (params.get('q') ?? '').slice(0, 120)
  const tokens = normalize(query).split(' ').filter(Boolean).map((word) => word.length > 3 ? word.replace(/s$/, '') : word)
  const type = params.get('type') ?? '', material = params.get('material') ?? '', color = params.get('color') ?? ''
  const size = params.get('size') ?? '', price = params.get('price') ?? '', sort = params.get('sort') ?? 'featured'
  const [min, max] = price.split('-').map(Number)
  const matches = products.filter((product) => {
    if (collection && !inCollection(product, collection)) return false
    if (!tokens.length) return true
    const categoryName = categories.find((category) => category.id === product.category)?.name
    const content = normalize([product.title, product.sku, categoryName, ...colours(product), product.material, product.composition, ...product.variants.flatMap((variant) => [variant.size, variant.sku])].join(' '))
    return tokens.every((word) => content.includes(word))
  })
  const facets = {
    material: unique(matches.map((item) => item.material)),
    color: unique(matches.flatMap(colours)),
    size: unique(matches.flatMap((item) => item.variants.map((variant) => variant.size))),
  }
  const filtered = matches.filter((product) =>
    (!type || product.category === type) && (!material || product.material === material) && (!color || colours(product).includes(color))
    && (!size && !price || (size ? product.variants.filter((variant) => variant.size === size) : [product]).some((item) => !price || (item.price >= min && item.price < max)) && (!size || product.variants.some((variant) => variant.size === size))),
  )
  if (sort === 'low') filtered.sort((a, b) => a.price - b.price)
  if (sort === 'high') filtered.sort((a, b) => b.price - a.price)
  if (sort === 'name') filtered.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'new') {
    const ranks = new Map(newArrivals.map((id, index) => [id, index]))
    filtered.sort((a, b) => (ranks.get(a.id) ?? ranks.size) - (ranks.get(b.id) ?? ranks.size))
  }
  const page = Math.min(integer(params.get('page'), 1), Math.max(1, Math.ceil(filtered.length / browsePageLimit)))
  const count = Math.max(browseStep, Math.min(browsePageLimit, integer(params.get('show'), browseStep)))
  const start = (page - 1) * browsePageLimit
  const cards = filtered.slice(start, start + count).map(({ id, title, category, color, price, compareAt, url, material, images, sku }) => ({ id, title, category, color, price, compareAt, url, material, images: images?.slice(0, 5), sku }))
  return { products: cards, total: filtered.length, page, facets }
}
