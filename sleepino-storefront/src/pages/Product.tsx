import { Heart, Minus, Plus, Truck, MessageCircle, ZoomIn } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Dialog } from '../components/Dialog'
import { Breadcrumb, CatalogError, EditorialImage, Empty, Loading, PageTitle } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { categories, shopPath } from '../data/collections'
import { officialProductUrl, priceText, productImage, productName, productPath, type Product } from '../data/catalog'
import { contact } from '../data/store'
import { useCatalog } from '../data/useCatalog'
import { useStore } from '../state/store'

function ProductDetails({ product, otherProducts, sku }: { product: Product; otherProducts: Product[]; sku?: string }) {
  const category = categories.find((item) => item.id === product.category)
  const matchedSku = product.variants.find((item) => item.id === (sku ?? product.url.split('/').at(-1)))
  const [selection, setSelection] = useState(matchedSku?.id ?? product.variants.find((item) => item.available)?.id ?? product.variants[0]?.id)
  const [quantity, setQuantity] = useState(1)
  const [gallery, setGallery] = useState(false)
  const variant = product.variants.find((item) => item.id === selection)
  const { add, saved, toggleSaved } = useStore()
  const selectedPrice = variant?.price ?? product.price
  const compareAt = variant?.compareAt ?? product.compareAt
  const name = productName(product)
  const isSaved = saved.some((item) => item.id === product.id)
  const liveUrl = officialProductUrl(variant?.url ?? product.url)
  const related = otherProducts.filter((item) => item.id !== product.id && item.category === product.category)
  const similar = related.filter((item) => item.material === product.material)
  const alternatives = [...new Map(similar.filter((item) => item.color && item.color !== product.color && item.collections.some((id) => product.collections.includes(id)))
    .map((item) => [item.color, item])).values()].slice(0, 5)
  const relatedItems = [...new Map([...similar, ...related].map((item) => [item.id, item])).values()].slice(0, 4)

  return <div className="shell route-shell">
    <PageTitle title={name} description={product.title} />
    <Breadcrumb items={[{ label: 'Shop', to: '/shop' }, ...(category ? [{ label: category.name, to: shopPath(category.id) }] : []), { label: name }]} />
    <div className="product-detail">
      <figure>
        <button className="detail-photo" type="button" aria-label="Enlarge editorial image" onClick={(event) => { event.currentTarget.focus(); setGallery(true) }}>
          <EditorialImage asset={productImage(product)} alt="" sizes="(max-width: 760px) 92vw, 49vw" eager />
          <span className="icon-button zoom-button"><ZoomIn aria-hidden="true" size={22} /></span>
        </button>
        <figcaption className="image-note">Editorial illustration. <a href={liveUrl} className="text-link">View official product photos</a></figcaption>
      </figure>

      <div className="product-detail-info">
        <p className="eyebrow">{category?.name ?? 'Sleepino bedding'}</p>
        <h1>{name}</h1>
        <p className="detail-price price"><span>{priceText(selectedPrice)}</span>{compareAt > selectedPrice && <del>{priceText(compareAt)}</del>}</p>
        <p className="muted small">Confirm current pricing, offers and stock on Sleepino.</p>
        {product.color && <p className="detail-color"><strong>Colour</strong> {product.color}</p>}
        {alternatives.length > 0 && <div className="color-options"><p>Explore other {product.material.toLowerCase()} colours</p><div className="chip-list">{alternatives.map((item) =>
          <Link className="chip" key={item.id} to={productPath(item)}>{item.color}</Link>,
        )}</div></div>}
        {product.variants.length > 0 && <fieldset className="variant-picker">
          <legend>Size or set</legend>
          <div className="chip-list">
            {product.variants.map((item) => <label className="variant" key={item.id}>
              <input type="radio" name="size" value={item.id} checked={selection === item.id} onChange={() => setSelection(item.id)} disabled={!item.available && selection !== item.id} />
              <span>{item.size}{!item.available && ' · unavailable'}</span>
            </label>)}
          </div>
        </fieldset>}
        <div className="purchase-controls">
          <div className="quantity" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(quantity - 1)} disabled={quantity === 1}><Minus size={16} aria-hidden="true" /></button>
            <span aria-live="polite">{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(quantity + 1)} disabled={quantity === 99}><Plus size={16} aria-hidden="true" /></button>
          </div>
          <button className="button button-primary" type="button" disabled={!variant?.available} onClick={() => { if (variant) add(product, variant, quantity) }}>{variant?.available ? 'Add to bag' : 'Unavailable'}</button>
          <button type="button" className="icon-button detail-save" aria-pressed={isSaved} aria-label={isSaved ? 'Remove from saved items' : 'Save this product'} onClick={() => toggleSaved(product)}><Heart size={22} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} /></button>
        </div>
        <a href={liveUrl} className="button button-outline buy-link">Buy on Sleepino</a>
        <div className="product-guidance">
          <Link to="/shipping-policy"><Truck size={19} aria-hidden="true" /> Delivery across India</Link>
          <a href={contact.whatsapp + '?text=' + encodeURIComponent('Hello Sleepino, could you help me with this product? ' + liveUrl)}><MessageCircle size={19} aria-hidden="true" /> Ask Sleepino about this item</a>
        </div>
        <div className="detail-accordions">
          <details open><summary>Product information</summary><p>{product.title}</p><dl>
            <dt>Brand</dt><dd>Sleepino</dd>
            {product.material && <><dt>Material</dt><dd>{product.material}</dd></>}
            {variant && <><dt>Selected size or set</dt><dd>{variant.size}</dd></>}
            {Object.entries(product.facts ?? {}).filter(([key]) => !['Brand', 'Material'].includes(key)).map(([key, value]) => <div key={key} className="fact-row"><dt>{key}</dt><dd>{value}</dd></div>)}
          </dl></details>
          <details><summary>Delivery and returns</summary><p>Delivery estimates and return eligibility vary by item and location. Confirm both on the official listing before placing an order.</p><Link className="text-link" to="/return-policy">Read the return policy</Link></details>
          <details><summary>Product reviews</summary><p>Read customer feedback and any ratings available for your selected item on Sleepino.</p><a href={liveUrl} className="text-link">See the live product listing</a></details>
        </div>
      </div>
    </div>
    {relatedItems.length > 0 && <section className="related-products section-space" aria-labelledby="related-title">
      <div className="section-heading"><h2 id="related-title">More to explore.</h2>{category && <Link className="text-link" to={shopPath(category.id)}>Shop {category.name.toLowerCase()}</Link>}</div>
      <div className="product-grid">{relatedItems.map((item) => <ProductCard key={item.id} product={item} />)}</div>
    </section>}
    {gallery && <Dialog title="Editorial image" onClose={() => setGallery(false)}><div className="gallery-image"><EditorialImage asset={productImage(product)} alt={'Editorial bedding image for ' + name} sizes="550px" eager /></div></Dialog>}
  </div>
}

export default function ProductPage() {
  const { id, sku } = useParams()
  const catalog = useCatalog()
  if (catalog.status === 'loading') return <Loading message="Loading product details…" />
  if (catalog.status === 'error') return <CatalogError retry={catalog.retry} />
  const found = catalog.data.products.find((item) => item.id === id)
  if (!found) return <div className="shell route-shell"><PageTitle title="Product unavailable" /><Empty title="We couldn't find that item."><Link className="button button-primary" to="/shop">Back to bedding</Link></Empty></div>
  return <ProductDetails key={found.id + (sku ?? '')} product={found} otherProducts={catalog.data.products} sku={sku} />
}
