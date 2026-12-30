import test from 'node:test'
import assert from 'node:assert/strict'
import { createPublicCatalog } from '../server/publicCatalog'

test('public reads share one request, recover from a short outage and expire stale data', async () => {
  let time = 0, calls = 0, offline = false
  const catalog = createPublicCatalog(async () => {
    calls++
    if (offline) throw new Error('offline')
    return ['product-' + calls]
  }, () => time)
  const [first, second] = await Promise.all([catalog.get(), catalog.get()])
  assert.equal(calls, 1)
  assert.deepEqual(first, second)
  time = 16_000; offline = true
  await catalog.get()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(await catalog.get(), { value: ['product-1'], stale: true })
  assert.deepEqual(await catalog.get(), { value: ['product-1'], stale: true })
  assert.equal(calls, 2)
  time += 6_000; offline = false
  await catalog.get()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(await catalog.get(), { value: ['product-3'], stale: false })
  time += 301_000; offline = true
  await assert.rejects(catalog.get(), /offline/)
  catalog.invalidate()
  await assert.rejects(catalog.get(), /offline/)
})

test('invalidation prevents an older in-flight read from repopulating the cache', async () => {
  let finish!: (value: string) => void
  let calls = 0
  const catalog = createPublicCatalog(() => ++calls === 1 ? new Promise<string>((resolve) => { finish = resolve }) : Promise.resolve('new'))
  const old = catalog.get()
  catalog.invalidate()
  assert.equal((await catalog.get()).value, 'new')
  finish('old')
  await old
  assert.equal((await catalog.get()).value, 'new')
})
