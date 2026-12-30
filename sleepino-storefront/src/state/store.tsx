import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { loadProduct, productName, variantLimit, type Product, type Variant } from '../data/catalog'

export interface Selection {
  product: Pick<Product, 'id' | 'category' | 'title' | 'color' | 'price' | 'url' | 'compareAt' | 'material' | 'images' | 'sku'>
  variant: Variant
  quantity: number
}

interface Store {
  bag: Selection[]
  saved: Selection['product'][]
  count: number
  add: (product: Product, variant: Variant, quantity: number) => void
  changeQuantity: (id: string, quantity: number) => void
  clearBag: () => void
  toggleSaved: (product: Selection['product']) => void
}

const StoreContext = createContext<Store | undefined>(undefined)
const MessageContext = createContext('')
const SavedContext = createContext<Pick<Store, 'saved' | 'toggleSaved'> | undefined>(undefined)
const BagCountContext = createContext(0)
const storageKey = 'sleepino-storefront-v1'

function readStorage(): Pick<Store, 'bag' | 'saved'> {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return {
      bag: Array.isArray(data.bag) ? data.bag.filter((line: Selection) => line?.product?.id && line?.variant?.id && line.quantity > 0) : [],
      saved: Array.isArray(data.saved) ? data.saved.filter((product: Product) => product?.id) : [],
    }
  } catch { return { bag: [], saved: [] } }
}

const snapshot = ({ id, title, category, color, price, url, compareAt, material, images, sku }: Selection['product']) =>
  ({ id, title, category, color, price, url, compareAt, material, images, sku })

export function StoreProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState(readStorage)
  const { bag, saved } = persisted
  const initialBag = useRef(bag)
  const [message, setMessage] = useState('')

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(persisted)) } catch { /* storage may be disabled */ }
  }, [persisted])

  useEffect(() => {
    if (!initialBag.current.length) return
    let active = true
    const ids = [...new Set(initialBag.current.map((line) => line.product.id))]
    Promise.all(ids.map(async (id) => [id, (await loadProduct(id))?.product] as const)).then((entries) => {
      if (!active) return
      const byId = new Map(entries)
      const refresh = (lines: Selection[]) => lines.flatMap((line) => {
        if (!byId.has(line.product.id)) return [line]
        const product = byId.get(line.product.id)
        const variant = product?.variants.find((item) => item.id === line.variant.id)
        if (!product || !variant?.available || variantLimit(variant) < 1) return []
        return [{ product: snapshot(product), variant, quantity: Math.min(variantLimit(variant), line.quantity) }]
      })
      const next = refresh(initialBag.current)
      if (next.length !== initialBag.current.length || next.some((line, i) =>
        line.variant.price !== initialBag.current[i].variant.price || line.quantity !== initialBag.current[i].quantity)) {
        setMessage('Your bag was updated with current prices and stock.')
      }
      setPersisted((previous) => ({ ...previous, bag: refresh(previous.bag) }))
    }).catch(() => { /* retain the saved bag while offline */ })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 3500)
    return () => window.clearTimeout(timer)
  }, [message])

  const add = useCallback<Store['add']>((product, variant, quantity) => {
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
  }, [bag])

  const changeQuantity = useCallback<Store['changeQuantity']>((id, quantity) => {
    setPersisted((previous) => ({
      ...previous,
      bag: previous.bag.map((line) => line.variant.id === id ? { ...line, quantity: Math.min(variantLimit(line.variant), quantity) } : line)
        .filter((line) => line.quantity > 0),
    }))
  }, [])
  const clearBag = useCallback(() => setPersisted((previous) => ({ ...previous, bag: [] })), [])
  const toggleSaved = useCallback<Store['toggleSaved']>((product) => {
    const alreadySaved = saved.some((item) => item.id === product.id)
    setPersisted((previous) => {
      const exists = previous.saved.some((item) => item.id === product.id)
      return { ...previous, saved: exists ? previous.saved.filter((item) => item.id !== product.id) : [...previous.saved, snapshot(product)] }
    })
    setMessage(alreadySaved ? 'Removed from saved items.' : 'Added to saved items.')
  }, [saved])
  const store = useMemo<Store>(() => ({
    bag, saved, count: bag.reduce((count, line) => count + line.quantity, 0),
    add, changeQuantity, clearBag, toggleSaved,
  }), [bag, saved, add, changeQuantity, clearBag, toggleSaved])
  const savedStore = useMemo(() => ({ saved, toggleSaved }), [saved, toggleSaved])

  return <StoreContext.Provider value={store}><SavedContext.Provider value={savedStore}><BagCountContext.Provider value={store.count}>
    <MessageContext.Provider value={message}>{children}</MessageContext.Provider>
  </BagCountContext.Provider></SavedContext.Provider></StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreProvider is required.')
  return store
}

export const useStoreMessage = () => useContext(MessageContext)
export const useBagCount = () => useContext(BagCountContext)
export function useSavedItems() {
  const saved = useContext(SavedContext)
  if (!saved) throw new Error('StoreProvider is required.')
  return saved
}
