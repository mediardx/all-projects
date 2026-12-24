import { isIP } from 'node:net'
import type { Request } from 'express'

export function clientIp(request: Request) {
  if (request.app.get('sleepino trust edge') === true) {
    const value = request.get('x-sleepino-client-ip')
    if (value && isIP(value)) return value
  }
  return request.ip ?? 'unknown'
}
