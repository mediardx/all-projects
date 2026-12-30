import { useEffect, useState } from 'react'
import type { BrowseResult } from './browse'

const cache = new Map<string, { until: number; request: Promise<BrowseResult> }>()

function loadBrowse(query: string) {
  const cached = cache.get(query)
  if (cached && cached.until > Date.now()) return cached.request
  const request = fetch(import.meta.env.BASE_URL + 'api/catalog/browse?' + query, { signal: AbortSignal.timeout(15000) })
    .then((response) => {
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Browse unavailable.')
      return response.json() as Promise<BrowseResult>
    }).catch((error: unknown) => {
      if (cache.get(query)?.request === request) cache.delete(query)
      throw error
    })
  if (cache.size >= 64) cache.delete(cache.keys().next().value!)
  cache.set(query, { until: Date.now() + 30_000, request })
  return request
}

type State = { key: string; status: 'loading' | 'error' } | { key: string; status: 'ready'; data: BrowseResult }

export function useBrowse(query: string) {
  const [state, setState] = useState<State>({ key: query, status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadBrowse(query).then(
      (data) => { if (active) setState({ key: query, status: 'ready', data }) },
      () => { if (active) setState({ key: query, status: 'error' }) },
    )
    return () => { active = false }
  }, [query, attempt])
  const current: State = state.key === query || state.status === 'ready' ? state : { key: query, status: 'loading' }
  return { ...current, refreshing: current.key !== query, retry() { setState({ key: query, status: 'loading' }); setAttempt((n) => n + 1) } }
}
