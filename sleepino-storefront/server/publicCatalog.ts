/** Share public reads and retain a short-lived last-good result during database interruptions. */
export function createPublicCatalog<T>(read: () => Promise<T>, now = Date.now) {
  let last: { at: number; value: T } | undefined
  let pending: Promise<{ value: T; stale: boolean }> | undefined
  let retryAfter = 0
  let generation = 0
  let failed = false
  function refresh(): Promise<{ value: T; stale: boolean }> {
    if (pending) return pending
    const version = generation
    const request = read().then((value) => {
      if (version === generation) { last = { at: now(), value }; retryAfter = 0; failed = false }
      return { value, stale: false }
    }).catch((error: unknown) => {
      if (version === generation && last && now() - last.at < 300_000) {
        retryAfter = now() + 5_000
        failed = true
        return { value: last.value, stale: true }
      }
      throw error
    }).finally(() => { if (pending === request) pending = undefined })
    pending = request
    return request
  }
  function get(): Promise<{ value: T; stale: boolean }> {
    const time = now()
    if (last && time - last.at < 300_000) {
      const age = time - last.at
      if (age >= 15_000 && time >= retryAfter && !pending) void refresh().catch(() => {})
      return Promise.resolve({ value: last.value, stale: failed || age >= 60_000 })
    }
    return refresh()
  }
  function invalidate() { generation++; last = undefined; pending = undefined; retryAfter = 0; failed = false }
  return { get, invalidate }
}
