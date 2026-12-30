import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { priceText, productPath, type Product } from '../../data/catalog'
import { productSeo } from '../../data/seo'
import { family } from '../../data/homeCatalog'
import { bestSellerIds } from '../../data/store'
import { useHomeCatalog } from '../../data/useCatalog'
import { useStore } from '../../state/store'
import { CatalogNotice } from '../ui'
import { hoverImage, ProductPhoto } from '../ProductPhoto'
import '../../styles/bestsellers.css'

const swatches: [RegExp, string][] = [
  [/navy/i, '#1f2a52'], [/medium blue/i, '#27489b'], [/sky|light blue/i, '#a9d2ee'], [/teal/i, '#14646b'], [/aqua/i, '#6cc7c4'],
  [/emerald/i, '#0f6b4f'], [/sage|olive/i, '#8a9a6b'], [/parrot|lime|green/i, '#6fae3c'], [/burgundy|wine/i, '#6d1f33'],
  [/hot pink/i, '#d93a7c'], [/pink|blush/i, '#f2b8c6'], [/plum|purple/i, '#63305e'], [/lav|lil/i, '#c3b1e1'],
  [/chocolate|brown/i, '#4b2a1e'], [/copper/i, '#a9623a'], [/orange|peach/i, '#e98a4b'], [/gold|yellow/i, '#d9b441'],
  [/ivory|cream|vanilla/i, '#f3ead2'], [/beige|sand/i, '#d6c2a1'], [/dark grey|smok|coin/i, '#55585c'], [/silver|grey/i, '#b8bcc2'],
  [/black/i, '#1d1b1b'], [/white/i, '#ffffff'],
]
const swatch = (color: string) => swatches.find(([pattern]) => pattern.test(color))?.[1] ?? '#dfd3c9'

function Card({ product, colours, stale }: { product: Product; colours: Product[]; stale: boolean }) {
  const { add } = useStore()
  const [shown, setShown] = useState(product)
  const variant = shown.variants.find((item) => item.available && item.price === shown.price) ?? shown.variants.find((item) => item.available)
  const name = productSeo(shown).title.replace(/(\s+and)?[\s&,|-]*$/i, '')
  const [peek, setPeek] = useState(false)
  const second = hoverImage(shown)
  const off = shown.compareAt > shown.price ? Math.round((1 - shown.price / shown.compareAt) * 100) : 0
  return <li className="best-card">
    <div className="best-media" onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPeek(true) }}>
      <Link to={productPath(shown)} aria-label={name}><ProductPhoto product={shown} />
        {peek && second && <span className="best-second"><ProductPhoto product={shown} src={second} eager /></span>}
      </Link>
      <span className="best-badge">Bestseller</span>
      {variant && <button type="button" className="best-add" disabled={stale} aria-label={'Add ' + name + ', ' + variant.size + ', to bag'} onClick={() => { if (!stale) add(shown, variant, 1) }}><Plus size={16} aria-hidden="true" /> Quick add</button>}
    </div>
    <h3><Link to={productPath(shown)}>{name}</Link></h3>
    <p className="price"><span>{priceText(shown.price)}</span>{shown.compareAt > shown.price && <del>MRP {priceText(shown.compareAt)}</del>}{off > 0 && <em>{off}% off</em>}</p>
    {variant && <p className="muted small">{variant.size}</p>}
    {colours.length > 1 && <div className="swatches" role="group" aria-label="Colours">
      {colours.slice(0, 5).map((item) => <button key={item.id} type="button" title={item.color} aria-label={item.color} aria-pressed={item.id === shown.id}
        style={{ background: swatch(item.color) }} onClick={() => setShown(item)} />)}
      {colours.length > 5 && <Link to={productPath(product)}>+{colours.length - 5}</Link>}
    </div>}
  </li>
}

export function Bestsellers() {
  const catalog = useHomeCatalog()
  const track = useRef<HTMLUListElement>(null)
  if (catalog.status !== 'ready') return null
  const { products, spotlight } = catalog.data
  const items = (bestSellerIds.length ? bestSellerIds : spotlight).flatMap((id) => products.filter((product) => product.id === id))
  if (!items.length) return null
  const scroll = (direction: number) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' })

  return <section className="best section-space" aria-labelledby="best-title">
    <div className="shell">
      <header>
        <div><p className="eyebrow">Loved at home</p><h2 id="best-title">Bestsellers</h2><p>Favourites from the Sleepino collection.</p></div>
        <div className="best-controls">
          <Link to="/shop">View all <ArrowRight size={16} aria-hidden="true" /></Link>
          <button type="button" className="best-arrow" aria-label="Previous products" onClick={() => scroll(-1)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="best-arrow" aria-label="Next products" onClick={() => scroll(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
      </header>
      {catalog.data.availabilitySource && <CatalogNotice retry={catalog.retry} />}
      <div className="best-frame">
        <ul className="best-track" ref={track}>{items.map((product) => {
          const colours = [...new Map(products.filter((other) => other.color && family(other) === family(product)).map((other) => [other.color, other])).values()]
          return <Card key={product.id} product={product} stale={Boolean(catalog.data.availabilitySource)} colours={[product, ...colours.filter((other) => other.color !== product.color)]} />
        })}</ul>
      </div>
    </div>
  </section>
}
