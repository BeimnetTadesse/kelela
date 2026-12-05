import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { todayISO } from '../emergency/logic'

const html = readFileSync(resolve(__dirname, '../../emergency.html'), 'utf-8')
const bodyHtml = html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/<body[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/g, '')

const today = todayISO()
const plusDays = (n: number) => todayISO(new Date(Date.now() + n * 86400000))
const verified = { synthetic: false, verified_at: plusDays(-5), expires_at: plusDays(60), verifier: 'Test Verifier', source: 's' }

function data(over: Record<string, unknown> = {}) {
  return {
    schema: 1,
    generated_on: today,
    includes_synthetic: true,
    regions: [{ slug: 'oromia', name: 'Oromia' }, { slug: 'afar', name: 'Afar' }],
    numbers: [
      { id: '1', group: 'danger_now', label: 'Verified test line', number: '5551234', who_answers: 'Test desk', hours: '24h', ...verified },
      { id: '2', group: 'danger_now', label: 'Expired line', number: '7770000', who_answers: null, hours: null, ...verified, expires_at: plusDays(-1) },
      { id: '3', group: 'talk_to_person', label: 'Unverified line', number: '8880000', who_answers: null, hours: null, synthetic: false, verified_at: null, expires_at: null, verifier: null, source: 's' },
      { id: '4', group: 'talk_to_person', label: 'FICTIONAL demo: advice line', number: 'DEMO ONLY - NOT A NUMBER', who_answers: null, hours: null, synthetic: true, verified_at: null, expires_at: null, verifier: null, source: 'demo' },
    ],
    facilities: [
      { id: 'f1', region: 'oromia', kind: 'osc', name: 'Verified test OSC', details: null, ...verified },
      { id: 'f2', region: 'afar', kind: 'health_facility', name: 'FICTIONAL Demo Clinic', details: 'Not a real place.', synthetic: true, verified_at: null, expires_at: null, verifier: null, source: 'demo' },
    ],
    ...over,
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0))
async function load(fetchImpl: typeof fetch) {
  vi.resetModules()
  document.body.innerHTML = bodyHtml
  vi.stubGlobal('fetch', fetchImpl)
  await import('../emergency/main')
  await flush()
  await flush()
}
const ok = (body: unknown) => vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))) as unknown as typeof fetch
const q = (s: string) => document.querySelector(s)
const all = (s: string) => Array.from(document.querySelectorAll(s))

beforeEach(() => {
  sessionStorage.clear()
  document.body.innerHTML = ''
})

describe('emergency page with data (FR-26..FR-31)', () => {
  it('shows verified numbers with a phone link plus verifier and dates', async () => {
    await load(ok(data()))
    const link = q('#danger-list a') as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('tel:5551234')
    expect(q('#danger-list')?.textContent).toContain('Checked by Test Verifier')
  })

  it('hides expired and unverified numbers even if a stale or tampered file contains them', async () => {
    await load(ok(data()))
    const text = document.body.textContent ?? ''
    expect(text).not.toContain('Expired line')
    expect(text).not.toContain('7770000')
    expect(text).not.toContain('Unverified line')
    expect(text).not.toContain('8880000')
  })

  it('labels fictional entries and never makes them callable', async () => {
    await load(ok(data()))
    const talk = q('#talk-list')!
    expect(talk.textContent).toContain('FICTIONAL DEMO ENTRY')
    expect(talk.querySelectorAll('a')).toHaveLength(0)
    expect(new Set(all('a[href^="tel:"]').map((a) => a.getAttribute('href')))).toEqual(new Set(['tel:5551234'])) // only the verified one
  })

  it('shows the generic instruction when nothing verified is available', async () => {
    await load(ok(data({ numbers: [] })))
    expect(q('#danger-none')?.classList.contains('hidden')).toBe(false)
    expect(q('#danger-generic')?.textContent).toMatch(/nearest police unit or hospital/)
    expect(all('a[href^="tel:"]')).toHaveLength(0)
  })

  it('keeps the "no verified number" note when only a fictional entry exists', async () => {
    await load(ok(data({ numbers: [data().numbers[3]] })))
    expect(q('#talk-list')?.textContent).toContain('FICTIONAL DEMO ENTRY')
    expect(q('#talk-none')?.classList.contains('hidden')).toBe(false)
  })

  it('hides the note once a real verified number exists', async () => {
    await load(ok(data()))
    expect(q('#danger-none')?.classList.contains('hidden')).toBe(true)
  })

  it('region choice lists places locally: no new request, no storage, no location asked', async () => {
    const geo = { getCurrentPosition: vi.fn(), watchPosition: vi.fn() }
    Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true })
    const f = ok(data())
    await load(f)
    expect(q('#nearby-mount')?.textContent).not.toContain('Verified test OSC') // nothing until she chooses
    const select = q('#region') as HTMLSelectElement
    select.value = 'oromia'
    select.dispatchEvent(new Event('change'))
    expect(q('#nearby-mount')?.textContent).toContain('Verified test OSC')
    expect((f as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1)
    expect(sessionStorage.length).toBe(0)
    expect(geo.getCurrentPosition).not.toHaveBeenCalled()
    expect(geo.watchPosition).not.toHaveBeenCalled()
  })

  it('says so when a region has no listed place', async () => {
    await load(ok(data({ facilities: [] })))
    const select = q('#region') as HTMLSelectElement
    select.value = 'afar'
    select.dispatchEvent(new Event('change'))
    expect(q('#nearby-mount')?.textContent).toContain('No verified place is listed here')
  })
})

describe('independence from the API and the database (FR-26, NFR-19)', () => {
  it('makes exactly one request: the static JSON file, never /api', async () => {
    const f = ok(data())
    await load(f)
    const calls = (f as unknown as ReturnType<typeof vi.fn>).mock.calls as unknown as [string][]
    expect(calls.map((c) => c[0])).toEqual(['/emergency-data.json'])
  })

  it('keeps full generic safety content when the data file cannot be loaded', async () => {
    await load(vi.fn(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch)
    expect(q('#load-note')?.classList.contains('hidden')).toBe(false)
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/nearest police unit or hospital/)
    expect(text).toMatch(/still worth going later/)
    expect(text).toMatch(/Go to the nearest hospital or health facility/)
    expect(all('a[href^="tel:"]')).toHaveLength(0)
  })

  it('treats malformed data as unavailable', async () => {
    await load(ok({ schema: 99 }))
    expect(q('#load-note')?.classList.contains('hidden')).toBe(false)
  })

  it('the page source never references the API, accounts or a location', () => {
    expect(html).not.toMatch(/\/api\//)
    // No credentials or free-text inputs, and no geolocation use anywhere in the page's code.
    expect(html).not.toMatch(/<input|<textarea|type="password"/i)
    for (const f of ['logic.ts', 'render.ts', 'main.ts']) {
      expect(readFileSync(resolve(__dirname, '../emergency', f), 'utf-8')).not.toMatch(/geolocation|\/api\//)
    }
  })
})

describe('honest content (FR-27, FR-28, FR-30, NFR-14)', () => {
  it('has the required wording and does not invent a text-message channel', () => {
    const t = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(t).toMatch(/does not watch, track, send help to, or contact anyone for you/)
    expect(t).toMatch(/If there has been sexual violence, go as soon as you can\. It is still worth going later\./)
    expect(t).toMatch(/not an emergency service/)
    expect(t).not.toMatch(/100% private|you are safe|help is on the way|we will send/i)
  })
})

describe('quick exit on the emergency page', () => {
  it('leaves to an ordinary website', async () => {
    const replace = vi.fn()
    Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true })
    await load(ok(data()))
    ;(q('#quick-exit') as HTMLButtonElement).click()
    expect(replace).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\//))
  })
})

describe('action cards (Get help now redesign)', () => {
  const cardData = () => data({
    numbers: [
      { id: 'p', group: 'danger_now', kind: 'police', label: 'Verified police line', number: '5551234', who_answers: 'Test desk', hours: '24h', ...verified },
      { id: 'a', group: 'danger_now', kind: 'ambulance', label: 'Verified ambulance line', number: '5559999', who_answers: null, hours: null, ...verified },
      { id: 'h', group: 'talk_to_person', kind: 'helpline', label: 'Verified helpline', number: '5557777', who_answers: null, hours: 'Weekdays', ...verified },
      { id: 'd', group: 'talk_to_person', kind: 'helpline', label: 'FICTIONAL demo: advice line', number: 'DEMO ONLY - NOT A NUMBER', who_answers: null, hours: null, synthetic: true, verified_at: null, expires_at: null, verifier: null, source: 'demo' },
    ],
    facilities: [
      { id: 'f1', region: 'oromia', kind: 'osc', name: 'Verified test OSC', details: null, ...verified },
      { id: 'f2', region: 'oromia', kind: 'police_unit', name: 'Verified test police unit', details: null, ...verified },
    ],
  })

  it('puts each contact on its own card, one tap to call', async () => {
    await load(ok(cardData()))
    expect((q('#danger-list a') as HTMLAnchorElement).getAttribute('href')).toBe('tel:5551234')
    expect((q('#medical-numbers a') as HTMLAnchorElement).getAttribute('href')).toBe('tel:5559999')
    expect((q('#talk-list a') as HTMLAnchorElement).getAttribute('href')).toBe('tel:5557777')
    expect(q('#danger-list')?.textContent).not.toContain('ambulance')
    expect(q('#medical-numbers')?.textContent).toContain('ambulance')
  })

  it('a region choice lists police units and medical places, with no request or storage', async () => {
    const f = ok(cardData())
    await load(f)
    const select = q('#region') as HTMLSelectElement
    select.value = 'oromia'
    select.dispatchEvent(new Event('change'))
    const text = q('#nearby-mount')?.textContent ?? ''
    expect(text).toContain('Verified test police unit')
    expect(text).toContain('Verified test OSC')
    expect((f as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1)
    expect(sessionStorage.length).toBe(0)
  })

  it('the fictional helpline has a demo button that explains itself and dials nothing', async () => {
    await load(ok(cardData()))
    const demo = Array.from(document.querySelectorAll('#talk-list button')).find((b) => b.textContent?.includes('demo')) as HTMLButtonElement
    expect(demo).toBeTruthy()
    const note = demo.nextElementSibling as HTMLElement
    expect(note.classList.contains('hidden')).toBe(true)
    demo.click()
    expect(note.classList.contains('hidden')).toBe(false)
    expect(note.textContent).toMatch(/nothing is dialled/)
    expect(new Set(all('a[href^="tel:"]').map((a) => a.getAttribute('href')))).toEqual(new Set(['tel:5551234', 'tel:5559999', 'tel:5557777'])) // never the fictional one
    expect(all('#quick-calls a[href^="tel:"]')).toHaveLength(3) // one call button per kind, at the top
  })

  it('works without the data file: the cards and the guidance are plain HTML', async () => {
    await load(vi.fn(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch)
    expect(all('section[id^="card-"]').map((c) => c.id)).toEqual(['card-police', 'card-medical', 'card-talk'])
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/What to say/)
    expect(all('a[href^="tel:"]')).toHaveLength(0)
    expect(document.querySelector('input[type="text"], input[type="password"], form')).toBeNull() // no form, no login
  })

  it('an older data file without kind still shows danger numbers on the police card', async () => {
    await load(ok(data()))
    expect(q('#danger-list')?.textContent).toContain('Verified test line')
  })
})
