// What a contact request may contain. Shared by the website and the mobile app, so that both send exactly the
// same fields: only what she chose to share.
export type Draft = {
  method: string; window: string; detail: string
  shareLanguage: boolean; language: string
  shareRegion: boolean; region: string
  shareAlias: boolean; alias: string
  extra: string // value of the one service-specific field (if any)
}
export const EMPTY: Draft = { method: '', window: '', detail: '', shareLanguage: false, language: 'en', shareRegion: false, region: '', shareAlias: false, alias: '', extra: '' }
export const EXTRA_BY_CATEGORY: Record<string, string> = { legal_aid: 'case_type', counselling: 'appointment_slot', osc: 'pre_arrival_window' }

export function buildPayload(d: Draft, category: string): Record<string, string> {
  const p: Record<string, string> = { contact_method: d.method, contact_window: d.window }
  if (d.method !== 'in_person' && d.detail.trim()) p.contact_detail = d.detail.trim()
  if (d.shareLanguage) p.language = d.language
  if (d.shareRegion && d.region) p.region = d.region
  if (d.shareAlias && d.alias.trim()) p.alias = d.alias.trim()
  const ek = EXTRA_BY_CATEGORY[category]
  if (ek && d.extra) p[ek] = d.extra
  return p
}

export function isValid(d: Draft): boolean {
  const needsDetail = d.method === 'phone_call' || d.method === 'sms'
  return !!d.method && !!d.window && (!needsDetail || /^[0-9+ ]{5,20}$/.test(d.detail.trim())) &&
    (!d.shareAlias || /^[A-Za-zሀ-፿' -]{1,40}$/.test(d.alias.trim())) && (!d.shareRegion || !!d.region)
}
