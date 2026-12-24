import { Link } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Breadcrumb, Empty, PageHeading, PageTitle } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { ProductPhoto } from '../components/ProductPhoto'
import { priceText, productName, productPath, variantLimit } from '../data/catalog'
import { useStore } from '../state/store'

export function Saved() {
  const { saved } = useStore()
  return <div className="shell route-shell">
    <PageTitle title="Saved items" /><Breadcrumb items={[{ label: 'Saved items' }]} /><PageHeading title="Saved items" />
    {saved.length ? <div className="product-grid">{saved.map((product) => <ProductCard key={product.id} product={product} heading="h2" />)}</div> :
      <Empty title="Save something soft."><p>Tap the heart on any item to find it here later.</p><Link to="/shop" className="button button-primary">Explore bedding</Link></Empty>}
  </div>
}

export function Bag() {
  const { bag, count, changeQuantity } = useStore()
  const total = bag.reduce((sum, line) => sum + line.variant.price * line.quantity, 0)
  return <div className="shell route-shell bag-page">
    <PageTitle title="Your bag" /><Breadcrumb items={[{ label: 'Your bag' }]} /><PageHeading title="Your bag" />
    {bag.length === 0 ? <Empty title="Your bag is empty."><ShoppingBag aria-hidden="true" size={29} /><p>Give your bed something to look forward to.</p><Link to="/shop" className="button button-primary">Shop bedding</Link></Empty> :
      <div className="bag-layout">
        <ul className="bag-items">{bag.map(({ product, variant, quantity }) => <li className="bag-item" key={product.id + ':' + variant.id}>
          <Link className="bag-photo" to={productPath(product)} aria-label={productName(product)}><ProductPhoto product={product} src={variant.image} sizes="96px" /></Link>
          <div className="bag-item-main"><h2><Link to={productPath(product)}>{productName(product)}</Link></h2>
            <p>{[variant.color || product.color, variant.size].filter(Boolean).join(' · ')}</p>
            <div className="bag-item-controls"><div className="quantity">
              <button type="button" aria-label={'Decrease quantity of ' + productName(product)} onClick={() => changeQuantity(variant.id, quantity - 1)} disabled={quantity <= 1}><Minus aria-hidden="true" size={14} /></button>
              <span>{quantity}</span>
              <button type="button" aria-label={'Increase quantity of ' + productName(product)} onClick={() => changeQuantity(variant.id, quantity + 1)} disabled={quantity >= variantLimit(variant)}><Plus aria-hidden="true" size={14} /></button>
            </div><button type="button" className="icon-button" aria-label={'Remove ' + productName(product)} onClick={() => changeQuantity(variant.id, 0)}><Trash2 aria-hidden="true" size={17} /></button></div>
          </div><div className="bag-line-price"><strong>{priceText(variant.price * quantity)}</strong></div>
        </li>)}</ul>
        <aside className="order-summary"><h2>Order summary</h2>
          <p className="subtotal"><span>Subtotal ({count} {count === 1 ? 'item' : 'items'})</span><strong>{priceText(total)}</strong></p>
          <p>A minimum 10% online deposit is required. Delivery charges are shown at checkout.</p>
          <Link to="/checkout" className="button button-primary">Continue to checkout</Link>
          <Link to="/shop" className="text-link">Continue shopping</Link>
        </aside>
      </div>}
  </div>
}
