import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = process.argv[2] || 'http://127.0.0.1:8794'
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] })
try {
  for (const width of [1920, 1440, 1280, 1024, 961]) {
    const page = await browser.newPage()
    await page.setViewport({ width, height: 900 })
    await page.goto(base, { waitUntil: 'networkidle2' })
    await page.waitForSelector('.mega-item')
    const header = await page.evaluate(() => {
      const rect = (selector) => { const r = document.querySelector(selector).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
      return [rect('.wordmark'), rect('.mega-nav'), rect('.header-actions')]
    })
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    assert.ok(!overlaps(header[0], header[1]) && !overlaps(header[1], header[2]), 'Header controls do not overlap at ' + width)
    const items = await page.$$('.mega-item')
    for (const item of items) {
      await item.hover()
      const name = await item.$eval('a', (a) => a.textContent)
      await page.waitForFunction((name) => document.querySelector('.mega-item:has(.mega-panel) > a')?.textContent === name, {}, name)
      const geometry = await item.evaluate((el) => {
        const panel = el.querySelector('.mega-panel').getBoundingClientRect(), anchor = el.getBoundingClientRect()
        return { x: anchor.left + anchor.width / 2, y: panel.top + 5, left: panel.left, right: panel.right, bottom: anchor.bottom, top: panel.top }
      })
      assert.ok(geometry.left >= 11 && geometry.right <= width - 11, name + ' panel stays in viewport at ' + width)
      assert.ok(Math.abs(geometry.top - geometry.bottom) < 2, name + ' panel touches its trigger')
      await page.mouse.move(geometry.x, geometry.y, { steps: 10 })
      const panel = await item.$('.mega-panel a')
      assert.ok(panel, name + ' stays open while entering panel')
      await panel.hover()
      await new Promise((resolve) => setTimeout(resolve, 220))
      assert.equal(await page.$eval('.mega-item:has(.mega-panel) > a', (a) => a.textContent), name)
    }
    if (width === 1920) {
      const trigger = await items[0].$('button')
      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('.mega-item button')?.getAttribute('aria-expanded') === 'true')
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => document.querySelector('.mega-item button')?.getAttribute('aria-expanded') === 'false')
      assert.equal(await trigger.evaluate((el) => el.getAttribute('aria-expanded')), 'false')
      await items[1].hover()
      await page.waitForSelector('.mega-panel a[href="/shop/comforters-600"]')
      await page.click('.mega-panel a[href="/shop/comforters-600"]')
      await page.waitForSelector('.product-card')
      assert.ok(page.url().includes('/shop/comforters-600'))
    }
    await page.close()
    console.log('Navigation passed at ' + width + 'px')
  }
  for (const width of [800, 390]) {
  const mobile = await browser.newPage()
  await mobile.setViewport({ width, height: 844, isMobile: width < 600, hasTouch: true })
  await mobile.goto(base, { waitUntil: 'networkidle2' })
  await mobile.click('[aria-label="Open navigation"]')
  await mobile.waitForSelector('.drawer-group')
  await mobile.evaluate(() => [...document.querySelectorAll('.drawer-group summary')].find((el) => el.textContent === 'Comforters').click())
  await mobile.waitForSelector('.drawer-group a[href="/shop/comforters-600"]')
  await mobile.click('.drawer-group a[href="/shop/comforters-600"]')
  await mobile.waitForSelector('.product-card')
  assert.ok(mobile.url().includes('/shop/comforters-600'))
  await mobile.close()
  console.log('Drawer passed at ' + width + 'px')
  }

  const page = await browser.newPage()
  let offline = true
  await page.setRequestInterception(true)
  page.on('request', (request) => {
    if (offline && new URL(request.url()).pathname === '/api/catalog') {
      void request.respond({ status: 503, contentType: 'application/json', body: '{"message":"Unavailable"}' })
    } else void request.continue()
  })
  await page.goto(base + '/shop/comforters-600', { waitUntil: 'networkidle2' })
  await page.waitForSelector('.catalog-notice')
  await page.waitForSelector('.product-card a')
  await page.click('.product-card a')
  await page.waitForSelector('.product-detail')
  assert.equal(await page.$eval('.cta-bag', (button) => button.disabled), true)
  offline = false
  await page.click('.catalog-notice button')
  await page.waitForFunction(() => !document.querySelector('.catalog-notice') && document.querySelector('.product-detail'))
  await page.close()
  console.log('Catalog outage and recovery passed')
} finally { await browser.close() }
