import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { byDistance, canDirect, directionsUrl, fitZoom, formatKm, fromPx, haversineKm, toPx } from '../emergency/geo'
import { type Facility, hasPosition, todayISO } from '../emergency/logic'
import { enFeatures } from '../emergency/features'

const html = readFileSync(resolve(__dirname, '../../emergency.html'), 'utf-8')
const bodyHtml = html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/<body[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/g, '')
const today = todayISO()
const plusDays = (n: number) => todayISO(new Date(Date.now() + n * 86400000))
const verified = { synthetic: false, verified_at: plusDays(-5), expires_at: plusDays(60), verifier: 'Test Verifier', source: 's' }
const demo = { synthetic: true, verified_at: null, expires_at: null, verifier: null, source: 'demo' }

// Test places around Addis Ababa, plus one fictional sample entry in Afar.
const data = () => ({
  schema: 1,
  generated_on: today,
  includes_synthetic: true,
  regions: [{ slug: 'addis-ababa', name: 'Addis Ababa' }, { slug: 'afar', name: 'Afar' }],
  numbers: [{ id: 'n1', group: 'danger_now', kind: 'police', label: 'Verified police line', number: '5551234', who_answers: null, hours: null, ...verified }],
  facilities: [
    { id: 'r1', region: 'addis-ababa', kind: 'health_facility', name: 'Verified Test Clinic', details: null, lat: 9.04, lon: 38.75, ...verified },
    { id: 'r2', region: 'addis-ababa', kind: 'police_unit', name: 'Verified Test Police Unit', details: null, lat: 9.1, lon: 38.8, ...verified },
    { id: 'r3', region: 'addis-ababa', kind: 'osc', name: 'Verified Test OSC without position', details: null, ...verified },
    { id: 'c1', region: 'addis-ababa', kind: 'counselling', name: 'Test Counselling Centre', details: null, lat: 9.05, lon: 38.76, ...verified },
    { id: 'l1', region: 'addis-ababa', kind: 'legal_aid', name: 'Test Legal Aid Office', details: null, ...verified },
    { id: 'h1', region: 'addis-ababa', kind: 'shelter', name: 'Test Safe Shelter', details: null, ...verified },
    { id: 's1', region: 'afar', kind: 'health_facility', name: 'FICTIONAL Demo Clinic, Afar', details: 'Not a real place.', lat: 11.79, lon: 41.01, ...demo },
  ],
})

const listing = { synthetic: false, verified_at: plusDays(-1), expires_at: plusDays(89), verifier: 'public listing', source: 'Public listing (test).' }
const osm = { synthetic: false, verified_at: plusDays(-1), expires_at: plusDays(89), verifier: 'OpenStreetMap listing', source: 'OpenStreetMap contributors (ODbL), test.' }
function realish() {
  return {
    schema: 1,
    generated_on: today,
    includes_synthetic: false,
    regions: [{ slug: 'addis-ababa', name: 'Addis Ababa' }],
    numbers: [
      { id: 'a', group: 'danger_now', kind: 'police', label: 'Police', number: '991', who_answers: null, hours: null, ...listing },
      { id: 'b', group: 'danger_now', kind: 'ambulance', label: 'Ambulance', number: '907', who_answers: null, hours: null, ...listing },
      { id: 'c', group: 'talk_to_person', kind: 'helpline', label: 'National GBV hotline', number: '7711', who_answers: null, hours: null, ...listing },
    ],
    facilities: [
      { id: 'o1', region: 'addis-ababa', kind: 'health_facility', name: 'Tirunesh Dibaba Hospital', details: null, lat: 8.87797, lon: 38.78962, ...osm },
      { id: 'o2', region: 'addis-ababa', kind: 'police_unit', name: 'Akaki Police Station', details: null, lat: 8.8675, lon: 38.78913, ...osm },
      { id: 'o3', region: 'addis-ababa', kind: 'health_facility', name: 'Tikur Anbessa Hospital', details: null, lat: 9.02032, lon: 38.74959, ...osm },
    ],
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0))
async function load(body: unknown = data(), opts: { lang?: string } = {}) {
  vi.resetModules()
  document.body.innerHTML = bodyHtml
  if (opts.lang) sessionStorage.setItem('kelela.lang', opts.lang)
  const f = vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })))
  vi.stubGlobal('fetch', f)
  await import('../emergency/main')
  // Wait until the page has finished starting (the language file loads asynchronously).
  for (let i = 0; i < 100 && !q('#nearby-mount').firstChild; i++) await flush()
  return f
}
const q = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T
const all = (s: string) => Array.from(document.querySelectorAll(s)) as HTMLElement[]
const click = async (e: Element) => {
  e.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flush()
  await flush()
}
async function pickRegion(slug: string) {
  const sel = q<HTMLSelectElement>('#region')
  sel.value = slug
  sel.dispatchEvent(new Event('change'))
  await flush()
}
function geo(impl: (ok: PositionCallback, err: PositionErrorCallback) => void) {
  const g = { getCurrentPosition: vi.fn(impl), watchPosition: vi.fn() }
  Object.defineProperty(navigator, 'geolocation', { value: g, configurable: true })
  return g
}
const at = (lat: number, lon: number) => (ok: PositionCallback) => ok({ coords: { latitude: lat, longitude: lon } } as GeolocationPosition)
const clipboard = (writeText: () => Promise<void>) => Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
const fetchCalls = (f: unknown) => (f as { mock: { calls: [string, RequestInit?][] } }).mock.calls

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('geometry helpers', () => {
  it('measures real distances', () => {
    const km = haversineKm({ lat: 9.03, lon: 38.74 }, { lat: 8.54, lon: 39.27 }) // Addis Ababa to Adama, about 80 km
    expect(km).toBeGreaterThan(70)
    expect(km).toBeLessThan(90)
    expect(haversineKm({ lat: 1, lon: 1 }, { lat: 1, lon: 1 })).toBe(0)
  })
  it('converts between points and map pixels both ways (Web Mercator)', () => {
    const p = { lat: 8.8847, lon: 38.8091 }
    const px = toPx(p, 15)
    const back = fromPx(px.x, px.y, 15)
    expect(Math.abs(back.lat - p.lat)).toBeLessThan(1e-6)
    expect(Math.abs(back.lon - p.lon)).toBeLessThan(1e-6)
    expect(toPx({ lat: 9.1, lon: 38.1 }, 12).y).toBeLessThan(toPx({ lat: 9, lon: 38.1 }, 12).y) // north is up
    expect(toPx({ lat: 9, lon: 38.2 }, 12).x).toBeGreaterThan(toPx({ lat: 9, lon: 38.1 }, 12).x) // east is right
  })
  it('sorts nearest first and formats distances', () => {
    const list = byDistance([{ lat: 9.5, lon: 38 }, { lat: 9.01, lon: 38 }], { lat: 9, lon: 38 })
    expect(list[0]?.lat).toBe(9.01)
    expect(formatKm(0.42)).toBe('420 m')
    expect(formatKm(3.14)).toBe('3.1 km')
    expect(formatKm(48.7)).toBe('49 km')
  })
  it('picks the closest zoom that still shows every point', () => {
    expect(fitZoom([{ lat: 9, lon: 38 }, { lat: 9.001, lon: 38 }], 360, 352)).toBe(16)
    const wide = fitZoom([{ lat: 8.9, lon: 38.7 }, { lat: 9.1, lon: 38.9 }], 360, 352)
    expect(wide).toBeLessThan(13)
    expect(wide).toBeGreaterThanOrEqual(9)
  })
  it('only counts complete, in-range positions, and never offers directions to a sample entry', () => {
    const base = { id: 'x', region: 'r', kind: 'osc', name: 'n', details: null } as const
    const real = { ...base, ...verified, lat: 9, lon: 38 } as Facility
    expect(hasPosition(real)).toBe(true)
    expect(hasPosition({ ...real, lon: null })).toBe(false)
    expect(hasPosition({ ...real, lat: 99 })).toBe(false)
    expect(hasPosition({ ...real, lat: undefined, lon: undefined })).toBe(false)
    expect(canDirect(real)).toBe(true)
    expect(canDirect({ ...real, ...demo })).toBe(false)
    expect(directionsUrl({ ...real, lat: 9.1, lon: 38.2 } as never)).toBe('https://www.google.com/maps/dir/?api=1&destination=9.10000,38.20000&travelmode=driving')
  })
})

describe('nearby help: region, location, list', () => {
  it('asks for no location by itself, only when the button is tapped', async () => {
    const g = geo(at(9.03, 38.74))
    await load()
    expect(g.getCurrentPosition).not.toHaveBeenCalled()
    expect(g.watchPosition).not.toHaveBeenCalled()
    expect(q('#nearby-mount').textContent).toContain(enFeatures.mapChoose)
    expect(all('[data-map]')).toHaveLength(1) // always beside the list
    expect(all('[data-marker]')).toHaveLength(0) // but no places until she chooses
    await click(q('#locate'))
    expect(g.getCurrentPosition).toHaveBeenCalledTimes(1)
    expect(g.watchPosition).not.toHaveBeenCalled()
  })

  it('a region choice lists places but puts no pin on the map', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('addis-ababa')
    const rows = all('#nearby-mount ul li').map((b) => b.textContent ?? '')
    expect(rows).toHaveLength(6)
    expect(rows.join(' ')).toContain('Verified Test OSC without position')
    expect(all('[data-map]')).toHaveLength(1)
    expect(all('[data-marker]')).toHaveLength(0) // no pins until she asks for one
    expect(all('[data-you]')).toHaveLength(0)
    expect(all('[data-key^="s-"]')).toHaveLength(3) // each of them has Show on map
    expect(q('#nearby-mount').textContent).toContain(enFeatures.noPosition)
    expect(q('#nearby-mount').textContent).not.toContain(' away')
  })

  it('with a location: nearest first with distances, nothing stored or sent', async () => {
    geo(at(9.03, 38.74))
    const f = await load()
    await click(q('#locate'))
    const rows = all('#nearby-mount ul li').map((b) => b.textContent ?? '')
    expect(rows[0]).toContain('Verified Test Clinic')
    expect(rows[0]).toMatch(/\d(\.\d)? km away|\d+ m away/)
    expect(rows[1]).toContain('Test Counselling Centre')
    expect(rows[2]).toContain('Verified Test Police Unit')
    expect(rows.some((r) => r.includes('without position'))).toBe(false)
    expect(q('#loc-status').textContent).toBe(enFeatures.locOn)
    expect(fetchCalls(f)).toHaveLength(1)
    expect(sessionStorage.length).toBe(0)
    expect(localStorage.length).toBe(0)
    expect(document.documentElement.outerHTML).not.toContain('38.74')
  })

  it.each([
    [1, enFeatures.locDenied],
    [2, enFeatures.locUnavailable],
    [3, enFeatures.locTimeout],
  ])('location error %i is explained and the region choice still works', async (code, text) => {
    geo((_ok, err) => err({ code, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError))
    await load()
    await click(q('#locate'))
    expect(q('#loc-status').textContent).toBe(text)
    expect(q('#locate')).not.toBeNull()
    await pickRegion('addis-ababa')
    expect(all('#nearby-mount ul li')).toHaveLength(6)
  })

  it('says so when the browser has no location support', async () => {
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true })
    await load()
    await click(q('#locate'))
    expect(q('#loc-status').textContent).toBe(enFeatures.locNone)
  })

  it('stopping forgets the position', async () => {
    geo(at(9.03, 38.74))
    await load()
    await click(q('#locate'))
    await click(q('[data-key="stop-location"]'))
    expect(q('#loc-status').classList.contains('hidden')).toBe(true)
    expect(q('#nearby-mount').textContent).toContain(enFeatures.mapChoose)
  })

  it('Show on map focuses the place and shows its details and route links', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('addis-ababa')
    await click(q('[data-key="s-r1"]'))
    const detail = q('#place-detail')
    expect(detail.textContent).toContain('Verified Test Clinic')
    expect(detail.textContent).toContain('Checked by Test Verifier')
    expect(detail.textContent).toContain(enFeatures.noPhone)
    expect(detail.textContent).toContain(enFeatures.noAddress)
    expect(all('[data-marker]').map((m) => m.dataset.marker)).toEqual(['r1']) // only the one she asked for
    expect(q('[data-key="s-r1"]').getAttribute('aria-pressed')).toBe('true')
    expect((q('[data-map] img').dataset.tile ?? '').startsWith('16/')).toBe(true) // zoomed in on it
    const dir = detail.querySelector('a[href^="https://www.google.com/maps/dir/"]') as HTMLAnchorElement
    expect(dir.href).toContain('destination=9.04000,38.75000')
    expect(dir.target).toBe('_blank')
    expect(dir.rel).toContain('noopener')
    expect(dir.href).not.toMatch(/origin/)
    expect(q('[data-map]').textContent).toContain('© OpenStreetMap contributors')
  })

  it('choosing another place moves the single pin; it stays when a filter hides the place from the list', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('addis-ababa')
    await click(q('[data-key="s-r1"]'))
    await click(q('[data-key="s-r2"]'))
    expect(all('[data-marker]').map((m) => m.dataset.marker)).toEqual(['r2'])
    await click(q('[data-key="f-medical"]'))
    expect(all('[data-marker]').map((m) => m.dataset.marker)).toEqual(['r2'])
    expect(q('#place-detail').textContent).toContain('Verified Test Police Unit')
    await pickRegion('afar') // another region: start again
    expect(all('[data-marker]')).toHaveLength(0)
  })

  it('a place without a position shows its details, with no pin and no directions', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('addis-ababa')
    await click(q('[data-key="l-r3"]'))
    expect(all('[data-marker]')).toHaveLength(0)
    expect(q('#place-detail a')).toBeNull()
    expect(q('#place-detail').textContent).toContain(enFeatures.noDirections)
  })

  it('with a location the map also shows where the visitor is', async () => {
    geo(at(9.03, 38.74))
    await load()
    await click(q('#locate'))
    expect(all('[data-you]')).toHaveLength(1)
  })

  it('a fictional entry is labelled and never gets directions or a map', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('afar')
    await click(q('[data-key="l-s1"]'))
    const detail = q('#place-detail')
    expect(detail.textContent).toContain('FICTIONAL DEMO ENTRY')
    expect(detail.querySelector('a')).toBeNull()
    expect(all('[data-marker]')).toHaveLength(0)
    expect(all('[data-key^="s-"]')).toHaveLength(0)
  })

  it('filters by kind, and only offers kinds that have places', async () => {
    geo(at(0, 0))
    await load()
    await pickRegion('addis-ababa')
    expect(all('[data-key^="f-"]').map((b) => b.dataset.key)).toEqual(['f-all', 'f-medical', 'f-police', 'f-counselling', 'f-legal_aid', 'f-shelter'])
    await click(q('[data-key="f-police"]'))
    expect(all('#nearby-mount ul li')).toHaveLength(1)
    await click(q('[data-key="f-counselling"]'))
    expect(all('#nearby-mount ul li').map((b) => b.textContent).join(' ')).toContain('Test Counselling Centre')
    await click(q('[data-key="f-legal_aid"]'))
    expect(all('#nearby-mount ul li').map((b) => b.textContent).join(' ')).toContain('Test Legal Aid')
    await click(q('[data-key="f-shelter"]'))
    expect(all('#nearby-mount ul li')).toHaveLength(1)
    await click(q('[data-key="f-medical"]'))
    expect(all('#nearby-mount ul li')).toHaveLength(2)
    await click(q('[data-key="f-all"]'))
    expect(all('#nearby-mount ul li')).toHaveLength(6)
    await pickRegion('afar')
    expect(all('[data-key^="f-"]').map((b) => b.dataset.key)).toEqual(['f-all', 'f-medical']) // no empty filters
  })

  it('explains an empty region', async () => {
    geo(at(0, 0))
    const d = data()
    d.facilities = []
    await load(d)
    await pickRegion('afar')
    expect(q('#nearby-mount').textContent).toContain(enFeatures.noPlaces)
  })

  it('copies the place name', async () => {
    geo(at(0, 0))
    const writeText = vi.fn(() => Promise.resolve())
    clipboard(writeText)
    await load()
    await pickRegion('addis-ababa')
    await click(q('[data-key="s-r1"]'))
    await click(q('[data-key="copy-name"]'))
    expect(writeText).toHaveBeenCalledWith('Verified Test Clinic')
    expect(q('#copy-note').textContent).toBe(enFeatures.copied)
  })
})

describe('calling and the copy fallback', () => {
  it('verified numbers get a tel link and a copy button; the note explains devices that cannot call', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    clipboard(writeText)
    await load()
    expect(q<HTMLAnchorElement>('#danger-list a').getAttribute('href')).toBe('tel:5551234')
    expect(q('#call-note').textContent).toMatch(/computer or tablet they may do nothing/)
    await click(all('#danger-list button').find((b) => b.textContent === enFeatures.copyNumber)!)
    expect(writeText).toHaveBeenCalledWith('5551234')
  })

  it('reports a failed copy honestly', async () => {
    clipboard(() => Promise.reject(new Error('no')))
    document.execCommand = vi.fn(() => false)
    await load()
    await click(all('#danger-list button').find((b) => b.textContent === enFeatures.copyNumber)!)
    expect(q('#danger-list [role="status"]').textContent).toBe(enFeatures.copyFailed)
  })
})

describe('translations of the interactive parts', () => {
  it.each(['am', 'om', 'ti', 'ar'])('%s overrides every interactive string and the templates', async (lang) => {
    const mod = (await import(`../emergency/locales/${lang}.ts`)).default
    for (const key of Object.keys(enFeatures)) expect(mod.features[key], key).toBeTruthy()
    expect(mod.features.copyNumber).not.toBe(enFeatures.copyNumber)
    expect(mod.features.listed).not.toBe(enFeatures.listed)
  })
  it('the page language reaches the new controls', async () => {
    await load(data(), { lang: 'am' })
    expect(q('#locate').textContent).toBe((await import('../emergency/locales/am')).default.features.useLocation)
  })
})

describe('privacy of the page code', () => {
  it('only the nearby module asks for a location, and nothing stores or sends what is typed or found', () => {
    const read = (f: string) => readFileSync(resolve(__dirname, '../emergency', f), 'utf-8')
    for (const f of ['tilemap.ts', 'geo.ts', 'render.ts', 'main.ts', 'logic.ts', 'clipboard.ts']) expect(read(f), f).not.toMatch(/geolocation/)
    expect(read('nearby.ts')).toContain('getCurrentPosition')
    expect(read('nearby.ts')).not.toMatch(/watchPosition/)
    for (const f of ['nearby.ts', 'tilemap.ts']) expect(read(f), f).not.toMatch(/localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/)
    expect(html).not.toMatch(/<form|type="password"|<input/i)
  })
})

describe('the real map (OpenStreetMap pictures), beside the list', () => {
  async function openMapFor(id: string, body: unknown = data()) {
    await load(body)
    await pickRegion('addis-ababa')
    await click(q(`[data-key="s-${id}"]`))
  }

  it('draws picture tiles from OpenStreetMap, sends the site address as referrer, and shows the credit', async () => {
    geo(at(0, 0))
    const f = await load()
    await pickRegion('addis-ababa')
    const tiles = all('[data-map] img')
    expect(tiles.length).toBeGreaterThan(1)
    for (const t of tiles) {
      expect((t as HTMLImageElement).src).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/)
      expect((t as HTMLImageElement).referrerPolicy).toBe('origin') // OSM blocks tile requests with no referrer at all
    }
    expect(q('[data-map]').textContent).toContain('© OpenStreetMap contributors')
    expect(q('#map-mount').textContent).toContain(enFeatures.mapNote)
    expect(fetchCalls(f).map((c) => c[0])).toEqual(['/emergency-data.json'])
  })

  it('zoom buttons and the keyboard change the tile zoom; arrow keys move the map', async () => {
    geo(at(0, 0))
    await openMapFor('r1')
    const zoomOf = () => Number((q('[data-map] img').dataset.tile ?? '').split('/')[0])
    const z0 = zoomOf()
    await click(q('[data-key="zoom-in"]'))
    expect(zoomOf()).toBe(z0 + 1)
    await click(q('[data-key="zoom-out"]'))
    await click(q('[data-key="zoom-out"]'))
    expect(zoomOf()).toBe(z0 - 1)
    const left = q('[data-marker="r1"]').style.left
    q('[data-map]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(q('[data-marker="r1"]').style.left).not.toBe(left)
    q('[data-map]').dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }))
    expect(zoomOf()).toBe(z0)
  })

  it('a located visitor near Akaki Kality gets the nearest real places in a list, including Tirunesh Dibaba Hospital', async () => {
    geo(at(8.882, 38.795))
    await load(realish())
    await click(q('#locate'))
    const rows = all('#nearby-mount ul li').map((b) => b.textContent ?? '')
    expect(rows[0]).toContain('Tirunesh Dibaba Hospital')
    expect(rows[0]).toMatch(/km away|m away/)
    expect(all('[data-you]')).toHaveLength(1) // her position, now that she shared it
    expect(all('[data-marker]')).toHaveLength(0)
    await click(q('[data-key="s-o1"]'))
    expect(all('[data-you]')).toHaveLength(1)
    expect(all('[data-marker]').map((m) => m.dataset.marker)).toEqual(['o1'])
  })

  it('a place listed on OpenStreetMap says it is not checked by KELELA and offers directions', async () => {
    geo(at(0, 0))
    await load(realish())
    await click(q('[data-key="s-o1"]'))
    expect(q('#place-detail').textContent).toContain(enFeatures.listed)
    expect(q('#place-detail a[href^="https://www.google.com/maps/dir/"]')).not.toBeNull()
  })

  it('public-listing numbers are labelled as not yet checked by KELELA and still have a call link', async () => {
    await load(realish())
    expect(q('#danger-list').textContent).toContain(enFeatures.listedNumber)
    expect(q<HTMLAnchorElement>('#danger-list a').getAttribute('href')).toBe('tel:991')
    expect(q('#medical-numbers a').getAttribute('href')).toBe('tel:907')
    expect(q('#talk-list a').getAttribute('href')).toBe('tel:7711')
    expect(document.body.textContent).not.toContain('FICTIONAL')
  })
})
