import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, X } from 'lucide-react'
import { priceText, productName, productPath, type Product } from '../../data/catalog'
import { productSeo } from '../../data/seo'
import { contact, marketplaces } from '../../data/store'
import { look } from '../../data/homeCatalog'
import { useHomeCatalog } from '../../data/useCatalog'
import { useStore } from '../../state/store'
import { CatalogNotice } from '../ui'
import '../../styles/shop-the-look.css'
import '../../styles/marketplace-ticker.css'

const defaultVariant = (product: Product) => product.variants.find((item) => item.available && item.price === product.price)
  ?? product.variants.find((item) => item.available)

function SpotCard({ product, x, y, onClose, stale }: { product: Product; x: number; y: number; onClose: () => void; stale: boolean }) {
  const { add } = useStore()
  const [variantId, setVariantId] = useState(defaultVariant(product)!.id)
  const variant = product.variants.find((item) => item.id === variantId) ?? defaultVariant(product)!
  const title = productSeo(product).title || productName(product)

  // The card opens above its hotspot and leans inwards so it stays inside the photo.
  return <div className="look-card" role="dialog" aria-label={title} style={{ left: x + '%', bottom: 'calc(' + (100 - y) + '% + 28px)', translate: -x + '% 0' }}>
    <button type="button" className="look-close" aria-label="Close" onClick={onClose}><X size={16} aria-hidden="true" /></button>
    <Link className="look-card-photo" to={productPath(product)} tabIndex={-1}>{product.images?.[0] && <img src={product.images[0]} alt="" />}</Link>
    <div>
      <Link className="look-card-title" to={productPath(product)}>{title}</Link>
      <p className="price"><span>{priceText(variant.price)}</span>{product.compareAt > variant.price && <del>{priceText(product.compareAt)}</del>}</p>
      <select aria-label="Size" value={variant.id} onChange={(event) => setVariantId(event.target.value)}>
        {product.variants.filter((item) => item.available).map((item) => <option key={item.id} value={item.id}>{[item.size, item.color].filter(Boolean).join(' · ')}</option>)}
      </select>
      <button type="button" className="button button-primary" disabled={stale} onClick={() => { if (!stale) { add(product, variant, 1); onClose() } }}>Add to bag</button>
    </div>
  </div>
}

export function ShopTheLook() {
  const catalog = useHomeCatalog()
  const { add } = useStore()
  const [active, setActive] = useState<string>()
  useEffect(() => {
    if (!active) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setActive(undefined) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [active])
  const products = catalog.status === 'ready' ? catalog.data.products : []
  const items = look.flatMap((spot) => {
    const product = products.find((item) => item.id === spot.id)
    return product && defaultVariant(product) ? [{ ...spot, product }] : []
  })
  if (!items.length) return null
  const images = import.meta.env.BASE_URL + 'images/'
  const open = items.find((item) => item.id === active)

  return <section className="shell section-space" aria-labelledby="look-title">
    <div className="section-heading"><div><p className="eyebrow">Shop the look</p><h2 id="look-title">The whole bed, in one go.</h2></div></div>
    {catalog.status === 'ready' && catalog.data.availabilitySource && <CatalogNotice retry={catalog.retry} />}
    <div className="look">
      <div className="look-photo">
        <div className="look-frame">
        <img src={images + 'hero-1440.webp'} alt="Bed styled with a wine cover and ivory sheet" width="1440" height="960" loading="lazy" />
        {items.map((item, index) => <button key={item.id} type="button" className="look-spot" style={{ left: item.x + '%', top: item.y + '%' }}
          aria-expanded={active === item.id} aria-label={'Show ' + productSeo(item.product).title} onClick={() => setActive(item.id)}
          onMouseEnter={() => setActive(item.id)}>{index + 1}</button>)}
        </div>
        {open && <SpotCard key={open.id} product={open.product} x={open.x} y={open.y} stale={catalog.status === 'ready' && Boolean(catalog.data.availabilitySource)} onClose={() => setActive(undefined)} />}
      </div>
      <div className="look-list">
        <ol>{items.map((item, index) => <li key={item.id} data-active={active === item.id || undefined}>
          <span className="look-number">{index + 1}</span>
          {item.product.images?.[0] && <img src={item.product.images[0]} alt="" loading="lazy" />}
          <Link to={productPath(item.product)}>{productSeo(item.product).title || productName(item.product)}<strong>{priceText(defaultVariant(item.product)!.price)}</strong></Link>
        </li>)}</ol>
        <p className="muted small">Styled photo. Colours and sizes are on each product page.</p>
        <button type="button" className="button button-primary" disabled={catalog.status === 'ready' && Boolean(catalog.data.availabilitySource)} onClick={() => items.forEach((item) => add(item.product, defaultVariant(item.product)!, 1))}>
          <ShoppingBag size={18} aria-hidden="true" /> Add all to bag
        </button>
      </div>
    </div>
  </section>
}

export function MarketplaceTicker() {
  const links = [...marketplaces, { name: 'Instagram', url: contact.instagram }, { name: 'WhatsApp', url: contact.whatsapp }]
  // The list is repeated so the strip loops without a gap; only the first copy is read out.
  return <aside className="ticker section-space" aria-label="Find Sleepino on">
    <div className="ticker-track">
      {[0, 1].map((copy) => <div className="ticker-group" key={copy} aria-hidden={copy === 1}>
        {[...links, ...links].map((link, index) => <a key={index} href={link.url} target="_blank" rel="noreferrer" tabIndex={copy || index >= links.length ? -1 : undefined}>
          <span>Find us on</span> {link.name}
        </a>)}
      </div>)}
    </div>
  </aside>
}
