import { useEffect, useState } from 'react'
import { loadCatalog } from './catalog'

type CatalogData = Awaited<ReturnType<typeof loadCatalog>>
type CatalogState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: CatalogData }

export function useCatalog() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadCatalog().then(
      (data) => { if (active) setState({ status: 'ready', data }) },
      () => { if (active) setState({ status: 'error' }) },
    )
    return () => { active = false }
  }, [attempt])

  return {
    ...state,
    retry() {
      setState({ status: 'loading' })
      setAttempt((count) => count + 1)
    },
  }
}
