import fs from 'node:fs/promises'
import lighthouse from 'lighthouse'
import desktop from 'lighthouse/core/config/desktop-config.js'
import puppeteer from 'puppeteer-core'

const [base = 'http://127.0.0.1:8791', label = 'run'] = process.argv.slice(2)
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
await fs.mkdir('performance-results', { recursive: true })
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
try {
  const port = Number(new URL(browser.wsEndpoint()).port)
  const summary = {}
  for (const [form, config] of [['mobile', undefined], ['desktop', desktop]]) {
    const saved = 'performance-results/' + label + '-' + form + '.json'
    const result = process.env.REUSE_REPORTS ? { lhr: JSON.parse(await fs.readFile(saved, 'utf8')) } : await lighthouse(base, {
      port, output: 'json', logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    }, config)
    if (!result) throw new Error('Lighthouse returned no result')
    const lhr = result.lhr
    const audit = (id) => lhr.audits[id]?.numericValue
    summary[form] = {
      scores: Object.fromEntries(Object.entries(lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)])),
      lcpMs: Math.round(audit('largest-contentful-paint')),
      cls: Number(audit('cumulative-layout-shift')?.toFixed(3)),
      tbtMs: Math.round(audit('total-blocking-time')),
      speedIndexMs: Math.round(audit('speed-index')),
      opportunities: Object.values(lhr.audits).filter((item) => item.score !== null && item.score < 0.9 && item.details?.type === 'opportunity')
        .map((item) => ({ id: item.id, ms: Math.round(item.details.overallSavingsMs || 0) })).sort((a, b) => b.ms - a.ms).slice(0, 8),
    }
    await fs.writeFile('performance-results/' + label + '-' + form + '.json', JSON.stringify(lhr))
  }
  const page = await browser.newPage()
  const cdp = await page.createCDPSession()
  await cdp.send('Performance.enable')
  await page.evaluateOnNewDocument(() => {
    window.__perf = { longTasks: [], events: [] }
    for (const type of ['longtask', 'event']) {
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__perf[type === 'event' ? 'events' : 'longTasks'].push({ name: entry.name, duration: entry.duration })
        }).observe({ type, buffered: true, ...(type === 'event' ? { durationThreshold: 16 } : {}) })
      } catch {}
    }
  })
  await page.goto(base, { waitUntil: 'networkidle2' })
  await page.click('a[aria-label="Search"]')
  await page.waitForSelector('#search-input')
  await page.type('#search-input', 'cotton fitted', { delay: 25 })
  await new Promise((resolve) => setTimeout(resolve, 300))
  const metrics = await cdp.send('Performance.getMetrics')
  summary.devtools = {
    metrics: Object.fromEntries(metrics.metrics.filter(({ name }) => ['ScriptDuration', 'TaskDuration', 'JSHeapUsedSize', 'LayoutCount', 'RecalcStyleCount'].includes(name)).map(({ name, value }) => [name, value])),
    observations: await page.evaluate(() => window.__perf),
  }
  await page.close()
  await fs.writeFile('performance-results/' + label + '-summary.json', JSON.stringify(summary, null, 2))
  console.log(JSON.stringify(summary, null, 2))
} finally { await browser.close() }
