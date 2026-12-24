export async function apiRequest<T>(path: string, data?: unknown, key?: string, method = 'POST'): Promise<T> {
  const response = await fetch(import.meta.env.BASE_URL + 'api/' + path, {
    method: data === undefined ? 'GET' : method,
    headers: { ...(data === undefined ? {} : { 'Content-Type': 'application/json' }), ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('The store server is unavailable. Please try again.')
  const result = await response.json()
  if (!response.ok) throw new Error(result.message ?? 'The request could not be completed.')
  return result as T
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The request could not be completed. Please try again.'
}
