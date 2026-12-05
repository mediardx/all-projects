import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { type Product, priceText, productImage, productName, productPath } from '../data/catalog'
import { useStore } from '../state/store'
import { EditorialImage } from './ui'

export function ProductCard({ product, heading: Heading = 'h3' }: {
  product: Pick<Product, 'id' | 'title' | 'category' | 'color' | 'price' | 'compareAt' | 'url' | 'material'>
  heading?: 'h2' | 'h3'
}) {
  const { saved, toggleSaved } = useStore()
  const name = productName(product)
  const isSaved = saved.some((item) => item.id === product.id)
  const href = productPath(product)

  return <article className="product-card">
    <div className="product-media">
      <Link to={href} aria-label={name + (product.color ? ' in ' + product.color : '')}><EditorialImage asset={productImage(product)} alt="" /></Link>
      <button type="button" className="icon-button save-button" aria-label={isSaved ? 'Remove ' + name + ' from saved items' : 'Save ' + name} aria-pressed={isSaved} onClick={() => toggleSaved(product)}><Heart size={18} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
    </div>
    <p className="product-label">{[product.color, product.material].filter(Boolean).join(' · ') || 'Sleepino bedding'}</p>
    <Heading><Link to={href}>{name}</Link></Heading>
    <p className="price"><span>{priceText(product.price)}</span>{product.compareAt > product.price && <del>{priceText(product.compareAt)}</del>}</p>
  </article>
}
