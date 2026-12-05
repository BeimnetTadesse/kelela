// Pure rules for the static emergency page (FR-27, FR-28, FR-31). No DOM here, so it is easy to test.
// These mirror backend/app/modules/emergency/service.py. The browser re-checks expiry by date
// so an old exported file can never keep showing an expired number.

export type Verifiable = {
  synthetic: boolean
  verified_at: string | null
  expires_at: string | null
}
export type EmergencyNumber = Verifiable & {
  id: string
  group: 'danger_now' | 'talk_to_person'
  kind?: 'police' | 'ambulance' | 'helpline' | 'counselling' | null
  label: string
  number: string
  who_answers: string | null
  hours: string | null
  verifier: string | null
  source: string
}
export type Facility = Verifiable & {
  id: string
  region: string
  kind: 'osc' | 'health_facility' | 'police_unit' | 'counselling' | 'legal_aid' | 'shelter'
  name: string
  details: string | null
  /** Optional map position. Absent or null when none is known: never guessed. */
  lat?: number | null
  lon?: number | null
  verifier: string | null
  source: string
}
export type EmergencyData = {
  schema: number
  generated_on: string
  includes_synthetic: boolean
  regions: { slug: string; name: string }[]
  numbers: EmergencyNumber[]
  facilities: Facility[]
}

export function todayISO(now: Date = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

/** Real entries need a completed, unexpired verification. Fictional demo entries are shown (labelled). */
export function isDisplayable(e: Verifiable, today: string): boolean {
  if (e.synthetic) return true
  return !!e.verified_at && !!e.expires_at && e.expires_at >= today // ISO dates compare as strings
}

/** A phone link only for real, displayable, digit-only numbers. Never for a fictional entry. */
export function telHref(n: EmergencyNumber, today: string): string | null {
  if (n.synthetic || !isDisplayable(n, today)) return null
  const digits = n.number.replace(/[\s()-]/g, '')
  return /^\+?[0-9]{3,15}$/.test(digits) ? `tel:${digits}` : null
}

export function numbersFor(data: EmergencyData, group: EmergencyNumber['group'], today: string): EmergencyNumber[] {
  return data.numbers.filter((n) => n.group === group && isDisplayable(n, today))
}

/** Which card a number belongs to. An old file without `kind` keeps the old grouping (danger = police card). */
export type Card = 'police' | 'medical' | 'talk'
export function numbersForCard(data: EmergencyData, card: Card, today: string): EmergencyNumber[] {
  const inCard = (n: EmergencyNumber) =>
    card === 'talk' ? n.group === 'talk_to_person' : card === 'medical' ? n.group === 'danger_now' && n.kind === 'ambulance' : n.group === 'danger_now' && n.kind !== 'ambulance'
  return data.numbers.filter((n) => inCard(n) && isDisplayable(n, today))
}

/** Places for a chosen region. No region chosen means no list (we never guess a location). */
export function facilitiesFor(data: EmergencyData, region: string, today: string, kinds?: Facility['kind'][]): Facility[] {
  if (!region) return []
  return data.facilities.filter((f) => f.region === region && isDisplayable(f, today) && (!kinds || kinds.includes(f.kind)))
}

/** Only a complete, in-range position counts. Anything else means "no map position". */
export function hasPosition(f: Facility): f is Facility & { lat: number; lon: number } {
  return typeof f.lat === 'number' && typeof f.lon === 'number' && Number.isFinite(f.lat) && Number.isFinite(f.lon) && Math.abs(f.lat) <= 90 && Math.abs(f.lon) <= 180
}

export function isEmergencyData(x: unknown): x is EmergencyData {
  const d = x as EmergencyData
  return !!d && d.schema === 1 && Array.isArray(d.numbers) && Array.isArray(d.facilities) && Array.isArray(d.regions)
}
