import { productImageSources } from '../data/images'
import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { productImage, type Product } from '../data/catalog'
import { EditorialImage } from './ui'

function CatalogImage({ src, alt, eager, sizes }: { src: string; alt: string; eager: boolean; sizes: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="product-image-unavailable" role="img" aria-label="Product photo unavailable"><ImageOff aria-hidden="true" size={25} /></span>
  return <img {...productImageSources(src, sizes)} alt={alt} width="560" height="700" loading={eager ? 'eager' : 'lazy'} decoding="async"
    referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}

export function ProductPhoto({ product, src, alt = '', sizes, eager = false }: {
  product: Pick<Product, 'id' | 'category' | 'images'>
  src?: string
  alt?: string
  sizes?: string
  eager?: boolean
}) {
  const image = src ?? product.images?.[0]
  if (image) return <CatalogImage key={image} src={image} alt={alt} eager={eager} sizes={sizes ?? "(max-width: 600px) 47vw, (max-width: 1000px) 32vw, 24vw"} />
  return <EditorialImage asset={productImage(product)} alt={alt} sizes={sizes} eager={eager} />
}

// The photo shown on hover. Satin pillow covers and sheets have a model shot fifth in their gallery.
export function hoverImage(product: Pick<Product, 'title' | 'category' | 'images'>) {
  const model = /satin/i.test(product.title) && (product.category === 'pillows' || product.category === 'sheets')
  return (model ? product.images?.[4] : undefined) ?? product.images?.[1]
}
