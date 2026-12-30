import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = process.argv[2] || 'http://127.0.0.1:8791'
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] })
try {
  for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage()
    await page.setViewport(viewport)
    const errors = []
    const requests = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => { if (request.url().includes('/api/catalog')) requests.push(new URL(request.url()).pathname) })
    await page.goto(base, { waitUntil: 'networkidle2' })
    await page.waitForSelector('#hero-title')
    await page.evaluate(() => [...document.querySelectorAll('.deferred-load')].find((button) => button.textContent === 'Load shop the look')?.parentElement?.scrollIntoView())
    await page.waitForFunction(() => document.body.innerText.includes('The whole bed, in one go.'))
    await page.goto(base + '/shop', { waitUntil: 'networkidle2' })
    await page.waitForSelector('#shop-results .product-card')
    assert.equal(await page.$$eval('#shop-results .product-card', (items) => items.length), 16)
    await page.evaluate(() => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Load more')?.click())
    await page.waitForFunction(() => document.querySelectorAll('#shop-results .product-card').length === 32)
    await page.goto(base + '/shop?show=96', { waitUntil: 'networkidle2' })
    await page.waitForSelector('#shop-results .product-card')
    await page.evaluate(() => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Next page')?.click())
    await page.waitForFunction(() => location.search.includes('page=2') && document.querySelectorAll('#shop-results .product-card').length === 16)
    await page.evaluate(() => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Previous page')?.click())
    await page.waitForFunction(() => location.search.includes('page=1') && document.querySelectorAll('#shop-results .product-card').length === 16)
    await page.goto(base + '/search?q=cotton+fitted', { waitUntil: 'networkidle2' })
    await page.waitForSelector('#shop-results .product-card a')
    await page.click('#shop-results .product-card a')
    await page.waitForSelector('.product-detail')
    assert.ok(page.url().includes('/product/'))
    const add = await page.$('.cta-bag:not([disabled])')
    if (add) {
      await add.click()
      await page.waitForFunction(() => document.querySelector('.toast-visible'))
    }
    await page.goto(base + '/privacy-policy', { waitUntil: 'networkidle2' })
    assert.equal(new URL(page.url()).origin, new URL(base).origin)
    assert.ok(await page.$('h1'))
    assert.deepEqual(errors, [])
    assert.ok(requests.includes('/api/catalog/browse'))
    assert.ok(requests.some((path) => path.startsWith('/api/catalog/product/')))
    console.log('Passed ' + viewport.width + 'px, ' + requests.length + ' catalog requests')
    await page.close()
  }
} finally { await browser.close() }
