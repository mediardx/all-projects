import { Heart, Minus, Plus, MessageCircle, ShoppingBag, Zap, ZoomIn } from 'lucide-react'
import { useState } from 'react'
import { ProductInfo } from '../components/product/ProductInfo'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BuyBar, BuyPromises, ShareButton, zoom, Urgency } from '../components/product/BuyExtras'
import { Dialog } from '../components/Dialog'
import { Breadcrumb, CatalogError, CatalogNotice, Empty, Loading, PageTitle } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { ProductPhoto } from '../components/ProductPhoto'
import { RelatedReviews } from '../components/product/RelatedReviews'
import { DeliveryCheck, RatingSummary, SleepAdvice } from '../components/product/ProductExtras'
import { categories, shopPath } from '../data/collections'
import { priceText, productName, productPath, variantLimit, type Product } from '../data/catalog'
import { breadcrumbJsonLd, productJsonLd, productSeo } from '../data/seo'
import { contact } from '../data/store'
import { useCatalog } from '../data/useCatalog'
import { ProductReviews } from './Reviews'
import { useStore } from '../state/store'

function ProductDetails({ product, otherProducts, sku, retry }: { product: Product; otherProducts: Product[]; sku?: string; retry?: () => void }) {
  const category = categories.find((item) => item.id === product.category)
  const matchedSku = product.variants.find((item) => item.id === (sku ?? product.url.split('/').at(-1)))
  const defaultVariant = matchedSku ?? product.variants.find((item) => item.available && item.price === product.price)
    ?? product.variants.find((item) => item.available) ?? product.variants[0]
  const [selection, setSelection] = useState(defaultVariant?.id)
  const [photo, setPhoto] = useState<string>()
  const [quantity, setQuantity] = useState(1)
  const [gallery, setGallery] = useState(false)
  const [ratings, setRatings] = useState<number[]>([])
  const variant = product.variants.find((item) => item.id === selection)
  const { add, bag, changeQuantity, saved, toggleSaved } = useStore()
  const navigate = useNavigate()
  const selectedPrice = variant?.price ?? product.price
  const compareAt = variant?.compareAt ?? product.compareAt
  const name = productName(product)
  const seo = productSeo(product)
  const isSaved = saved.some((item) => item.id === product.id)
  const images = [...new Set([variant?.image, ...(product.images ?? [])].filter((image): image is string => !!image))]
  const photoUrl = photo ?? images[0]
  const activeColour = variant?.color || product.color
  // Describes what is pictured, rather than repeating the product title.
  const pictured = [activeColour, product.material.toLowerCase(), category?.name.toLowerCase() ?? 'bedding'].filter(Boolean).join(' ')
  const helpMessage = 'Hello Sleepino, could you help me with ' + name + '? ' + (variant?.sku || product.sku || '')
  const quantityLimit = variant ? variantLimit(variant) : 0
  const related = otherProducts.filter((item) => item.id !== product.id && item.category === product.category)
  const similar = related.filter((item) => item.material === product.material)
  const alternatives = [...new Map(similar.filter((item) => item.color && item.color !== product.color && item.collections.some((id) => product.collections.includes(id)))
    .map((item) => [item.color, item])).values()].slice(0, 5)
  const relatedItems = [...new Map([...similar, ...related].map((item) => [item.id, item])).values()].slice(0, 4)

  return <div className="shell route-shell">
    {retry && <CatalogNotice retry={retry} />}
    <PageTitle title={seo.title} description={seo.metaDescription} path={productPath(product)} jsonLd={[productJsonLd(product, ratings), breadcrumbJsonLd([
      ['Home', '/'], ['Shop', '/shop'], ...(category ? [[category.name, shopPath(category.id)] as [string, string]] : []), [seo.title, productPath(product)],
    ])]} />
    <Breadcrumb items={[{ label: 'Shop', to: '/shop' }, ...(category ? [{ label: category.name, to: shopPath(category.id) }] : []), { label: name }]} />
    <div className="product-detail">
      <figure>
        <div className="product-shots" data-thumbs={images.length > 1 || undefined}>
        {images.length > 1 && <div className="product-thumbnails" role="group" aria-label="Product photos">
          {images.map((image, index) => <button key={image} className="product-thumbnail" type="button" aria-label={'View product photo ' + (index + 1)}
            aria-pressed={photoUrl === image} onClick={() => setPhoto(image)}><ProductPhoto product={product} src={image} alt={pictured + ', view ' + (index + 1) + ' of ' + images.length} /></button>)}
        </div>}
          <div className="product-main-shot">
        <button className="detail-photo" type="button" onPointerMove={zoom} aria-label={photoUrl ? "Enlarge product photo" : "Enlarge editorial image"} onClick={(event) => { event.currentTarget.focus(); setGallery(true) }}>
          <ProductPhoto product={product} src={photoUrl} alt={pictured + ', main product photo'} sizes="(max-width: 760px) 92vw, 49vw" eager />
          <span className="icon-button zoom-button"><ZoomIn aria-hidden="true" size={22} /></span>
        </button>
        {!photoUrl && <figcaption className="image-note">Editorial illustration.</figcaption>}
          </div>
        </div>
        <RelatedReviews productId={product.id} category={product.category} />
      </figure>

      <div className="product-detail-info">
        <p className="eyebrow">{category?.name ?? 'Sleepino bedding'}</p>
        <h1>{name}</h1>
        <RatingSummary productId={product.id} onRatings={setRatings} />
        <p className="detail-price price"><span>{priceText(selectedPrice)}</span>{compareAt > selectedPrice && <del>{priceText(compareAt)}</del>}</p>
        {compareAt > selectedPrice && <p><span className="you-save">You save {priceText(compareAt - selectedPrice)} ({Math.round((1 - selectedPrice / compareAt) * 100)}% off)</span></p>}
        {retry ? <p className="muted small">Live stock confirmation is pending.</p> : product.sku ? <p className="muted small">{variant?.available ? 'In stock' : 'Out of stock'}{variant?.sku && ' · SKU ' + variant.sku}</p> : <p className="muted small">Check availability before ordering.</p>}
        {activeColour && <p className="detail-color"><strong>Colour</strong> {activeColour}</p>}
        {alternatives.length > 0 && <div className="color-options"><p>Explore other {product.material.toLowerCase()} colours</p><div className="chip-list">{alternatives.map((item) =>
          <Link className="chip" key={item.id} to={productPath(item)}>{item.color}</Link>,
        )}</div></div>}
        {product.variants.length > 0 && <fieldset className="variant-picker">
          <legend>{product.variants.some((item) => item.sku && item.color && item.color !== product.color) ? 'Size and colour' : 'Size or set'}</legend>
          <div className="chip-list">
            {product.variants.map((item) => <label className="variant" key={item.id}>
              <input type="radio" name="size" value={item.id} checked={selection === item.id} onChange={() => { setSelection(item.id); setPhoto(undefined); setQuantity(1) }} disabled={!item.available && selection !== item.id} />
              <span>{item.size}{item.sku && item.color && item.color !== product.color && ' · ' + item.color}{!item.available && ' · unavailable'}</span>
            </label>)}
          </div>
        </fieldset>}
        <div className="purchase-controls">
          <span className="qty-label">Quantity</span>
          <div className="quantity" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(quantity - 1)} disabled={quantity === 1}><Minus size={16} aria-hidden="true" /></button>
            <span aria-live="polite">{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(quantity + 1)} disabled={quantity >= quantityLimit}><Plus size={16} aria-hidden="true" /></button>
          </div>
          <button type="button" className="detail-save" aria-pressed={isSaved} aria-label={isSaved ? 'Remove from saved items' : 'Save this product'} onClick={() => toggleSaved(product)}><Heart size={22} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? 'Saved' : 'Save for later'}</button>
        </div>
        {!retry && variant?.available && <Urgency stock={variant.stock} />}
        <div className="buy-actions">
          <button className="button cta-bag" type="button" disabled={Boolean(retry) || !variant?.available} onClick={() => { if (variant && !retry) add(product, variant, quantity) }}><ShoppingBag size={20} aria-hidden="true" />{variant?.available ? 'Add to bag' : 'Unavailable'}</button>
          <button type="button" className="button buy-now" disabled={Boolean(retry) || !variant?.available} onClick={() => { if (variant && !retry) {
            // Buy now sets the quantity, so an item already in the bag is not doubled.
            if (bag.some((line) => line.variant.id === variant.id)) changeQuantity(variant.id, quantity); else add(product, variant, quantity)
            navigate('/checkout')
          } }}><Zap size={19} fill="currentColor" aria-hidden="true" />Buy now</button>
        </div>
        <BuyBar name={name} price={priceText(selectedPrice)} disabled={Boolean(retry) || !variant?.available} onAdd={() => { if (variant && !retry) add(product, variant, quantity) }} />
        <DeliveryCheck />
        <BuyPromises />
        <div className="product-guidance">
          <ShareButton title={name} />
          <a href={contact.whatsapp + '?text=' + encodeURIComponent(helpMessage)}><MessageCircle size={19} aria-hidden="true" /> Ask Sleepino about this item</a>
        </div>
      </div>
      <ProductInfo product={product} description={seo.description || product.title} size={variant?.size} />
    </div>
    {relatedItems.length > 0 && <section className="related-products section-space" aria-labelledby="related-title">
      <div className="section-heading"><h2 id="related-title">More to explore.</h2>{category && <Link className="text-link" to={shopPath(category.id)}>Shop {category.name.toLowerCase()}</Link>}</div>
      <div className="product-grid">{relatedItems.map((item) => <ProductCard key={item.id} product={item} />)}</div>
    </section>}
    <SleepAdvice />
    <div id="reviews"><ProductReviews productId={product.id} /></div>
    {gallery && <Dialog title={photoUrl ? "Product photo" : "Editorial image"} onClose={() => setGallery(false)}><div className="gallery-image"><ProductPhoto product={product} src={photoUrl} alt={pictured + ', enlarged photo'} sizes="550px" eager /></div></Dialog>}
  </div>
}

export default function ProductPage() {
  const { id, sku: pathSku } = useParams()
  const [params] = useSearchParams()
  const sku = pathSku ?? params.get('sku') ?? undefined
  const catalog = useCatalog()
  if (catalog.status === 'loading') return <Loading message="Loading product details…" />
  if (catalog.status === 'error') return <CatalogError retry={catalog.retry} />
  const found = catalog.data.products.find((item) => item.id === id)
  if (!found) return <div className="shell route-shell"><PageTitle title="Product unavailable" noindex /><Empty title="We couldn't find that item."><Link className="button button-primary" to="/shop">Back to bedding</Link></Empty></div>
  return <ProductDetails key={found.id + (sku ?? '')} product={found} otherProducts={catalog.data.products} sku={sku} retry={catalog.data.availabilitySource ? catalog.retry : undefined} />
}
