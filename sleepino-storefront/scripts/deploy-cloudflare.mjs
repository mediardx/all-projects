import { readFile, writeFile, unlink } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const production = process.argv.includes('--production')
const existingSecrets = process.argv.includes('--existing-secrets')
const config = JSON.parse(await readFile(new URL('../wrangler.json', import.meta.url), 'utf8'))
const secretFile = '.cloudflare-secrets.json'
if (!existingSecrets) {
  const secrets = JSON.parse(await readFile(new URL('../' + secretFile, import.meta.url), 'utf8'))
  if (!secrets.MONGODB_URI || !secrets.SLEEPINO_UPLOAD_KEY) throw new Error('Missing private deployment secrets')
}

const configPath = 'wrangler.production.local.json'
if (production) {
  config.routes = [
    { pattern: 'sleepino.in/*', zone_name: 'sleepino.in' },
    { pattern: 'www.sleepino.in/*', zone_name: 'sleepino.in' },
  ]
  await writeFile(new URL('../' + configPath, import.meta.url), JSON.stringify(config, null, 2), { flag: 'wx', mode: 0o600 })
}
try {
  const args = ['node_modules/wrangler/bin/wrangler.js', 'deploy']
  if (!existingSecrets) args.push('--secrets-file', secretFile)
  if (production) args.push('--config', configPath)
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', env: {
      ...process.env, CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_HIDE_BANNER: 'true',
    } })
    child.once('error', reject)
    child.once('exit', resolve)
  })
  process.exitCode = typeof code === 'number' ? code : 1
} finally {
  if (production) await unlink(new URL('../' + configPath, import.meta.url))
}
