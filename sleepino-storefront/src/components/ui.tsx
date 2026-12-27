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

export function PageTitle({ title, description, path, jsonLd }: { title: string; description?: string; path?: string; jsonLd?: object | object[] }) {
  const location = useLocation()
  const route = path ?? location.pathname
  const page = staticMeta[route]
  const heading = !title ? homeTitle : (page?.title ?? title) + ' | Sleepino'
  const summary = page?.description ?? description ?? staticMeta['/'].description
  const canonical = siteUrl + route
  const noindex = !page && !route.startsWith('/product/')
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

export function PageHeading({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  return <header className="page-heading">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1>{title}</h1>
    {children && <div className="page-lead">{children}</div>}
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
