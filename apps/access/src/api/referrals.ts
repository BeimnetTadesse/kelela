// Typed client for consent + referral. Every state-changing call carries X-Kelela-Client; the
// survivor session lives in an HttpOnly cookie the browser JS can never read.
export type Referral = {
  id: string
  service_id: string
  service_name: string
  organisation: string
  need: string
  status: string
  status_text: string
  outcome_code: string | null
  created_at: string
  updated_at: string
  no_response_at: string
  shared_fields: string[]
  can_withdraw: boolean
  opened: boolean
  simulated: boolean
  replayed: boolean
  events: { to_state: string; at: string; outcome_code: string | null }[]
}
export type Consent = { consent_id: string; service_id: string; purpose: string; fields: string[]; text_version: string; expires_at: string }

export const CONSENT_TEXT_VERSION = '2026-12-v1'
export const PURPOSE = 'contact_request'

export class RefusalError extends Error {
  status: number
  code: string
  constructor(status: number, code: string) {
    super(`refused ${status} ${code}`)
    this.status = status
    this.code = code
  }
}

async function failure(r: Response): Promise<RefusalError> {
  let code = 'unknown'
  try {
    code = (await r.json())?.detail?.code ?? 'unknown'
  } catch {
    /* non-JSON error body */
  }
  return new RefusalError(r.status, code)
}

const post = (url: string, body: unknown, extra: Record<string, string> = {}) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kelela-Client': '1', ...extra },
    body: JSON.stringify(body),
  })

export async function createConsent(serviceId: string, fields: string[]): Promise<Consent> {
  const r = await post('/api/v1/consents', { service_id: serviceId, fields, text_version: CONSENT_TEXT_VERSION })
  if (!r.ok) throw await failure(r)
  return r.json()
}

export async function createReferral(consent: Consent, payload: Record<string, string>, idempotencyKey: string): Promise<Referral> {
  const r = await post(
    '/api/v1/referrals',
    { consent_id: consent.consent_id, service_id: consent.service_id, purpose: PURPOSE, payload },
    { 'Idempotency-Key': idempotencyKey },
  )
  if (!r.ok) throw await failure(r)
  return r.json()
}

export async function listReferrals(): Promise<Referral[]> {
  const r = await fetch('/api/v1/referrals')
  if (!r.ok) throw await failure(r)
  return r.json()
}

export async function withdrawReferral(id: string): Promise<Referral> {
  const r = await post(`/api/v1/referrals/${encodeURIComponent(id)}/withdraw`, {})
  if (!r.ok) throw await failure(r)
  return r.json()
}
