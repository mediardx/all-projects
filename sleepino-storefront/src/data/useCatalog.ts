import { useEffect, useState } from 'react'
import { invalidateCatalog, loadCatalog, loadHomeCatalog } from './catalog'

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
      invalidateCatalog()
      setState({ status: 'loading' })
      setAttempt((count) => count + 1)
    },
  }
}

export const useHomeCatalog = () => useCatalog(loadHomeCatalog)
