import type { Catalog, Product } from './catalog'
import { categories, officialId } from './collections'
import { bestSellerIds } from './store'

// Shop-the-look hotspots; positions are percentages of the photo.
export const look = [
  { id: 'shFylfyQ', x: 89, y: 73 },
  { id: 'Nl6PsJ7R', x: 30, y: 72 },
]

/** The same product in another colour has the same title apart from the colour words. */
export const family = (product: Product) => [product.category, product.material, product.title.replace(product.color, '').trim().toLowerCase()].join('|')

/** One product photo for each menu tile, never repeating a photo within a category. */
export function menuPhotos(products: Product[]) {
  const photos: Record<string, string> = {}
  for (const category of categories) {
    const used = new Set<string>()
    for (const [id, , official] of category.sub) {
      const matches = products.filter((product) => id === 'comforters-100'
        ? product.category === 'comforters' && /\b(100|150)\s*gsm\b/i.test(product.title)
        : product.collections.includes(officialId(official) ?? ''))
      const photo = matches.map((product) => product.images?.[0]).find((image) => image && !used.has(image))
      if (photo) { used.add(photo); photos[id] = photo }
    }
  }
  return photos
}

/** Only what the home page shows: bestsellers, their other colours and the styled bed. */
export function homeCatalog(catalog: Catalog): Catalog {
  const best = new Set(bestSellerIds.length ? bestSellerIds : catalog.spotlight)
  const families = new Set(catalog.products.filter((product) => best.has(product.id)).map(family))
  const wanted = new Set([...best, ...look.map((spot) => spot.id)])
  const products = catalog.products
    .filter((product) => wanted.has(product.id) || (product.color && families.has(family(product))))
    .map((product) => ({ ...product, description: '', images: product.images?.slice(0, 1) }))
  return { products, spotlight: catalog.spotlight, newArrivals: [], menu: menuPhotos(catalog.products) }
}
