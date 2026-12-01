import crypto from 'node:crypto'

const secret = () => process.env.SESSION_SECRET || 'dev-secret'
const sign = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('base64url')

export function pinOk(pin: unknown) {
  const a = Buffer.from(String(pin ?? ''))
  const b = Buffer.from(process.env.STAFF_PIN || '1234')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export function makeToken() {
  const exp = String(Date.now() + 12 * 3600 * 1000)
  return `${exp}.${sign(exp)}`
}

export function isStaff(request: Request) {
  const raw = request.headers.get('cookie') ?? ''
  const c = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith('staff='))?.slice(6)
  if (!c) return false
  const [exp, sig] = c.split('.')
  return !!sig && Number(exp) > Date.now() && sig === sign(exp)
}

export const unauthorized = () => Response.json({ error: 'auth' }, { status: 401 })
