import { randomUUID } from 'expo-crypto'
import { fetch as send } from 'expo/fetch'
import { CONSENT_TEXT_VERSION, PURPOSE, RefusalError, type Consent, type Referral } from '@web/api/referrals'
import { API_URL } from './api'
import { onForget } from './quickExit'

// Contact requests. The server knows her only by an anonymous session cookie. The app keeps that cookie in memory
// and nowhere else: the phone's cookie store is switched off for these calls, so closing the app or leaving quickly
// disconnects the requests from this phone, like closing the browser does on the website.
let session = ''
let generation = 0 // an answer that arrives after leaving quickly must not bring the session back

export function forgetRequests() {
  session = ''
  generation += 1
}
onForget(forgetRequests)

export const hasSession = () => !!session
export const newRequestKey = (): string => randomUUID()

async function call<T>(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (!API_URL) throw new RefusalError(0, 'no_server')
  const mine = generation
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 45000)
  try {
    const r = await send(`${API_URL}/api/v1${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'omit',
      signal: abort.signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json', 'X-Kelela-Client': '1' }),
        ...(session ? { Cookie: `kelela_sid=${session}` } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    if (mine !== generation) throw new RefusalError(0, 'left')
    const token = /kelela_sid=([^;,\s"]+)/.exec(r.headers.get('set-cookie') ?? '')?.[1]
    if (token) session = token
    if (!r.ok) {
      const detail = (await r.json().catch(() => null)) as { detail?: { code?: string } } | null
      throw new RefusalError(r.status, detail?.detail?.code ?? 'unknown')
    }
    return (await r.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

// Consent is recorded by the server first; the request is created only if it matches that consent.
export const createConsent = (serviceId: string, fields: string[]) =>
  call<Consent>('/consents', { service_id: serviceId, fields, text_version: CONSENT_TEXT_VERSION })

export const createReferral = (consent: Consent, payload: Record<string, string>, key: string) =>
  call<Referral>('/referrals', { consent_id: consent.consent_id, service_id: consent.service_id, purpose: PURPOSE, payload }, { 'Idempotency-Key': key })

// With no session there is nothing to ask for.
export const listReferrals = (): Promise<Referral[]> => (session ? call<Referral[]>('/referrals') : Promise.resolve([]))

export const withdrawReferral = (id: string) => call<Referral>(`/referrals/${encodeURIComponent(id)}/withdraw`, {})
