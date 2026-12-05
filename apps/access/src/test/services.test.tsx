import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ServiceCard, ServiceDetail } from '../api/services'
import { ServiceFiltersProvider } from '../context/ServiceFilters'
import { LanguageProvider } from '../i18n/LanguageContext'
import ServiceDetailPage from '../pages/ServiceDetail'
import Services from '../pages/Services'

const verification = { verifier: 'FICTIONAL demo verifier', verified_at: '2026-11-14', expires_at: '2027-02-12', source: 'Fictional demo data' }
const card = (o: Partial<ServiceCard> = {}): ServiceCard => ({
  id: '11111111-1111-1111-1111-111111111111', name: 'FICTIONAL Demo Free Legal Advice', organisation: 'FICTIONAL Demo Women\'s Legal Aid',
  category: 'legal_aid', summary: 'Free legal advice by appointment (sample entry).', regions: [], covers_all_regions: true,
  languages: ['en', 'am'], access_mode: 'appointment', cost: 'Sample entry: free.', hours: null, verification, synthetic: true, ...o,
})
const detail = (o: Partial<ServiceDetail> = {}): ServiceDetail => ({
  ...card(), offers: 'Sample offers text.', serves: 'Sample serves text.', accessibility: null, safe_contact: ['phone_call'],
  how_to_reach: 'Call the sample advice line (DEMO ONLY - NOT A NUMBER).', locality: null, accepts_requests: true, ...o,
})

type Handler = (url: string, init?: RequestInit) => unknown
function mockApi(handler: Handler) {
  const f = vi.fn((url: string, init?: RequestInit) => {
    const out = handler(url, init)
    if (out instanceof Response) return Promise.resolve(out)
    return Promise.resolve(new Response(JSON.stringify(out), { status: 200 }))
  })
  vi.stubGlobal('fetch', f)
  return f
}
const REGIONS = [{ slug: 'oromia', name: 'Oromia' }, { slug: 'afar', name: 'Afar' }]
const searchBodies = (f: ReturnType<typeof mockApi>) =>
  f.mock.calls.filter(([u]) => u === '/api/v1/services/search').map(([, i]) => JSON.parse(String((i as RequestInit).body)))

function LocationProbe() {
  const l = useLocation()
  return <output data-testid="loc">{l.pathname + l.search}</output>
}
function renderApp(path = '/services') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <LanguageProvider>
        <ServiceFiltersProvider>
          <MemoryRouter initialEntries={[path]}>
            <LocationProbe />
            <Routes>
              <Route path="/services" element={<Services />} />
              <Route path="/services/:id" element={<ServiceDetailPage />} />
            </Routes>
          </MemoryRouter>
        </ServiceFiltersProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  )
}
const standard: Handler = (url) => (url === '/api/v1/regions' ? REGIONS : { count: 1, items: [card()] })

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('Find services list (FR-11, FR-12)', () => {
  it('shows each entry with its category label, cost, languages and who checked it and when', async () => {
    mockApi(standard)
    renderApp()
    const link = await screen.findByRole('link', { name: 'Demo Free Legal Advice' })
    const item = link.closest('li')!
    expect(within(item).getByText('Free legal advice.')).toBeInTheDocument()
    expect(within(item).getByText(/Checked by demo verifier on 2026-11-14/)).toBeInTheDocument()
    expect(within(item).getByText(/Sample entry\. Not a real service/)).toBeInTheDocument()
    expect(within(item).getByText(/English, አማርኛ/)).toBeInTheDocument()
    expect(screen.getByText(/does not mean a service is near you/i)).toBeInTheDocument()
  })

  it('choosing a category, region and language sends them to the server', async () => {
    const f = mockApi(standard)
    renderApp()
    await screen.findByRole('link', { name: /Free Legal Advice/ })
    await userEvent.click(screen.getByLabelText('Counselling.'))
    await userEvent.selectOptions(await screen.findByLabelText('Region (optional)'), 'oromia')
    await userEvent.selectOptions(screen.getByLabelText('Language'), 'om')
    await waitFor(() => expect(searchBodies(f).at(-1)).toEqual({ category: 'counselling', region: 'oromia', language: 'om' }))
  })

  it('searching sends text in the POST body only: never in the URL, history or storage', async () => {
    const f = mockApi(standard)
    renderApp()
    await screen.findByRole('link', { name: /Free Legal Advice/ })
    await userEvent.type(screen.getByLabelText(/Search by word/), 'protection order')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(searchBodies(f).at(-1)).toEqual({ q: 'protection order' }))
    expect(screen.getByTestId('loc')).toHaveTextContent(/^\/services$/) // no ?q=
    expect(f.mock.calls.every(([u]) => !String(u).includes('protection'))).toBe(true)
    expect(sessionStorage.length + localStorage.length).toBe(0)
  })

  it('Clear filters resets everything', async () => {
    const f = mockApi(standard)
    renderApp()
    await screen.findByRole('link', { name: /Free Legal Advice/ })
    await userEvent.click(screen.getByLabelText('Counselling.'))
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    await waitFor(() => expect(searchBodies(f).at(-1)).toEqual({}))
  })

  it('shows an honest empty state', async () => {
    mockApi((u) => (u === '/api/v1/regions' ? REGIONS : { count: 0, items: [] }))
    renderApp()
    expect(await screen.findByText(/No checked service matches/)).toBeInTheDocument()
  })

  it('on failure, says so and points to Get help now instead of showing fake data', async () => {
    mockApi((u) => (u === '/api/v1/regions' ? REGIONS : new Response('x', { status: 500 })))
    renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent(/Get help now/)
    expect(screen.queryByRole('link', { name: /FICTIONAL|Demo/ })).not.toBeInTheDocument()
  })
})

describe('Service detail (FR-11, FR-32, D5)', () => {
  const open = async (d: ServiceDetail) => {
    mockApi((u) => (u === '/api/v1/regions' ? REGIONS : d))
    renderApp(`/services/${d.id}`)
    await screen.findByRole('heading', { level: 1, name: d.name.replace(/FICTIONAL /g, '') })
  }

  it('always shows how to reach the service directly, plus verifier, date and source', async () => {
    await open(detail())
    expect(screen.getByRole('heading', { name: 'How to reach them directly' })).toBeInTheDocument()
    expect(screen.getByText(/DEMO ONLY - NOT A NUMBER/)).toBeInTheDocument()
    expect(screen.getByText(/You do not need to use KELELA/)).toBeInTheDocument()
    expect(screen.getByText(/Checked by demo verifier/)).toBeInTheDocument()
    expect(screen.getByText(/Source: Fictional demo data/)).toBeInTheDocument()
  })

  it('never implies a nationwide listing is nearby, and says when hours are not confirmed', async () => {
    await open(detail())
    expect(screen.getByText(/does not mean an office is near you/)).toBeInTheDocument()
    expect(screen.getByText('Not confirmed')).toBeInTheDocument()
  })

  it('a shelter shows no address or area at all', async () => {
    await open(detail({ category: 'shelter', name: 'FICTIONAL Demo Safe Housing', locality: null, how_to_reach: 'Phone intake only. For safety, the location is never shown on KELELA.' }))
    expect(screen.queryByText('Area')).not.toBeInTheDocument()
    expect(screen.getByText(/location is never shown/)).toBeInTheDocument()
  })

  it('child-protection entries explain that this prototype sends no requests for children', async () => {
    await open(detail({ category: 'child_protection', name: 'FICTIONAL Demo Child Protection Office', accepts_requests: false }))
    expect(screen.getByText(/does not send requests to child-protection services/)).toBeInTheDocument()
  })

  it('a hidden or unknown service shows one generic message', async () => {
    mockApi((u) => (u === '/api/v1/regions' ? REGIONS : new Response('{}', { status: 404 })))
    renderApp('/services/00000000-0000-0000-0000-000000000000')
    expect(await screen.findByRole('alert')).toHaveTextContent(/not listed/)
  })
})
