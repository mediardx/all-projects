import { useState } from 'react'
import { ArrowRight, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { type Product, priceText, productName, productPath } from '../data/catalog'
import { useStore } from '../state/store'
import { hoverImage, ProductPhoto } from './ProductPhoto'
import '../styles/product-card.css'

export function ProductCard({ product, heading: Heading = 'h3' }: {
  product: Pick<Product, 'id' | 'title' | 'category' | 'color' | 'price' | 'compareAt' | 'url' | 'material' | 'images' | 'sku'>
  heading?: 'h2' | 'h3'
}) {
  const { saved, toggleSaved } = useStore()
  const name = productName(product)
  const isSaved = saved.some((item) => item.id === product.id)
  const href = productPath(product)
  // The second photo is only downloaded once the shopper shows interest in this card.
  const [peek, setPeek] = useState(false)
  const second = hoverImage(product)

  return <article className="product-card">
    <div className="product-media" onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPeek(true) }}>
      <Link to={href} aria-label={name + (product.color ? ' in ' + product.color : '')}><ProductPhoto product={product} />
        {peek && second && <span className="product-second"><ProductPhoto product={product} src={second} eager /></span>}
        <span className="product-view" aria-hidden="true">View product <ArrowRight size={15} /></span>
      </Link>
      <button type="button" className="icon-button save-button" aria-label={isSaved ? 'Remove ' + name + ' from saved items' : 'Save ' + name} aria-pressed={isSaved} onClick={() => toggleSaved(product)}><Heart size={18} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
    </div>
    <p className="product-label">{[product.color, product.material].filter(Boolean).join(' · ') || 'Sleepino bedding'}</p>
    <Heading><Link to={href}>{name}</Link></Heading>
    <p className="price"><span>{priceText(product.price)}</span>{product.compareAt > product.price && <del>{priceText(product.compareAt)}</del>}</p>
  </article>
}
