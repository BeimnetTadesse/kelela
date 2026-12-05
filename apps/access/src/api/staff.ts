// Typed client for the provider (staff) API. The staff session is an HttpOnly cookie.
export type StaffRequest = {
  id: string
  service_name: string
  need: string
  status: string
  outcome_code: string | null
  created_at: string
  updated_at: string
  no_response_at: string
  opened: boolean
  shared_fields: string[]
  payload_available: boolean
  payload?: Record<string, string> | null
  service_id?: string
  hours_until_no_response?: number | null
  events?: StaffEvent[]
}
export type StaffEvent = { from_state: string | null; to_state: string; actor: string; outcome_code: string | null; at: string }
export type Overview = {
  counts: Record<string, number>
  active: number
  new_unopened: number
  oldest_unopened_at: string | null
  due_within_24h: number
  opened_waiting_decision: number
  per_service: { service_id: string; name: string; active: number; total: number }[]
  recent: { request_id: string; service_name: string; to_state: string; actor: string; outcome_code: string | null; at: string }[]
}
export type OrgInfo = {
  name: string; org_type: string; status: string; verified_by: string | null; verified_at: string | null; verification_source: string | null; note: string
  services: { id: string; name: string; category: string; status: string; accepts_requests: boolean; visible_to_survivors: boolean; hidden_reason: string | null
    verified_by: string | null; verified_at: string | null; expires_at: string | null; locality: string | null; regions: string[]; covers_all_regions: boolean
    languages: string[]; access_mode: string; hours: string | null; safe_contact: string[]; summary: string }[]
}
export type InboxFilters = { status?: string; service_id?: string; q?: string; sort?: string }
export type MfaState = { enrolled: boolean; verified: boolean; secret?: string; otpauth_uri?: string; email?: { to: string; sent: boolean } | null }
export type Codes = { decline: string[]; close: string[]; progress: string[] }

export class StaffError extends Error {
  status: number
  constructor(status: number) {
    super(`staff api ${status}`)
    this.status = status
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  if (!r.ok) throw new StaffError(r.status)
  return r.status === 204 ? (undefined as T) : r.json()
}
const post = (url: string, body?: unknown) =>
  call<never>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kelela-Client': '1' },
    body: JSON.stringify(body ?? {}),
  })

export const staffLogin = (email: string, password: string) => post('/api/v1/staff/login', { email, password }) as Promise<{ mfa_required: boolean; enrolled: boolean }>
export const mfaState = () => call<MfaState>('/api/v1/staff/mfa')
export const mfaVerify = (code: string) => post('/api/v1/staff/mfa/verify', { code }) as Promise<{ verified: boolean }>
export const mfaEmail = () => post('/api/v1/staff/mfa/email') as Promise<{ result: 'sent' | 'wait' | 'failed' | 'off' }>
export const staffMe = () => call<{ name: string; organisation: string }>('/api/v1/staff/me')
export const staffLogout = () => post('/api/v1/staff/logout')
export const inbox = (f: InboxFilters = {}) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v)
  const qs = p.toString()
  return call<StaffRequest[]>('/api/v1/staff/referrals' + (qs ? `?${qs}` : ''))
}
export const staffOverview = () => call<Overview>('/api/v1/staff/overview')
export const staffOrganisation = () => call<OrgInfo>('/api/v1/staff/organisation')
export const requestDetail = (id: string) => call<StaffRequest>(`/api/v1/staff/referrals/${encodeURIComponent(id)}`)
export const openRequest = (id: string) => post(`/api/v1/staff/referrals/${encodeURIComponent(id)}/open`) as Promise<StaffRequest>
export const act = (id: string, action: string, code?: string) =>
  post(`/api/v1/staff/referrals/${encodeURIComponent(id)}/action`, { action, code }) as Promise<StaffRequest>
export const staffCodes = () => call<Codes>('/api/v1/staff/codes')
