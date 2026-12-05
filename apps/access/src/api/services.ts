// Typed client for the directory API. Search is POST so search text never appears in a URL.
export type Category =
  | 'osc' | 'health_facility' | 'police_unit' | 'legal_aid' | 'counselling'
  | 'shelter' | 'child_protection' | 'disability_support' | 'anti_trafficking' | 'online_abuse'
export type LangCode = 'en' | 'am' | 'om' | 'ti'

export type Verification = { verifier: string; verified_at: string; expires_at: string; source: string }
export type ServiceCard = {
  id: string
  name: string
  organisation: string
  category: Category
  summary: string
  regions: string[]
  covers_all_regions: boolean
  languages: LangCode[]
  access_mode: 'walk_in' | 'appointment' | 'walk_in_or_appointment'
  cost: string
  hours: string | null
  verification: Verification
  synthetic: boolean
}
export type ServiceDetail = ServiceCard & {
  offers: string
  serves: string
  accessibility: string | null
  safe_contact: ('phone_call' | 'sms' | 'in_person')[]
  how_to_reach: string
  locality: string | null
  accepts_requests: boolean
}
export type Region = { slug: string; name: string }
export type SearchFilters = { category: Category | ''; region: string; language: LangCode | ''; q: string }

export class ApiError extends Error {
  status: number
  constructor(status: number) {
    super(`API error ${status}`)
    this.status = status
  }
}

export async function searchServices(f: SearchFilters): Promise<{ count: number; items: ServiceCard[] }> {
  const body: Record<string, string> = {}
  if (f.category) body.category = f.category
  if (f.region) body.region = f.region
  if (f.language) body.language = f.language
  if (f.q.trim()) body.q = f.q.trim()
  const r = await fetch('/api/v1/services/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new ApiError(r.status)
  return r.json()
}

export async function getService(id: string): Promise<ServiceDetail> {
  const r = await fetch(`/api/v1/services/${encodeURIComponent(id)}`)
  if (!r.ok) throw new ApiError(r.status)
  return r.json()
}

export async function getRegions(): Promise<Region[]> {
  const r = await fetch('/api/v1/regions')
  if (!r.ok) throw new ApiError(r.status)
  return r.json()
}
