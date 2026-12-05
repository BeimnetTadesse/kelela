import { describe, expect, it } from 'vitest'
import { facilitiesFor, isDisplayable, telHref, type EmergencyData, type EmergencyNumber } from '../emergency/logic'

const TODAY = '2026-12-04'
const base = { synthetic: false, verified_at: null, expires_at: null }
const verified = { synthetic: false, verified_at: '2026-11-01', expires_at: '2027-01-30' }

describe('isDisplayable (FR-31)', () => {
  it('hides unverified real entries', () => expect(isDisplayable(base, TODAY)).toBe(false))
  it('shows verified unexpired entries', () => expect(isDisplayable(verified, TODAY)).toBe(true))
  it('still shows on the last valid day', () => expect(isDisplayable({ ...verified, expires_at: TODAY }, TODAY)).toBe(true))
  it('hides the day after expiry', () => expect(isDisplayable({ ...verified, expires_at: '2026-12-03' }, TODAY)).toBe(false))
  it('hides half-verified entries', () => {
    expect(isDisplayable({ ...base, verified_at: '2026-11-01' }, TODAY)).toBe(false)
    expect(isDisplayable({ ...base, expires_at: '2027-01-01' }, TODAY)).toBe(false)
  })
  it('shows fictional demo entries (they are labelled when rendered)', () =>
    expect(isDisplayable({ ...base, synthetic: true }, TODAY)).toBe(true))
})

const num = (o: Partial<EmergencyNumber>): EmergencyNumber => ({
  id: '1', group: 'danger_now', label: 'Line', number: '12345', who_answers: null, hours: null,
  verifier: 'V', source: 's', ...verified, ...o,
})

describe('telHref', () => {
  it('links a verified digit-only number', () => expect(telHref(num({ number: '+251 11 123 4567' }), TODAY)).toBe('tel:+251111234567'))
  it('never links a fictional entry', () =>
    expect(telHref(num({ synthetic: true, number: 'DEMO ONLY - NOT A NUMBER' }), TODAY)).toBeNull())
  it('never links an unverified or expired number', () => {
    expect(telHref(num({ verified_at: null, expires_at: null }), TODAY)).toBeNull()
    expect(telHref(num({ expires_at: '2026-01-01' }), TODAY)).toBeNull()
  })
  it('never links text that is not a phone number', () => expect(telHref(num({ number: 'ask at reception' }), TODAY)).toBeNull())
})

describe('facilitiesFor (FR-29: never guess a location)', () => {
  const data = {
    facilities: [
      { id: 'a', region: 'oromia', ...verified, kind: 'osc', name: 'A', details: null, verifier: 'V', source: 's' },
      { id: 'b', region: 'afar', ...verified, kind: 'osc', name: 'B', details: null, verifier: 'V', source: 's' },
    ],
  } as unknown as EmergencyData
  it('returns nothing when no region is chosen', () => expect(facilitiesFor(data, '', TODAY)).toEqual([]))
  it('filters by the chosen region only', () => expect(facilitiesFor(data, 'oromia', TODAY).map((f) => f.name)).toEqual(['A']))
})
