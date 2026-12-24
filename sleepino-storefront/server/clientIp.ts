import { isIP } from 'node:net'
import type { Request } from 'express'

export function clientIp(request: Request) {
  if (process.env.SLEEPINO_TRUST_EDGE === '1') {
    const value = request.get('x-sleepino-client-ip')
    if (value && isIP(value)) return value
  }
  return request.ip ?? 'unknown'
}
