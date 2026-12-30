import fs from 'node:fs/promises'
import puppeteer from 'puppeteer-core'

const [base = 'http://127.0.0.1:8792', label = 'profile'] = process.argv.slice(2)
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 800 })
  await page.goto(base, { waitUntil: 'networkidle2' })
  const sections = await page.evaluate(() => [...document.querySelectorAll('main > section, main > div.shell, .home-hero')].map((el) => ({
    name: el.className, height: Math.round(el.getBoundingClientRect().height), top: Math.round(el.getBoundingClientRect().top),
  })))
  await page.click('a[aria-label="Search"]')
  await page.waitForSelector('#search-input')
  await page.type('#search-input', 'cotton fitted', { delay: 25 })
  await page.keyboard.press('Enter')
  await new Promise((resolve) => setTimeout(resolve, 1000))
  const commits = await page.evaluate(() => window.__reactProfile ?? [])
  const summary = { sections, commits, totalRenderMs: commits.reduce((sum, c) => sum + c.actualDuration, 0), maxRenderMs: Math.max(0, ...commits.map((c) => c.actualDuration)) }
  await fs.mkdir('performance-results', { recursive: true })
  await fs.writeFile('performance-results/' + label + '-react.json', JSON.stringify(summary, null, 2))
  console.log(JSON.stringify({ commits: commits.length, totalRenderMs: summary.totalRenderMs.toFixed(1), maxRenderMs: summary.maxRenderMs.toFixed(1), sections }, null, 2))
} finally { await browser.close() }
