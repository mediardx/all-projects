import { useEffect, useState } from 'react'
import { loadCatalog, loadHomeCatalog, loadProduct, type ProductDetailData } from './catalog'

type CatalogData = Awaited<ReturnType<typeof loadCatalog>>
type CatalogState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: CatalogData }

export function useCatalog(load = loadCatalog) {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    load().then(
      (data) => { if (active) setState({ status: 'ready', data }) },
      () => { if (active) setState({ status: 'error' }) },
    )
    return () => { active = false }
  }, [attempt, load])

  return {
    ...state,
    retry() {
      setState({ status: 'loading' })
      setAttempt((count) => count + 1)
    },
  }
}

export const useHomeCatalog = () => useCatalog(loadHomeCatalog)

type ProductState = { id: string; status: 'loading' } | { id: string; status: 'error' } | { id: string; status: 'ready'; data: ProductDetailData | null }

export function useProduct(id: string) {
  const [state, setState] = useState<ProductState>({ id, status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadProduct(id).then(
      (data) => { if (active) setState({ id, status: 'ready', data }) },
      () => { if (active) setState({ id, status: 'error' }) },
    )
    return () => { active = false }
  }, [id, attempt])
  const current: ProductState = state.id === id ? state : { id, status: 'loading' }
  return { ...current, retry() { setState({ id, status: 'loading' }); setAttempt((count) => count + 1) } }
}
