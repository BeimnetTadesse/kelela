// Typed client for the platform administration API (separate realm, separate cookie).
export class PlatformError extends Error {
  status: number
  detail: string | null
  constructor(status: number, detail: string | null = null) {
    super(`platform api ${status}`)
    this.status = status
    this.detail = detail
  }
}
// The server's own plain message (it never contains private data) helps fix a form; otherwise the caller shows a generic line.
async function errorDetail(r: Response): Promise<string | null> {
  try {
    const b = await r.json()
    const d = b?.detail
    if (typeof d?.message === 'string' && d.code !== 'not_found') return d.message
    if (Array.isArray(d) && d[0]?.msg) return String(d[0].msg).replace(/^Value error, /, '')
  } catch { /* not JSON */ }
  return null
}
async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  if (!r.ok) throw new PlatformError(r.status, await errorDetail(r))
  return r.status === 204 ? (undefined as T) : r.json()
}
const post = (url: string, body?: unknown) =>
  call<never>(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Kelela-Client': '1' }, body: JSON.stringify(body ?? {}) })
const send = (method: string, url: string, body?: unknown) =>
  call<never>(url, { method, headers: { 'Content-Type': 'application/json', 'X-Kelela-Client': '1' }, body: JSON.stringify(body ?? {}) })
const P = '/api/v1/platform'

export type Org = { id: string; key?: string; service_count?: number; name: string; org_type: string; status: string; verified_by: string | null; verified_at: string | null; verification_source: string | null }
export type Svc = { id: string; name: string; organisation: string; category: string; status: string; verified_by: string | null; verified_at: string | null; expires_at: string | null; hidden_reason: string | null }
export type Num = { id: string; label: string; number: string; synthetic: boolean; verified_by: string | null; expires_at: string | null; shown_to_survivors: boolean }
export type Card = { id: string; slug: string; language: string; title: string; status: string; risk_class: string; author: string; required_roles: string[]; servable: boolean; reason: string; review_expires_at: string | null; current_decisions: { reviewer: string; role: string; decision: string; on: string }[] }
export type Aggregates = {
  threshold: number; note: string
  referrals: { need: string; status: string; count: number | null; suppressed: boolean }[]
  guide_outcomes: { outcome: string; count: number | null; suppressed: boolean }[]
  services_by_status: { status: string; count: number }[]
}
export type AuditRow = { at: string; actor_type: string; action: string; target_type: string | null; outcome: string }

export const login = (email: string, password: string) => post(`${P}/login`, { email, password }) as Promise<{ mfa_required: boolean; enrolled: boolean }>
export const mfaEmail = () => post(`${P}/mfa/email`) as Promise<{ result: 'sent' | 'wait' | 'failed' | 'off' }>
export const mfaState = () => call<{ enrolled: boolean; verified: boolean; secret?: string; otpauth_uri?: string; email?: { to: string; sent: boolean } | null }>(`${P}/mfa`)
export const mfaVerify = (code: string) => post(`${P}/mfa/verify`, { code })
export const me = () => call<{ name: string; can_verify: boolean; reviewer_roles: string[] }>(`${P}/me`)
export const logout = () => post(`${P}/logout`)
export const organisations = () => call<Org[]>(`${P}/organisations`)
export const verifyOrg = (id: string, source: string) => post(`${P}/organisations/${id}/verify`, { source })
export const suspendOrg = (id: string) => post(`${P}/organisations/${id}/suspend`)
export const services = () => call<Svc[]>(`${P}/services`)
export const verifyService = (id: string, source: string, valid_days: number) => post(`${P}/services/${id}/verify`, { source, valid_days })
export const pauseService = (id: string) => post(`${P}/services/${id}/pause`)
export const numbers = () => call<Num[]>(`${P}/emergency-numbers`)
export const verifyNumber = (id: string, source: string, valid_days: number) => post(`${P}/emergency-numbers/${id}/verify`, { source, valid_days })
export const cards = () => call<Card[]>(`${P}/knowledge/cards`)
export const reviewCard = (id: string, role: string, decision: string) => post(`${P}/knowledge/cards/${id}/review`, { role, decision })
export const activateCard = (id: string) => post(`${P}/knowledge/cards/${id}/activate`, {})
export const retireCard = (id: string) => post(`${P}/knowledge/cards/${id}/retire`)
export const aggregates = () => call<Aggregates>(`${P}/aggregates`)
export const audit = () => call<AuditRow[]>(`${P}/audit`)

export const ORG_TYPES = ['ngo', 'hospital', 'health_centre', 'government', 'university', 'other'] as const
export const CATEGORIES = ['osc', 'health_facility', 'police_unit', 'legal_aid', 'counselling', 'shelter', 'child_protection', 'disability_support', 'anti_trafficking', 'online_abuse'] as const
export type ServiceFull = {
  id: string; key: string; organisation_id: string; organisation: string; name: string; category: string; summary: string; offers: string; serves: string
  regions: string[]; covers_all_regions: boolean; languages: string[]; access_mode: string; cost: string; hours: string | null; accessibility: string | null
  safe_contact: string[]; how_to_reach: string; locality: string | null; accepts_requests: boolean; status: string
  verified_by: string | null; verified_at: string | null; expires_at: string | null; source: string | null; hidden_reason: string | null
  changed?: string[]; needs_reverification?: boolean
}
export type ServiceInput = Omit<ServiceFull, 'id' | 'key' | 'organisation' | 'status' | 'verified_by' | 'verified_at' | 'expires_at' | 'source' | 'hidden_reason' | 'changed' | 'needs_reverification'>
export type StaffRow = { id: string; organisation_id: string; email: string; display_name: string; active: boolean; totp_enrolled: boolean; locked: boolean }
export type TempCredential = { id: string; email?: string; temporary_password: string; note: string }

export const createOrg = (name: string, org_type: string) => send('POST', `${P}/organisations`, { name, org_type }) as Promise<{ id: string; key: string; status: string }>
export const editOrg = (id: string, body: { name?: string; org_type?: string }) => send('PATCH', `${P}/organisations/${id}`, body) as Promise<{ changed: string[] }>
export const reactivateOrg = (id: string) => post(`${P}/organisations/${id}/reactivate`)
export const getService = (id: string) => call<ServiceFull>(`${P}/services/${id}`)
export const createService = (b: ServiceInput) => send('POST', `${P}/services`, b) as Promise<ServiceFull>
export const editService = (id: string, b: Partial<ServiceInput>) => send('PATCH', `${P}/services/${id}`, b) as Promise<ServiceFull>
export const reactivateService = (id: string) => post(`${P}/services/${id}/reactivate`) as Promise<{ status: string; hidden_reason: string | null }>
export const retireService = (id: string) => post(`${P}/services/${id}/retire`)
export const regions = () => call<{ slug: string; name: string }[]>('/api/v1/regions')
export const staffList = () => call<StaffRow[]>(`${P}/staff`)
export const createStaff = (orgId: string, email: string, display_name: string) => post(`${P}/organisations/${orgId}/staff`, { email, display_name }) as Promise<TempCredential>
export const staffAction = (id: string, action: 'activate' | 'deactivate' | 'unlock') => post(`${P}/staff/${id}/${action}`)
export const resetStaff = (id: string) => post(`${P}/staff/${id}/reset-credentials`) as Promise<TempCredential>

export type Source = { id: string; key: string; title: string; publisher: string; note: string | null; card_count: number }
export type CardFull = {
  id: string; slug: string; language: string; topic: string; title: string; summary: string; body: string; keywords: string
  risk_class: string; status: string; author: string; source_id: string | null; source: { key: string; title: string; publisher: string } | null
  changed?: string[]; unpublished?: boolean
}
export type CardInput = { slug: string; language: string; topic: string; title: string; summary: string; body: string; keywords: string; risk_class: string; source_id: string | null }
export type Decision = { reviewer: string; role: string; decision: string; on: string; applies_to_current_text: boolean }
export const TOPICS = ['understanding', 'partner', 'safety', 'sexual_violence', 'online', 'children', 'work', 'rights', 'support', 'wellbeing', 'kelela'] as const
export const sources = () => call<Source[]>(`${P}/knowledge/sources`)
export const createSource = (b: { key: string; title: string; publisher: string; note: string | null }) => send('POST', `${P}/knowledge/sources`, b) as Promise<Source>
export const editSource = (id: string, b: { title?: string; publisher?: string; note?: string | null }) => send('PATCH', `${P}/knowledge/sources/${id}`, b) as Promise<Source>
export const cardForEdit = (id: string) => call<CardFull>(`${P}/knowledge/cards/${id}/edit`)
export const createCard = (b: CardInput) => send('POST', `${P}/knowledge/cards`, b) as Promise<CardFull>
export const editCard = (id: string, b: Partial<Omit<CardInput, 'slug' | 'language'>>) => send('PATCH', `${P}/knowledge/cards/${id}`, b) as Promise<CardFull>
export const cardHistory = (id: string) => call<Decision[]>(`${P}/knowledge/cards/${id}/history`)
