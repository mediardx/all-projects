import { Link } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Breadcrumb, EditorialImage, Empty, PageHeading, PageTitle } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { officialProductUrl, priceText, productImage, productName, productPath } from '../data/catalog'
import { contact, storeUrl } from '../data/store'
import { useStore } from '../state/store'

export function Saved() {
  const { saved } = useStore()
  return <div className="shell route-shell">
    <PageTitle title="Saved items" /><Breadcrumb items={[{ label: 'Saved items' }]} /><PageHeading title="Saved items" />
    {saved.length ? <div className="product-grid">{saved.map((product) => <ProductCard key={product.id} product={product} heading="h2" />)}</div> :
      <Empty title="Save something soft."><p>Tap the heart on any item to find it here later.</p><Link to="/shop" className="button button-primary">Explore bedding</Link></Empty>}
  </div>
}

export function Bag({ checkout = false }: { checkout?: boolean }) {
  const { bag, count, changeQuantity } = useStore()
  const total = bag.reduce((sum, line) => sum + line.variant.price * line.quantity, 0)
  const draft = 'Hello Sleepino, could you help me order these items?\n\n' + bag.map(({ product, variant, quantity }) =>
    quantity + ' × ' + productName(product) + ' · ' + [product.color, variant.size].filter(Boolean).join(' · ') + '\n' + officialProductUrl(variant.url),
  ).join('\n\n')

  return <div className="shell route-shell bag-page">
    <PageTitle title={checkout ? 'Checkout' : 'Your bag'} />
    <Breadcrumb items={checkout ? [{ label: 'Your bag', to: '/bag' }, { label: 'Checkout' }] : [{ label: 'Your bag' }]} />
    <PageHeading title={checkout ? 'Continue to Sleepino' : 'Your bag'}>{checkout && 'Open each product on the live store to add your selected size and quantity, then check out there.'}</PageHeading>
    {bag.length === 0 ? <Empty title="Your bag is empty."><ShoppingBag aria-hidden="true" size={29} /><p>Give your bed something to look forward to.</p><Link to="/shop" className="button button-primary">Shop bedding</Link></Empty> :
      <div className="bag-layout">
        <ul className="bag-items">
          {bag.map(({ product, variant, quantity }) => <li className="bag-item" key={variant.id}>
            <Link className="bag-photo" to={productPath(product)} aria-label={productName(product)}><EditorialImage asset={productImage(product)} alt="" sizes="96px" /></Link>
            <div className="bag-item-main">
              <h2><Link to={productPath(product)}>{productName(product)}</Link></h2>
              <p>{[product.color, variant.size].filter(Boolean).join(' · ')}</p>
              {checkout ? <p>Quantity {quantity}</p> : <div className="bag-item-controls">
                <div className="quantity">
                  <button type="button" aria-label={'Decrease quantity of ' + productName(product)} onClick={() => changeQuantity(variant.id, quantity - 1)} disabled={quantity <= 1}><Minus aria-hidden="true" size={14} /></button>
                  <span>{quantity}</span>
                  <button type="button" aria-label={'Increase quantity of ' + productName(product)} onClick={() => changeQuantity(variant.id, quantity + 1)} disabled={quantity >= 99}><Plus aria-hidden="true" size={14} /></button>
                </div>
                <button type="button" className="icon-button" aria-label={'Remove ' + productName(product)} onClick={() => changeQuantity(variant.id, 0)}><Trash2 aria-hidden="true" size={17} /></button>
              </div>}
            </div>
            <div className="bag-line-price"><strong>{priceText(variant.price * quantity)}</strong>
              {checkout && <a target="_blank" rel="noreferrer" href={officialProductUrl(variant.url)} className="text-link">Open product <span className="sr-only">in a new tab</span></a>}
            </div>
          </li>)}
        </ul>
        <aside className="order-summary"><h2>{checkout ? 'Ordering online' : 'Order summary'}</h2>
          <p className="subtotal"><span>Estimated subtotal ({count} {count === 1 ? 'item' : 'items'})</span><strong>{priceText(total)}</strong></p>
          <p>Sleepino confirms pricing, delivery and available offers at checkout.</p>
          {checkout ? <>
            <a className="button button-primary" href={storeUrl + '/bag'} target="_blank" rel="noreferrer">Open Sleepino bag <span className="sr-only">in a new tab</span></a>
            <a className="button button-outline" href={contact.whatsapp + '?text=' + encodeURIComponent(draft)}>Ask about this bag on WhatsApp</a>
          </> : <Link to="/checkout" className="button button-primary">Continue to checkout</Link>}
          <Link to={checkout ? '/bag' : '/shop'} className="text-link">{checkout ? 'Edit your bag' : 'Continue shopping'}</Link>
        </aside>
      </div>}
  </div>
}

export function Orders() {
  return <div className="shell route-shell">
    <PageTitle title="My orders" /><Breadcrumb items={[{ label: 'My orders' }]} /><PageHeading title="My orders" />
    <Empty title="Find past and current orders."><p>Sign in to Sleepino with the phone number you used at checkout to view your orders and delivery updates.</p><a className="button button-primary" href={storeUrl + '/orders'}>Open orders on Sleepino</a><Link className="text-link" to="/contact">Get order support</Link></Empty>
  </div>
}
