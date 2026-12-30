import type { Product } from './catalog'

/** Keep the ordering of the original catalogue for colour suggestions and related items. */
export function relatedProducts(product: Product, products: Product[]) {
  const related = products.filter((item) => item.id !== product.id && item.category === product.category)
  const similar = related.filter((item) => item.material === product.material)
  const alternatives = [...new Map(similar.filter((item) => item.color && item.color !== product.color && item.collections.some((id) => product.collections.includes(id)))
    .map((item) => [item.color, item])).values()].slice(0, 5)
  const relatedItems = [...new Map([...similar, ...related].map((item) => [item.id, item])).values()].slice(0, 4)
  return { alternatives, relatedItems }
}
