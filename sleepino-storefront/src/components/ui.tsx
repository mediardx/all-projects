import type { PointerEvent } from 'react'
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { homeTitle, routeSchema, staticMeta } from '../data/pageMeta'
import { siteUrl } from '../data/seo'

export function Wordmark() {
  return <Link to="/" className="wordmark" aria-label="Sleepino home"><span>Sleepino<span className="wordmark-dot">.</span></span></Link>
}

export function EditorialImage({ asset, alt, sizes = '(max-width: 600px) 48vw, 25vw', className, eager = false }: {
  asset: string
  alt: string
  sizes?: string
  className?: string
  eager?: boolean
}) {
  const src = import.meta.env.BASE_URL + 'images/' + asset
  return <img className={className} src={src + '-560.webp'} srcSet={src + '-320.webp 320w, ' + src + '-560.webp 560w, ' + src + '-840.webp 840w'} sizes={sizes} alt={alt} width="560" height="700" loading={eager ? 'eager' : 'lazy'} decoding="async" />
}

export function Breadcrumb({ items }: { items: Array<{ label: string; to?: string }> }) {
  return <nav aria-label="Breadcrumb" className="breadcrumbs">
    <Link to="/">Home</Link>
    {items.map((item) => <span key={item.label}><ChevronRight size={13} aria-hidden="true" />{item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}</span>)}
  </nav>
}

export function PageTitle({ title, description, path, jsonLd, noindex: hidden }: { noindex?: boolean; title: string; description?: string; path?: string; jsonLd?: object | object[] }) {
  const location = useLocation()
  const route = path ?? location.pathname
  const page = staticMeta[route]
  const heading = !title ? homeTitle : (page?.title ?? title) + ' | Sleepino'
  const summary = page?.description ?? description ?? staticMeta['/'].description
  const canonical = siteUrl + route
  const noindex = hidden ?? (!page && !route.startsWith('/product/'))
  const schema = jsonLd ? [jsonLd].flat() : routeSchema(route)
  const structuredData = JSON.stringify(schema)

  useEffect(() => {
    // Replace whatever the Worker rendered for the first page load.
    document.head.querySelectorAll('[data-ssr]').forEach((node) => node.remove())
    document.title = heading
    const set = (selector: string, value: string) => document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', value)
    set('meta[name="description"]', summary)
    set('meta[property="og:title"]', heading)
    set('meta[property="og:description"]', summary)
    set('meta[property="og:url"]', canonical)
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1'
    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = canonical
    const scripts = (JSON.parse(structuredData) as object[]).map((item) => {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(item)
      return script
    })
    const added = [robots, link, ...scripts]
    document.head.append(...added)
    return () => added.forEach((node) => node.remove())
  }, [heading, summary, canonical, noindex, structuredData])
  return null
}

// One photo per page; checkout and admin pages stay plain so nothing distracts.
// Each collection gets its own photo, layout and line: full, side, arches or panel.
const banners: [RegExp, string, string, string?][] = [
  [/satin-pillow/, 'satin-white', 'side', 'A smooth face for hair and skin.'],
  [/satin-fitted/, 'satin-grey', 'side', 'A satin shine that stays tucked in.'],
  [/mattress-toppers/, 'comforters', 'panel', 'A soft extra layer over your mattress.'],
  [/satin/, 'satin-white', 'panel', 'Smooth to touch, lovely in morning light.'],
  [/printed-fitted/, 'fitted', 'arches', 'Pattern on top, snug corners below.'],
  [/cotton-fitted/, 'fitted', 'panel', 'Breathable cotton that holds its place.'],
  [/fitted/, 'fitted', 'side'], [/comforters-[456]00/, 'comforters', 'panel', 'Heavier layers for colder nights.'],
  [/comforter|dohar/, 'comforters', 'full'], [/body-pillow/, 'pillows', 'panel', 'A full-length hug for side sleepers.'],
  [/pillow/, 'pillows', 'arches'], [/skirt/, 'skirts', 'side'], [/shop\/(more|curtain|duvet)/, 'more', 'arches'],
  [/cotton-sheets/, 'sheets', 'side', 'Crisp, breathable and easy to live with.'],
  [/microfiber-sheets/, 'sheets', 'panel', 'Soft, light and simple to wash.'],
  [/round-elastic/, 'fitted', 'panel', 'Made for round beds, with elastic all around.'],
  [/printed-sheets/, 'sheets', 'side', 'Colour and pattern to wake up the room.'],
  [/sheet/, 'sheets', 'arches'], [/^\/collections/, 'hero', 'arches'], [/^\/(shop|search|featured)/, 'hero', 'full'],
  [/^\/(reviews|saved|about)/, 'story', 'full'], [/^\/bag/, 'comforters', 'full'], [/^\/orders/, 'hero', 'side'],
  [/^\/(contact|.*policy|terms)/, 'story', 'side'],
]
// The two extra pictures used by the arches layout.
const companions: Record<string, [string, string]> = {
  sheets: ['satin-white', 'story'], fitted: ['satin-grey', 'sheets'], pillows: ['satin-white', 'sheets'],
  skirts: ['fitted', 'satin-white'], more: ['pillows', 'skirts'], hero: ['fitted', 'pillows'],
}

// Leans the banner towards the mouse. Touch screens and reduced-motion users keep it flat.
function tilt(event: PointerEvent<HTMLElement>) {
  const card = event.currentTarget
  if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = card.getBoundingClientRect()
  card.style.setProperty('--x', String((event.clientX - box.left) / box.width - .5))
  card.style.setProperty('--y', String((event.clientY - box.top) / box.height - .5))
}
function level(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty('--x')
  event.currentTarget.style.removeProperty('--y')
}

export function PageHeading({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  const { pathname } = useLocation()
  const [, photo, layout, line] = banners.find(([pattern]) => pattern.test(pathname)) ?? []
  const images = import.meta.env.BASE_URL + 'images/'
  const file = (name: string) => images + name + (name === 'hero' ? '-960.webp' : '-840.webp')
  return <header className={photo ? 'page-heading page-hero hero-' + layout : 'page-heading'} onPointerMove={photo ? tilt : undefined} onPointerLeave={photo ? level : undefined}>
    <div className="page-hero-copy">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {(line || children) && <div className="page-lead">{line ?? children}</div>}
    </div>
    {photo && (layout === 'arches'
      ? <div className="page-hero-arches">{[companions[photo]?.[0] ?? photo, photo, companions[photo]?.[1] ?? photo].map((name, i) => <img key={i} src={file(name)} alt="" />)}</div>
      : <img src={file(photo)} alt="" width="840" height="560" fetchPriority="high" />)}
  </header>
}

export function Loading({ message = 'Loading the store…' }: { message?: string }) {
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" />{message}</div>
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <section className="empty-state"><h2>{title}</h2><div>{children}</div></section>
}

export function CatalogError({ retry }: { retry: () => void }) {
  return <Empty title="The catalog is temporarily unavailable.">
    <button type="button" className="button button-primary" onClick={retry}>Try again</button>{' '}
    <Link className="text-link" to="/contact">Contact support</Link>
  </Empty>
}

export function CatalogNotice({ retry }: { retry: () => void }) {
  return <div className="catalog-notice" role="status">
    <span>Showing a saved catalog while live availability is reconnecting. Prices and stock need confirmation.</span>
    <button type="button" className="text-link" onClick={retry}>Refresh availability</button>
  </div>
}
