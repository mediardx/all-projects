// Local preview with live catalog data. Read-only: nothing is written to the real store.
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { homeCatalog } from '../src/data/homeCatalog.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const apiPort = 8787
const sitePort = '5199'

const api = http.createServer(async (req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405)
    return res.end('Read-only preview')
  }
  try {
    // Built here so a change to the short home list can be previewed before it is deployed.
    if (req.url === '/api/catalog/home') {
      const full = await (await fetch('https://sleepino.in/api/catalog')).json()
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify(homeCatalog(full)))
    }
    const live = await fetch('https://sleepino.in' + req.url)
    res.writeHead(live.status, { 'content-type': live.headers.get('content-type') ?? 'application/json' })
    res.end(Buffer.from(await live.arrayBuffer()))
  } catch {
    res.writeHead(502)
    res.end('Could not reach sleepino.in')
  }
})

api.listen(apiPort, '127.0.0.1', () => {
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', sitePort, '--strictPort'], { cwd: root, stdio: 'inherit' })
    .on('exit', (code) => process.exit(code ?? 0))
})
