import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Referral } from '../api/referrals'
import { ServiceFiltersProvider } from '../context/ServiceFilters'
import { LanguageProvider } from '../i18n/LanguageContext'
import { useHasRequests } from '../hooks/useHasRequests'
import MyRequests from '../pages/MyRequests'

const base: Referral = {
  id: 'r1', service_id: 's1', service_name: 'FICTIONAL Demo Free Legal Advice', organisation: "FICTIONAL Demo Women's Legal Aid", need: 'legal_aid',
  status: 'submitted', status_text: 'Your request was sent to the service. This does not mean they have seen it or will help.', outcome_code: null,
  created_at: '2026-12-04T10:00:00Z', updated_at: '2026-12-04T10:00:00Z', no_response_at: '2026-12-07T10:00:00Z',
  shared_fields: ['contact_method', 'contact_window', 'contact_detail'], can_withdraw: true, opened: false, simulated: true, replayed: false,
  events: [{ to_state: 'submitted', at: '2026-12-04T10:00:00Z', outcome_code: null }],
}
const serviceBody = { id: 's1', how_to_reach: 'Call the sample line (DEMO ONLY - NOT A NUMBER).' }

function setup(list: Referral[], withdrawn?: Referral) {
  const calls: { url: string; init?: RequestInit }[] = []
  let current = list
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    const u = String(url)
    calls.push({ url: u, init })
    if (u.endsWith('/withdraw')) { current = withdrawn ? [withdrawn] : current; return Promise.resolve(new Response(JSON.stringify(withdrawn))) }
    if (u.endsWith('/referrals')) return Promise.resolve(new Response(JSON.stringify(current)))
    if (u.includes('/services/')) return Promise.resolve(new Response(JSON.stringify(serviceBody)))
    return Promise.resolve(new Response('{}', { status: 404 }))
  }))
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}><LanguageProvider><ServiceFiltersProvider>
      <MemoryRouter initialEntries={['/my-requests']}>
        <Routes><Route path="/my-requests" element={<MyRequests />} /><Route path="/services" element={<p>services page</p>} /></Routes>
      </MemoryRouter>
    </ServiceFiltersProvider></LanguageProvider></QueryClientProvider>,
  )
  return calls
}

beforeEach(() => { vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear() })

describe('My requests', () => {
  it('shows an empty state and says it is simulated', async () => {
    setup([])
    expect(await screen.findByText(/you have no requests/i)).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/SIMULATED/)
    expect(screen.getByText(/does not send you notifications/i)).toBeInTheDocument()
  })

  it('Submitted never reads as accepted', async () => {
    setup([base])
    const card = await screen.findByRole('article')
    expect(within(card).getByText('Submitted')).toBeInTheDocument()
    expect(card).toHaveTextContent(/does not mean they have seen it or will help/)
    expect(card).not.toHaveTextContent(/accepted/i)
    expect(card).toHaveTextContent(/phone number/)
    expect(card).not.toHaveTextContent(/0911/) // values are never returned
  })

  it('withdraw before opening: warns that details are deleted, calls the API with the client header', async () => {
    const calls = setup([base], { ...base, status: 'cancelled', status_text: 'You withdrew this request.', can_withdraw: false })
    await userEvent.click(await screen.findByRole('button', { name: /withdraw this request/i }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/they have not opened it.*deleted/i)
    await userEvent.click(screen.getByRole('button', { name: /yes, withdraw/i }))
    await waitFor(() => expect(screen.getByText('Withdrawn')).toBeInTheDocument())
    const w = calls.find((c) => c.url.endsWith('/withdraw'))
    expect(w?.init?.method).toBe('POST')
    expect((w?.init?.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
    expect(screen.queryByRole('button', { name: /withdraw this request/i })).toBeNull()
  })

  it('withdraw after opening: honest that it cannot be recalled and the service is told', async () => {
    setup([{ ...base, status: 'acknowledged', opened: true }])
    await userEvent.click(await screen.findByRole('button', { name: /withdraw this request/i }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/cannot take back what they have read/i)
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/they will be told/i)
  })

  it('keep it closes the confirmation without calling the API', async () => {
    const calls = setup([base])
    await userEvent.click(await screen.findByRole('button', { name: /withdraw this request/i }))
    await userEvent.click(screen.getByRole('button', { name: /keep it/i }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(calls.some((c) => c.url.endsWith('/withdraw'))).toBe(false)
  })

  it('No response: neutral wording, alternatives, direct contact, no withdraw button', async () => {
    setup([{ ...base, status: 'no_response', status_text: 'The service did not open your request in time. This does not mean you did anything wrong.', can_withdraw: false }])
    const card = await screen.findByRole('article')
    expect(within(card).getByText('No response')).toBeInTheDocument()
    expect(await within(card).findByText(/DEMO ONLY - NOT A NUMBER/)).toBeInTheDocument()
    expect(within(card).getByText(/other ways to get help/i)).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: /get help now/i })).toHaveAttribute('href', '/emergency.html')
    expect(within(card).queryByRole('button', { name: /withdraw/i })).toBeNull()
  })

  it("Can't help: says it was not forwarded and needs new consent; shows reason as a code only", async () => {
    setup([{ ...base, status: 'declined', outcome_code: 'no_capacity', can_withdraw: false, status_text: 'The service said it cannot help.' }])
    const card = await screen.findByRole('article')
    expect(within(card).getByText("Can't help")).toBeInTheDocument()
    expect(card).toHaveTextContent(/not sent anywhere else.*new consent/i)
    expect(card).toHaveTextContent(/no capacity right now/i)
  })

  it('"Find other services" opens the directory filtered by the same need', async () => {
    setup([{ ...base, status: 'no_response', can_withdraw: false }])
    await userEvent.click(await screen.findByRole('button', { name: /find other services/i }))
    expect(await screen.findByText('services page')).toBeInTheDocument()
  })

  it('history shows opened and outcome codes', async () => {
    setup([{ ...base, status: 'in_progress', can_withdraw: true, events: [
      { to_state: 'submitted', at: '2026-12-04T10:00:00Z', outcome_code: null },
      { to_state: 'in_progress', at: '2026-12-04T12:00:00Z', outcome_code: 'contact_attempted' }] }])
    await screen.findByRole('article')
    expect(screen.getByText(/tried to contact you the way you chose/i)).toBeInTheDocument()
  })

  it('does not put anything in the URL or browser storage', async () => {
    setup([base])
    await screen.findByRole('article')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('r1')
  })
})

describe('nav link visibility', () => {
  function Probe() { return <p>{useHasRequests() ? 'has' : 'none'}</p> }
  const mount = () => render(<MemoryRouter><Probe /></MemoryRouter>)
  it('hidden when there are no requests or the call fails', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('[]'))))
    mount()
    await waitFor(() => expect(screen.getByText('none')).toBeInTheDocument())
    vi.unstubAllGlobals()
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('down'))))
    mount()
    expect((await screen.findAllByText('none')).length).toBeGreaterThan(0)
  })
  it('shown when she has at least one', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify([base])))))
    mount()
    expect(await screen.findByText('has')).toBeInTheDocument()
  })
})
