import { randomBytes } from 'node:crypto'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { parseEnv } from 'node:util'
import { Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'

const envPath = fileURLToPath(new URL('../.env', import.meta.url))
let contents
try { contents = await readFile(envPath, 'utf8') } catch (error) {
  if (error.code !== 'ENOENT') throw error
  contents = ''
}
const current = parseEnv(contents.replace(/^\uFEFF/, ''))
const webhookSecret = current.RAZORPAY_WEBHOOK_SECRET || randomBytes(32).toString('hex')

async function save(values) {
  let updated = contents.replace(/^\uFEFF/, '')
  for (const [key, value] of Object.entries(values)) {
    const line = key + '=' + value
    const pattern = new RegExp('^\\s*' + key + '\\s*=.*$', 'm')
    updated = pattern.test(updated) ? updated.replace(pattern, line) : updated.replace(/\s*$/, '') + '\n' + line + '\n'
  }
  const temporary = envPath + '.' + randomBytes(8).toString('hex') + '.tmp'
  try {
    await writeFile(temporary, updated, { flag: 'wx', mode: 0o600 })
    await rename(temporary, envPath)
  } catch (error) {
    await unlink(temporary).catch(() => {})
    throw error
  }
}

if (process.argv.includes('--prepare')) {
  await save({
    RAZORPAY_KEY_ID: current.RAZORPAY_KEY_ID || '',
    RAZORPAY_KEY_SECRET: current.RAZORPAY_KEY_SECRET || '',
    RAZORPAY_WEBHOOK_SECRET: webhookSecret,
  })
  console.log('Local Razorpay settings prepared in .env. No API keys were created.')
} else {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Run this command in an interactive terminal to enter credentials privately.')
    process.exitCode = 1
  } else {
    let muted = false
    const output = new Writable({
      write(chunk, _encoding, callback) {
        if (!muted) process.stdout.write(chunk)
        callback()
      },
    })
    output.isTTY = true
    output.columns = process.stdout.columns || 80
    const terminal = createInterface({ input: process.stdin, output, terminal: true })
    try {
      console.log('Use Razorpay Test Mode keys first. Get them from Dashboard > Account & Settings > API Keys.')
      const keyId = (await terminal.question('Key ID: ')).trim()
      if (!/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId)) throw new Error('Enter a valid Razorpay key ID.')
      if (keyId.startsWith('rzp_live_') && (await terminal.question('Live keys enable real charges. Type LIVE to continue: ')).trim() !== 'LIVE') {
        throw new Error('Live setup cancelled.')
      }
      process.stdout.write('Key secret (hidden): ')
      muted = true
      const secret = (await terminal.question('')).trim()
      muted = false
      process.stdout.write('\n')
      if (!/^[A-Za-z0-9]+$/.test(secret)) throw new Error('Enter the Razorpay key secret.')
      const response = await fetch('https://api.razorpay.com/v1/orders?count=1', {
        headers: { Authorization: 'Basic ' + Buffer.from(keyId + ':' + secret).toString('base64') },
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw new Error('Razorpay rejected the credentials. Check the key pair and try again.')
      await save({ RAZORPAY_KEY_ID: keyId, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: webhookSecret })
      console.log('Credentials verified and saved privately in .env. Restart the API to load them.')
      console.log('Configure the Razorpay webhook with the RAZORPAY_WEBHOOK_SECRET value in .env.')
      console.log('Use your public HTTPS API URL ending in /api/payments/razorpay/webhook.')
    } catch (error) {
      muted = false
      console.error('\nSetup failed. ' + (error instanceof Error ? error.message : 'Please try again.'))
      process.exitCode = 1
    } finally {
      terminal.close()
    }
  }
}
