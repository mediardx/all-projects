import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, MoonStar } from 'lucide-react'

export function Wordmark() {
  return <Link to="/" className="wordmark" aria-label="Sleepino home"><MoonStar aria-hidden="true" /><span>sleepino<span className="wordmark-dot">.</span></span></Link>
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

export function PageTitle({ title, description }: { title: string; description?: string }) {
  useEffect(() => {
    document.title = title ? title + ' | Sleepino' : 'Sleepino | Good nights. Softer mornings.'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (meta) meta.content = description ?? 'Explore Sleepino bedding, from everyday cotton to silky satin and cosy comforters.'
  }, [title, description])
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
    <a className="text-link" href="https://sleepino.in/">Visit Sleepino</a>
  </Empty>
}
