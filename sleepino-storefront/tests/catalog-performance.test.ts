import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { browseCatalog, browsePageLimit, browseStep } from '../src/data/browse'
import { relatedProducts } from '../src/data/relatedProducts'
import type { Catalog } from '../src/data/catalog'
import { createStorefrontApp } from '../server/app'

const catalog = JSON.parse(await readFile(new URL('../public/catalog.json', import.meta.url), 'utf8')) as Catalog

test('browse respects limits, collection filters, sorting and search', () => {
  const first = browseCatalog(catalog.products, catalog.newArrivals, new URLSearchParams())
  assert.equal(first.products.length, browseStep)
  assert.equal(first.total, catalog.products.length)
  assert.equal('variants' in first.products[0], false)
  const second = browseCatalog(catalog.products, catalog.newArrivals, new URLSearchParams('page=2&show=9999&sort=low'))
  assert.equal(second.products.length, browsePageLimit)
  assert.equal(second.page, 2)
  assert.ok(second.products.every((item, index, all) => !index || item.price >= all[index - 1].price))
  const search = browseCatalog(catalog.products, catalog.newArrivals, new URLSearchParams('q=cotton+fitted&show=96'))
  assert.ok(search.total > 0)
  assert.ok(search.products.every((item) => /cotton/i.test(item.title + ' ' + item.material)))
  assert.equal(browseCatalog(catalog.products, catalog.newArrivals, new URLSearchParams('page=99999')).page, Math.ceil(first.total / browsePageLimit))
})

test('catalog endpoints return bounded browse and product detail responses', async () => {
  const { app } = createStorefrontApp({ snapshot: catalog, paymentEnv: {}, backgroundTasks: false })
  const server = createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const base = 'http://127.0.0.1:' + address.port
    const browse = await fetch(base + '/api/catalog/browse?show=10000')
    assert.equal(browse.status, 200)
    assert.match(browse.headers.get('cache-control') ?? '', /public/)
    assert.equal((await browse.json() as { products: unknown[] }).products.length, browsePageLimit)
    const product = catalog.products[0]
    const response = await fetch(base + '/api/catalog/product/' + encodeURIComponent(product.id))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { product, ...relatedProducts(product, catalog.products) })
    assert.equal((await fetch(base + '/api/catalog/product/missing')).status, 404)
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
