import { productName, productPath, priceText, type Product } from './catalog'
import posts from './blogs.json'
import { categories, edits, inCollection, officialId, shopPath } from './collections'
import { hubCopy } from './hubCopy'
import { markdownHtml } from './markdown'
import faqs from './faqs.json'
import policyContent from './policyContent.json'
import { breadcrumbJsonLd, postJsonLd, productJsonLd, productSeo, siteUrl } from './seo'
import { contact, policies } from './store'

export interface PageMeta {
  status: 200 | 301 | 404
  location?: string
  title: string
  description: string
  canonical: string
  noindex: boolean
  image: string
  jsonLd: object[]
  /** Readable page content for crawlers that do not run JavaScript. React replaces it on load. */
  html: string
}

export interface Rating { name: string; rating: number; text: string; createdAt: string }

export const homeTitle = 'Bed Sheets, Comforters & Bedding Online India | Sleepino'
export const defaultImage = siteUrl + '/images/hero-960.webp'

interface Entry { title: string; heading: string; description: string }

const entry = (title: string, heading: string, description: string): Entry => ({ title, heading, description })

export const staticMeta: Record<string, Entry> = {
  '/': entry(homeTitle, 'Soft bed sheets, made for Indian homes.', 'Shop Sleepino bed sheets, fitted sheets, comforters, dohars and pillow covers in cotton, microfiber and satin. Delivery across India.'),
  '/shop': entry('Shop All Bedding Online', 'Shop all bedding', 'Browse all Sleepino bedding: bed sheets, fitted sheets, comforters, pillow covers, bed skirts, pillows and curtains.'),
  '/shop/sheets': entry('Bed Sheets Online in India', 'Bed sheets', 'Buy cotton, microfiber, satin, printed and round elastic bed sheets in single, double and king sizes. Delivery across India.'),
  '/shop/comforters': entry('Comforters & Dohars Online', 'Comforters', 'Microfiber comforters and dohars from 100 to 600 GSM for AC rooms, all seasons and winter. Single, double and king sizes.'),
  '/shop/fitted': entry('Fitted Bed Sheets with Elastic', 'Fitted sheets', 'Elastic fitted bed sheets in cotton and satin for single, double, king and deeper mattresses. Shop Sleepino online.'),
  '/shop/pillows': entry('Pillow Covers Online in India', 'Pillow covers', 'Cotton, microfiber and satin pillow covers, including body pillow covers, in many sizes and colours.'),
  '/shop/skirts': entry('Bed Skirts: Wrap-Around & Pleated', 'Bed skirts', 'Wrap-around and box-pleated bed skirts with 15 and 18 inch drops for single, queen and king beds.'),
  '/shop/more': entry('Pillows, Duvet Covers & Curtains', 'More for the bedroom', 'Finish the bedroom with pillows, duvet covers and window or door curtains from Sleepino.'),
  '/collections': entry('Bedding Categories', 'Bedding categories', 'See every Sleepino bedding category and collection in one place.'),
  '/about-us': entry('About Sleepino, Indore', 'Our story', 'Sleepino is a bedding store based in Indore, Madhya Pradesh, delivering bed sheets and comforters across India.'),
  '/contact': entry('Contact Sleepino', 'Contact and support', 'Contact Sleepino by phone, WhatsApp or email for help with sizes, delivery, returns or an order.'),
  '/reviews': entry('Sleepino Customer Reviews', 'Customer reviews', 'Read customer feedback on Sleepino bed sheets and bedding.'),
  '/shipping-policy': entry('Shipping Policy', 'Shipping policy', 'Sleepino ships across India. See processing times, delivery timeline and shipping charges.'),
  '/return-policy': entry('Return & Refund Policy', 'Return policy', 'Sleepino return, refund and cancellation terms, including eligibility and condition of items.'),
  '/privacy-policy': entry('Privacy Policy', 'Privacy policy', 'How Sleepino handles your personal, delivery and payment information.'),
  '/terms-and-conditions': entry('Terms of Service', 'Terms of service', 'The terms that apply when you browse or buy from Sleepino.'),
}
for (const category of categories) {
  for (const [id, name] of category.sub) {
    staticMeta[shopPath(id)] = entry(name.replace(' · ', ' ') + ' Online', name, 'Shop ' + name.replace(' · ', ' ').toLowerCase() + ' from Sleepino. Compare sizes, colours and prices online with delivery across India.')
  }
}
for (const edit of edits) staticMeta[shopPath(edit.id)] ??= entry(edit.name + ' Bedding', edit.name, 'Explore ' + edit.name.toLowerCase() + ' from Sleepino, with delivery across India.')

// The old satin sheet listing is now part of the satin bedsheets hub.
delete staticMeta['/shop/satin-sheets']
for (const [path, hub] of Object.entries(hubCopy)) staticMeta[path] = entry(hub.title, hub.heading, hub.description)
staticMeta['/blog'] = entry('Sleep Guides', 'Sleep guides', 'Simple guides to dohars, comforters and bed sheets from Sleepino.')
for (const post of posts) staticMeta['/blog/' + post.slug] = entry(post.seoTitle, post.title, post.description)

const privatePaths = /^\/(admin|checkout|bag|orders|saved|search)(\/|$)/

const organization = {
  '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': siteUrl + '/#store', name: 'Sleepino', url: siteUrl + '/',
  email: contact.email, telephone: contact.phone, sameAs: [contact.instagram], image: defaultImage,
  address: { '@type': 'PostalAddress', streetAddress: '84/3 Khatipura, Sukhliya, Gouri Nagar Main Road', addressLocality: 'Indore', addressRegion: 'Madhya Pradesh', postalCode: '452003', addressCountry: 'IN' },
}
const website = {
  '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sleepino', url: siteUrl + '/',
  potentialAction: { '@type': 'SearchAction', target: siteUrl + '/search?q={query}', 'query-input': 'required name=query' },
}

function trail(path: string): [string, string][] {
  const parent = categories.find((category) => category.sub.some(([id]) => shopPath(id) === path))
  return [['Home', '/'],
    ...(path.startsWith('/blog/') ? [['Sleep guides', '/blog'] as [string, string]] : []),
    ...(path.startsWith('/shop/') ? [['Shop', '/shop'] as [string, string]] : []),
    ...(parent ? [[parent.name, shopPath(parent.id)] as [string, string]] : []),
    [staticMeta[path].heading, path]]
}

/** Schema for a fixed page. FAQ schema is added separately by the Faq component. */
export function routeSchema(path: string): object[] {
  if (path === '/') return [organization, website]
  const post = posts.find((item) => '/blog/' + item.slug === path)
  if (post) return [postJsonLd(post), breadcrumbJsonLd(trail(path))]
  return staticMeta[path] ? [breadcrumbJsonLd(trail(path))] : []
}

export function faqSchema(key: string) {
  const faq = (faqs as Record<string, { items: string[][] }>)[key]
  return faq && {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.items.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
  }
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const link = (href: string, text: string) => '<a href="' + escape(href) + '">' + escape(text) + '</a>'
const list = (items: string[]) => '<ul>' + items.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
const crumbs = (items: [string, string][]) => '<nav aria-label="Breadcrumb">' + items.map(([name, href]) => link(href, name)).join(' / ') + '</nav>'
const productLinks = (products: Product[]) => list(products.map((product) => link(productPath(product), productName(product)) + ' ' + escape(priceText(product.price))))

function collectionProducts(path: string, products: Product[]) {
  const id = path.split('/')[2]
  return id ? products.filter((product) => inCollection(product, id)) : products
}

const redirect = (location: string): PageMeta => ({ status: 301, location, title: '', description: '', canonical: '', noindex: true, image: '', jsonLd: [], html: '' })

const plain = (status: 200 | 404, title: string, path: string, noindex = true): PageMeta => ({
  status, title: title + ' | Sleepino', description: staticMeta['/'].description, canonical: siteUrl + path, noindex, image: defaultImage, jsonLd: [], html: '',
})

function redirectTarget(path: string) {
  if (path.length > 1 && path.endsWith('/')) return path.replace(/\/+$/, '') || '/'
  if (path === '/contact-us') return '/contact'
  if (path === '/shop/satin-sheets') return '/shop/satin-bedsheets'
  if (path === '/featured/all-products') return '/shop'
  if (path === '/featured/new-arrivals') return '/shop?sort=new'
  if (path === '/featured/best-sellers') return '/shop/spotlight'
  for (const edit of edits) if (edit.official && path.endsWith('/collection/' + officialId(edit.official))) return shopPath(edit.id)
  const original = path.match(/^\/[^/]+\/collection\/([^/]+)$/)?.[1]
  if (!original) return
  for (const category of categories) {
    if (officialId(category.official) === original) return shopPath(category.id)
    const sub = category.sub.find((item) => officialId(item[2]) === original)
    if (sub) return shopPath(sub[0])
  }
}

/**
 * Title, description, schema and crawlable content for one URL.
 * `complete` is false when the live catalog could not be read, so a missing product is not treated as gone.
 */
export function pageMeta(path: string, products: Product[], reviews: Rating[] = [], complete = true): PageMeta {
  const target = redirectTarget(path)
  if (target) return redirect(target)

  const productId = path.match(/^\/product\/([^/]+)(?:\/[^/]*)?$/)?.[1] ?? path.match(/^\/[^/]+\/catalogue\/([^/]+)/)?.[1]
  if (productId) {
    const product = products.find((item) => item.id === productId)
    if (!product) return complete ? plain(404, 'Product unavailable', path) : plain(200, 'Sleepino bedding', path, false)
    const canonical = productPath(product)
    // An old /slug/catalogue/id/sku link names a size; carry it across the redirect.
    const sku = path.match(/^\/[^/]+\/catalogue\/[^/]+\/([^/]+)/)?.[1]
    if (path !== canonical) return redirect(canonical + (sku ? '?sku=' + encodeURIComponent(sku) : ''))
    const seo = productSeo(product)
    const category = categories.find((item) => item.id === product.category)
    const items: [string, string][] = [['Home', '/'], ['Shop', '/shop'], ...(category ? [[category.name, shopPath(category.id)] as [string, string]] : []), [seo.title, canonical]]
    const image = product.images?.[0] ?? product.variants.find((item) => item.image)?.image
    const schema = productJsonLd(product, reviews.map((review) => review.rating))
    return {
      status: 200, title: seo.title + ' | Sleepino', description: seo.metaDescription, canonical: siteUrl + canonical, noindex: false,
      image: image ? new URL(image, siteUrl).href : defaultImage,
      jsonLd: [reviews.length ? { ...schema, review: reviews.slice(0, 5).map((review) => ({
        '@type': 'Review', author: { '@type': 'Person', name: review.name }, datePublished: review.createdAt.slice(0, 10), reviewBody: review.text,
        reviewRating: { '@type': 'Rating', ratingValue: review.rating, bestRating: 5 },
      })) } : schema, breadcrumbJsonLd(items)],
      html: crumbs(items) + '<h1>' + escape(productName(product)) + '</h1>'
        + (image ? '<img src="' + escape(image) + '" alt="' + escape(seo.title) + '" width="400">' : '')
        + '<p>' + escape(priceText(product.price)) + (product.variants.some((item) => item.available) ? ' · In stock' : ' · Out of stock') + '</p>'
        + '<p>' + escape(seo.description || product.title) + '</p>'
        + (product.variants.length ? '<h2>Sizes and prices</h2>' + list(product.variants.map((item) => escape(item.size + ': ' + priceText(item.price)))) : ''),
    }
  }

  const page = staticMeta[path]
  const post = posts.find((item) => '/blog/' + item.slug === path)
  const hub = hubCopy[path]
  if (!page) {
    if (privatePaths.test(path)) return plain(200, 'Sleepino', path)
    return plain(404, 'Page not found', path)
  }
  const faqKey = path === '/' ? 'home' : path.startsWith('/shop/') ? path.split('/')[2] : ''
  const faq = faqSchema(faqKey)
  const policy = policies.find((item) => '/' + item.slug === path)
  const blocks = policy ? (policyContent as Record<string, { type: string; text?: string; items?: string[] }[]>)[policy.slug] ?? [] : []
  return {
    status: 200, title: path === '/' ? homeTitle : page.title + ' | Sleepino', description: page.description,
    canonical: siteUrl + path, noindex: false, image: defaultImage,
    jsonLd: [...routeSchema(path), ...(faq ? [faq] : [])],
    html: (path === '/' ? '' : crumbs(trail(path))) + '<h1>' + escape(page.heading) + '</h1><p>' + escape(page.description) + '</p>'
      + (path === '/' || path === '/collections' ? list(categories.map((category) => link(shopPath(category.id), category.name)
        + list(category.sub.map(([id, name]) => link(shopPath(id), name))))) : '')
      + (path === '/shop' || path.startsWith('/shop/') ? productLinks(collectionProducts(path, products).slice(0, 100)) : '')
      + (post ? markdownHtml(post.body) : '')
      + (path === '/blog' ? list(posts.map((item) => link('/blog/' + item.slug, item.title))) : '')
      + (hub ? '<p>' + escape(hub.intro) + '</p>' + hub.sections.map(([name, text]) => '<h2>' + escape(name) + '</h2><p>' + escape(text) + '</p>').join('') + list(hub.links.map(([name, href]) => link(href, name))) : '')
      + blocks.map((block) => block.items ? list(block.items.map(escape)) : block.type === 'h2' ? '<h2>' + escape(block.text ?? '') + '</h2>' : '<p>' + escape(block.text ?? '') + '</p>').join('')
      + (faq ? '<h2>Frequently asked questions</h2>' + faq.mainEntity.map((item) => '<h3>' + escape(item.name) + '</h3><p>' + escape(item.acceptedAnswer.text) + '</p>').join('') : ''),
  }
}

export function sitemapXml(products: Product[]) {
  const paths = [...Object.keys(staticMeta), ...products.map(productPath)]
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + paths.map((path) => '<url><loc>' + siteUrl + path + '</loc></url>').join('\n') + '\n</urlset>\n'
}
