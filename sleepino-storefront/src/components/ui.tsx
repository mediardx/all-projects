import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { homeTitle, siteUrl } from '../data/site'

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
  const schemaInput = JSON.stringify(jsonLd)
  useEffect(() => {
    let active = true
    let idle: number | undefined
    let timer: number | undefined
    const apply = async () => {
      const { staticMeta, routeSchema } = await import('../data/pageMeta')
      if (!active) return
      const page = staticMeta[route]
      const heading = !title ? homeTitle : (page?.title ?? title) + ' | Sleepino'
      const summary = page?.description ?? description ?? staticMeta['/'].description
      const canonical = siteUrl + route
      const noindex = hidden ?? (!page && !route.startsWith('/product/'))
      const schema = schemaInput ? [JSON.parse(schemaInput)].flat() : routeSchema(route)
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
      const scripts = schema.map((item: object) => {
        const script = document.createElement('script')
        script.type = 'application/ld+json'
        script.textContent = JSON.stringify(item)
        return script
      })
      added = [robots, link, ...scripts]
      document.head.append(...added)
    }
    let added: HTMLElement[] = []
    // The edge already supplies the first page's metadata. Defer client-only SEO work on home.
    if (route === '/' && 'requestIdleCallback' in window) idle = window.requestIdleCallback(() => { void apply().catch(() => {}) }, { timeout: 2500 })
    else timer = window.setTimeout(() => { void apply().catch(() => {}) }, 0)
    return () => {
      active = false
      if (idle !== undefined) window.cancelIdleCallback(idle)
      if (timer !== undefined) window.clearTimeout(timer)
      added.forEach((node) => node.remove())
    }
  }, [route, title, description, hidden, schemaInput])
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

export function PageHeading({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  const { pathname } = useLocation()
  const [, photo, layout, line] = banners.find(([pattern]) => pattern.test(pathname)) ?? []
  const images = import.meta.env.BASE_URL + 'images/'
  const file = (name: string) => images + name + (name === 'hero' ? '-960.webp' : '-840.webp')
  const sources = (name: string) => name === 'hero'
    ? images + 'hero-640.webp 640w, ' + images + 'hero-960.webp 960w, ' + images + 'hero-1440.webp 1440w'
    : images + name + '-320.webp 320w, ' + images + name + '-560.webp 560w, ' + images + name + '-840.webp 840w'
  return <header className={photo ? 'page-heading page-hero hero-' + layout : 'page-heading'}>
    <div className="page-hero-copy">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {(line || children) && <div className="page-lead">{line ?? children}</div>}
    </div>
    {photo && (layout === 'arches'
      ? <div className="page-hero-arches">{[companions[photo]?.[0] ?? photo, photo, companions[photo]?.[1] ?? photo].map((name, i) => <img key={i} src={file(name)} srcSet={sources(name)} sizes="(max-width: 760px) 28vw, 20vw" alt="" width="560" height="700" />)}</div>
      : <img src={file(photo)} srcSet={sources(photo)} sizes="(max-width: 760px) 92vw, 48vw" alt="" width="840" height="560" fetchPriority="high" />)}
  </header>
}

export function Loading({ message = 'Loading the store…' }: { message?: string }) {
  return <div className="loading" role="status">
    <div className="loading-label"><span className="spinner" aria-hidden="true" />{message}</div>
    <div className="loading-skeleton" aria-hidden="true"><i /><i /><i /></div>
  </div>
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
