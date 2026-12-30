import { priceText, productName, productPath, type Product, seasonText } from './catalog'

import { siteUrl } from './site'
export { siteUrl } from './site'

interface ProductSeo {
  title: string
  metaDescription: string
  description: string
}

// Hand-written copy for individual products. Any product not listed uses the generated text below.
const overrides: Record<string, ProductSeo> = {
  "shFylfyQ": {
    title: "Ivory Microfiber Bedsheet with Pillow Cover",
    metaDescription: "Soft brushed microfiber bedsheet in ivory with pillow cover. Single, double and king sizes, machine washable. From Rs 599 at Sleepino.",
    description: "A soft brushed microfiber bedsheet in ivory for everyday use. Choose single (60 x 90 in), double (90 x 100 in) or king (92 x 102 in). Wash in cold water, dry in shade and skip the bleach. Also in white, gold, silver, orange and sky blue.",
  },
  "pePob6h8": {
    title: "Beige 400TC Egyptian Cotton Bedsheet Set",
    metaDescription: "Beige solid 400TC Egyptian cotton bedsheet with pillow covers, in single to super king sizes. Machine washable. From Rs 1,699 at Sleepino.",
    description: "A solid beige bedsheet in 400 thread count Egyptian cotton, with pillow covers. Sizes run from single (60 x 90 in) to super king (108 x 110 in). Wash in cold water and dry in shade or tumble dry low.",
  },
  "sbaxc77C": {
    title: "Wine Floral Bedsheet with 2 Pillow Covers",
    metaDescription: "Wine floral printed bedsheet with 2 pillow covers in single and double king sizes. Easy to wash. From Rs 699 at Sleepino.",
    description: "A wine floral printed bedsheet with 2 pillow covers. Available in single (60 x 90 in) and double king (92 x 102 in). Wash dark colours separately in cold water.",
  },
  "EmMv7l4d": {
    title: "White Satin Bedsheet Set with Pillow Covers",
    metaDescription: "Glossy white satin bedsheet with pillow covers in single, double and king sizes. A smooth, elegant gift choice. See sizes and prices at Sleepino.",
    description: "A white satin bedsheet with a smooth, glossy finish, sold with pillow covers. Choose single (90 x 60 in), double (90 x 100 in) or king (92 x 108 in). A popular pick for weddings and gifting.",
  },
  "A8MAILmd": {
    title: "White Satin Fitted Bedsheet with Pillow Covers",
    metaDescription: "White satin elastic fitted bedsheet with pillow covers for single, queen and king beds. Smooth finish and secure fit. From Rs 849 at Sleepino.",
    description: "A white satin fitted sheet with elastic that holds it in place, sold with pillow covers. Sizes: single 36 x 75 in, queen 60 x 78 in, king 72 x 78 in.",
  },
  "aBfekozH": {
    title: "Baby Pink 400TC Cotton Fitted Bedsheet",
    metaDescription: "Baby pink 400TC Egyptian cotton fitted bedsheet with all-around elastic, 10 inch depth and pillow cover. From Rs 1,499 at Sleepino.",
    description: "A baby pink fitted bedsheet in 400 thread count Egyptian cotton with elastic all around and pillow cover. Fits mattresses up to 10 inches deep, in single to king sizes.",
  },
  "PMrQgarj": {
    title: "Ivory Fitted Bedsheet, 8 Inch Depth",
    metaDescription: "Ivory cotton-feel microfiber fitted bedsheet with elastic fit for mattresses up to 8 inches. Single to king sizes, from Rs 599 at Sleepino.",
    description: "A soft-finish microfiber fitted sheet in ivory with a cotton-like feel. Elastic corners keep it snug on mattresses up to 8 inches deep. Twelve sizes from single (36 x 72 in) to king (72 x 84 in).",
  },
  "bi6Pbpmo": {
    title: "Wine Round Elastic Bedsheet with 2 Pillow Covers",
    metaDescription: "Wine 400TC round elastic bedsheet, 92 inch diameter, for mattresses up to 12 inches. Includes 2 pillow covers. Rs 2,999 at Sleepino.",
    description: "A round fitted sheet in wine, 92 inches across, for mattresses up to 12 inches thick. The set includes 2 pillow covers (18 x 28 in). Machine wash cold, tumble dry low.",
  },
  "U9zns_qr": {
    title: "Navy Blue Microfiber Dohar, 200 GSM",
    metaDescription: "Navy blue 200 GSM microfiber dohar with box stitching, machine washable. Single, double and king sizes from Rs 1,699 at Sleepino.",
    description: "A navy blue microfiber dohar with box stitching that keeps the filling in place. Machine washable and tumble-dryer friendly. Single (60 x 90 in), double (90 x 100 in) and king (92 x 106 in).",
  },
  "oVo1XW5h": {
    title: "Coin Grey Satin Pillow Covers, 18x28",
    metaDescription: "Coin grey satin pillow covers, 18 x 28 inch, with a smooth finish that is gentle on hair. Matching bedsheet options. Rs 699 at Sleepino.",
    description: "Coin grey satin pillow covers (18 x 28 in) with a smooth surface that reduces friction on hair and skin. Also sold with a matching satin bedsheet in single, double and king sizes.",
  },
}

const maxTitle = 60
const maxDescription = 155

function shorten(text: string, limit: number) {
  if (text.length <= limit) return text
  const cut = text.slice(0, limit + 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:|(+-]+$/, '')
}

const clean = (text: string) => text.replace(/<[^>]*>/g, ' ').replace(/\?{2,}/g, ' ').replace(/\s+/g, ' ').trim()

export function productSeo(product: Product) {
  const override = overrides[product.id]
  const name = clean(productName(product).split(' | ')[0])
  let title = override?.title ?? shorten(name, maxTitle)
  // Shortening must not drop the colour, or colour variants would share one title.
  if (!override && product.color && name !== title && !title.toLowerCase().includes(product.color.toLowerCase())) {
    title = shorten(product.color + ' ' + name, maxTitle)
  }
  // Round sheets differ only by diameter, which sits far past the length limit.
  const diameter = !override && name.match(/(\d+)\s*(?:"|inch)\s*diameter/i)?.[1]
  if (diameter) title = shorten((product.color ? product.color + ' ' : '') + 'Round Elastic Bedsheet, ' + diameter + ' Inch Diameter', maxTitle)
  const topperGsm = !override && /mattress topper/i.test(name) && name.match(/(\d+)\s*-?\s*GSM/i)?.[1]
  if (topperGsm) title = shorten((product.color ? product.color + ' ' : '') + 'Mattress Topper, ' + topperGsm + ' GSM', maxTitle)
  const material = product.material ? ' Material: ' + product.material + '.' : ''
  const metaDescription = override?.metaDescription
    ?? shorten(shorten(name, 90) + '.' + material + ' From ' + priceText(product.price) + ' at Sleepino.', maxDescription)
  return { title, metaDescription, description: override?.description ?? (product.description && seasonText(product.title, product.description)) }
}

export function breadcrumbJsonLd(trail: [string, string][]) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: siteUrl + path })),
  }
}

export function productJsonLd(product: Product, ratings: number[] = []) {
  const seo = productSeo(product)
  const url = siteUrl + productPath(product)
  const images = [...new Set([...(product.images ?? []), ...product.variants.map((item) => item.image)].filter((image): image is string => !!image))]
  const prices = product.variants.map((item) => item.price)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: seo.title,
    description: clean(seo.description || seo.metaDescription),
    ...(images.length && { image: images.map((image) => new URL(image, siteUrl).href) }),
    ...(product.sku && { sku: product.sku }),
    ...(product.material && { material: product.material }),
    ...(product.color && { color: product.color }),
    brand: { '@type': 'Brand', name: product.brand ?? 'Sleepino' },
    url,
    ...(ratings.length && { aggregateRating: {
      '@type': 'AggregateRating', reviewCount: ratings.length,
      ratingValue: Number((ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1)),
    } }),
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: prices.length ? Math.min(...prices) : product.price,
      highPrice: prices.length ? Math.max(...prices) : product.price,
      offerCount: prices.length || 1,
      availability: 'https://schema.org/' + (product.variants.some((item) => item.available) ? 'InStock' : 'OutOfStock'),
      url,
    },
  }
}

export const postJsonLd = (post: { slug: string; title: string; description: string; date: string }) => ({
  '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.description, datePublished: post.date,
  mainEntityOfPage: siteUrl + '/blog/' + post.slug, author: { '@type': 'Organization', name: 'Sleepino' }, publisher: { '@type': 'Organization', name: 'Sleepino' },
})
