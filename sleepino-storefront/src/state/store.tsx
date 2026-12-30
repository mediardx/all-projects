import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { loadCatalog, productName, variantLimit, type Product, type Variant } from '../data/catalog'

export interface Selection {
  product: Pick<Product, 'id' | 'category' | 'title' | 'color' | 'price' | 'url' | 'compareAt' | 'material' | 'images' | 'sku'>
  variant: Variant
  quantity: number
}

interface Store {
  bag: Selection[]
  saved: Selection['product'][]
  count: number
  message: string
  add: (product: Product, variant: Variant, quantity: number) => void
  changeQuantity: (id: string, quantity: number) => void
  clearBag: () => void
  toggleSaved: (product: Selection['product']) => void
}

const StoreContext = createContext<Store | undefined>(undefined)
const storageKey = 'sleepino-storefront-v1'

function readStorage(): Pick<Store, 'bag' | 'saved'> {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return {
      bag: Array.isArray(data.bag) ? data.bag.filter((line: Selection) => line?.product?.id && line?.variant?.id && line.quantity > 0) : [],
      saved: Array.isArray(data.saved) ? data.saved.filter((product: Product) => product?.id) : [],
    }
  } catch {
    return { bag: [], saved: [] }
  }
}

const snapshot = ({ id, title, category, color, price, url, compareAt, material, images, sku }: Selection['product']) =>
  ({ id, title, category, color, price, url, compareAt, material, images, sku })

export function StoreProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState(readStorage)
  const { bag, saved } = persisted
  const [message, setMessage] = useState('')

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(persisted)) } catch { /* private storage can be disabled */ }
  }, [persisted])

  // A saved bag can be days old: refresh its prices and stock from the catalog once.
  useEffect(() => {
    if (!bag.length) return
    loadCatalog().then(({ products }) => setPersisted((previous) => {
      const next = previous.bag.flatMap((line) => {
        const product = products.find((item) => item.id === line.product.id)
        const variant = product?.variants.find((item) => item.id === line.variant.id)
        if (!product || !variant?.available || variantLimit(variant) < 1) return []
        return [{ product: snapshot(product), variant, quantity: Math.min(variantLimit(variant), line.quantity) }]
      })
      const changed = next.length !== previous.bag.length
        || next.some((line, i) => line.variant.price !== previous.bag[i].variant.price || line.quantity !== previous.bag[i].quantity)
      if (changed) setMessage('Your bag was updated with current prices and stock.')
      return { ...previous, bag: next }
    })).catch(() => { /* keep the saved bag if the catalog cannot be loaded */ })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 3500)
    return () => window.clearTimeout(timer)
  }, [message])

  const store: Store = {
    bag,
    saved,
    count: bag.reduce((count, line) => count + line.quantity, 0),
    message,
    add(product, variant, quantity) {
      if (!variant.available || quantity < 1 || variantLimit(variant) < 1) return
      if ((bag.find((line) => line.variant.id === variant.id)?.quantity ?? 0) >= variantLimit(variant)) {
        setMessage('All available pieces are already in your bag.')
        return
      }
      setPersisted((previous) => {
        const match = previous.bag.find((line) => line.variant.id === variant.id)
        const next = match
          ? previous.bag.map((line) => line === match ? { product: snapshot(product), variant, quantity: Math.min(variantLimit(variant), line.quantity + quantity) } : line)
          : [...previous.bag, { product: snapshot(product), variant, quantity: Math.min(variantLimit(variant), quantity) }]
        return { ...previous, bag: next }
      })
      setMessage(productName(product) + ' added to your bag.')
    },
    changeQuantity(id, quantity) {
      setPersisted((previous) => ({
        ...previous,
        bag: previous.bag.map((line) => line.variant.id === id ? { ...line, quantity: Math.min(variantLimit(line.variant), quantity) } : line)
          .filter((line) => line.quantity > 0),
      }))
    },
    clearBag() { setPersisted((previous) => ({ ...previous, bag: [] })) },
    toggleSaved(product) {
      const alreadySaved = saved.some((item) => item.id === product.id)
      setPersisted((previous) => {
        const exists = previous.saved.some((item) => item.id === product.id)
        return { ...previous, saved: exists ? previous.saved.filter((item) => item.id !== product.id) : [...previous.saved, snapshot(product)] }
      })
      setMessage(alreadySaved ? 'Removed from saved items.' : 'Added to saved items.')
    },
  }

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreProvider is required.')
  return store
}
