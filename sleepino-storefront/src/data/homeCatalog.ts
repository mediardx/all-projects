import type { Catalog, Product } from './catalog'
import { bestSellerIds } from './store'

// Shop-the-look hotspots; positions are percentages of the photo.
export const look = [
  { id: 'shFylfyQ', x: 89, y: 73 },
  { id: 'Nl6PsJ7R', x: 30, y: 72 },
]

/** The same product in another colour has the same title apart from the colour words. */
export const family = (product: Product) => [product.category, product.material, product.title.replace(product.color, '').trim().toLowerCase()].join('|')

/** Only what the home page shows: bestsellers, their other colours and the styled bed. */
export function homeCatalog(catalog: Catalog): Catalog {
  const best = new Set(bestSellerIds.length ? bestSellerIds : catalog.spotlight)
  const families = new Set(catalog.products.filter((product) => best.has(product.id)).map(family))
  const wanted = new Set([...best, ...look.map((spot) => spot.id)])
  const products = catalog.products
    .filter((product) => wanted.has(product.id) || (product.color && families.has(family(product))))
    .map((product) => ({ ...product, description: '', images: product.images?.slice(0, 1) }))
  return { products, spotlight: catalog.spotlight, newArrivals: [] }
}
