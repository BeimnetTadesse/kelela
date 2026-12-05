import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StaffRequest } from '../api/staff'
import Dashboard from '../pages/provider/Dashboard'
import Inbox from '../pages/provider/Inbox'
import Organisation from '../pages/provider/Organisation'
import Login from '../pages/provider/Login'
import Mfa from '../pages/provider/Mfa'
import ProviderLayout from '../pages/provider/ProviderLayout'
import RequestDetail from '../pages/provider/RequestDetail'

const req = (o: Partial<StaffRequest> = {}): StaffRequest => ({
  id: 'r1', service_name: 'FICTIONAL Demo Free Legal Advice', need: 'legal_aid', status: 'submitted', outcome_code: null,
  created_at: '2026-12-04T10:00:00Z', updated_at: '2026-12-04T10:00:00Z', no_response_at: '2026-12-07T10:00:00Z', opened: false,
  shared_fields: ['contact_method', 'contact_window', 'contact_detail'], payload_available: false, payload: null, ...o,
})
type Route_ = (url: string, init?: RequestInit) => Response | undefined
function mount(path: string, handler: Route_) {
  const calls: { url: string; init?: RequestInit }[] = []
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return Promise.resolve(handler(String(url), init) ?? new Response('{}', { status: 404 }))
  }))
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/provider/login" element={<Login />} />
          <Route path="/provider/mfa" element={<Mfa />} />
          <Route path="/provider" element={<ProviderLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="organisation" element={<Organisation />} />
            <Route path="requests/:id" element={<RequestDetail />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return calls
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status })
const me = () => json({ name: 'FICTIONAL Legal staff member', organisation: "FICTIONAL Demo Women's Legal Aid" })

beforeEach(() => { vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear() })

describe('provider area', () => {
  it('login: generic error, never reveals which part was wrong, goes to MFA on success', async () => {
    let ok = false
    const calls = mount('/provider/login', (u) => (u.endsWith('/staff/login') ? (ok ? json({ mfa_required: true, enrolled: true }) : json({}, 401)) : u.endsWith('/staff/mfa') ? json({ enrolled: true, verified: false }) : undefined))
    await userEvent.type(screen.getByLabelText('Email'), 'a@example.test')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password not accepted.')
    ok = true
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByText(/enter your authenticator code/i)).toBeInTheDocument()
    expect((calls[0].init?.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('wrong')
  })

  it('MFA first-time set-up shows the key; verify requires six digits', async () => {
    mount('/provider/mfa', (u) => (u.endsWith('/staff/mfa') ? json({ enrolled: false, verified: false, secret: 'JBSWY3DPEHPK3PXP', otpauth_uri: 'otpauth://totp/x' }) : undefined))
    expect(await screen.findByTestId('secret')).toHaveTextContent('JBSWY3DPEHPK3PXP')
    const verify = screen.getByRole('button', { name: /verify/i })
    expect(verify).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/6-digit code/i), '12ab34')
    expect(screen.getByLabelText(/6-digit code/i)).toHaveValue('1234')
  })

  it('MFA wrong code shows an error; no secret once enrolled', async () => {
    mount('/provider/mfa', (u) => (u.endsWith('/staff/mfa') ? json({ enrolled: true, verified: false }) : u.endsWith('/verify') ? json({}, 401) : undefined))
    await screen.findByText(/enter your authenticator code/i)
    expect(screen.queryByTestId('secret')).toBeNull()
    await userEvent.type(screen.getByLabelText(/6-digit code/i), '123456')
    await userEvent.click(screen.getByRole('button', { name: /verify/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/code not accepted/i)
  })

  it('dashboard without a verified session redirects to sign-in', async () => {
    mount('/provider/inbox', (u) => (u.endsWith('/staff/me') ? json({}, 401) : undefined))
    expect(await screen.findByText('Staff sign-in')).toBeInTheDocument()
  })

  it('inbox shows kind of help and status but no contact details', async () => {
    mount('/provider/inbox', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/staff/referrals') ? json([req()]) : undefined))
    expect(await screen.findByText('FICTIONAL Demo Free Legal Advice')).toBeInTheDocument()
    expect(within(screen.getByRole('list')).getByText(/New \(not opened\)/)).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/FICTIONAL accounts/)
    expect(document.body).not.toHaveTextContent(/0911|contact_detail/)
  })

  it('open request: explains consequences, shows details only after opening', async () => {
    let opened = false
    const calls = mount('/provider/requests/r1', (u, init) => {
      if (u.endsWith('/staff/me')) return me()
      if (u.endsWith('/codes')) return json({ decline: ['no_capacity'], close: ['support_arranged'], progress: ['contact_attempted'] })
      if (u.endsWith('/open')) { opened = true; return json(req({ status: 'acknowledged', opened: true, payload_available: true, payload: { contact_detail: '0911 223 344', contact_method: 'sms' } })) }
      if (u.endsWith('/staff/referrals/r1') && !init?.method) return json(opened ? req({ status: 'acknowledged' }) : req())
      return undefined
    })
    expect(await screen.findByText(/shows the survivor "Opened"/)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('0911')
    await userEvent.click(screen.getByRole('button', { name: /open request/i }))
    expect(await screen.findByRole('region', { name: /shared details/i })).toHaveTextContent(/Phone number\s*0911 223 344/)
    expect(calls.some((c) => c.url.endsWith('/open') && c.init?.method === 'POST')).toBe(true)
    expect(screen.getByRole('button', { name: /^accept$/i })).toBeInTheDocument()
  })

  it("can't help needs a reason code; closed requests say details are deleted", async () => {
    const calls = mount('/provider/requests/r1', (u, init) => {
      if (u.endsWith('/staff/me')) return me()
      if (u.endsWith('/codes')) return json({ decline: ['no_capacity'], close: [], progress: [] })
      if (u.endsWith('/action')) return json(req({ status: 'declined', outcome_code: 'no_capacity' }))
      if (u.endsWith('/staff/referrals/r1') && !init?.method) return json(req({ status: 'acknowledged', opened: true }))
      return undefined
    })
    const btn = await screen.findByRole('button', { name: /^can't help$/i })
    expect(btn).toBeDisabled()
    await userEvent.selectOptions(screen.getByLabelText(/reason/i), 'no_capacity')
    await userEvent.click(btn)
    expect(await screen.findByText(/shared details have been deleted/i)).toBeInTheDocument()
    expect(JSON.parse(String(calls.find((c) => c.url.endsWith('/action'))?.init?.body))).toEqual({ action: 'decline', code: 'no_capacity' })
  })

  it('withdrawn after opening: honest about what cannot be recalled', async () => {
    mount('/provider/requests/r1', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/codes') ? json({ decline: [], close: [], progress: [] }) : u.endsWith('/staff/referrals/r1') ? json(req({ status: 'cancelled', opened: true })) : undefined))
    expect(await screen.findByText(/cannot recall them/i)).toBeInTheDocument()
  })

  it('sign out calls logout and returns to sign-in', async () => {
    const calls = mount('/provider/inbox', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/staff/referrals') ? json([]) : u.endsWith('/logout') ? new Response(null, { status: 204 }) : undefined))
    await userEvent.click(await screen.findByRole('button', { name: /sign out/i }))
    await waitFor(() => expect(screen.getByText('Staff sign-in')).toBeInTheDocument())
    expect(calls.some((c) => c.url.endsWith('/logout'))).toBe(true)
  })

  const overview = {
    counts: { submitted: 2, acknowledged: 1, accepted: 0, in_progress: 1, closed: 3, declined: 0, cancelled: 1, no_response: 0 },
    active: 4, new_unopened: 2, oldest_unopened_at: '2026-12-04T09:00:00Z', due_within_24h: 1, opened_waiting_decision: 1,
    per_service: [{ service_id: 's1', name: 'FICTIONAL Demo Free Legal Advice', active: 3, total: 6 }],
    recent: [{ request_id: 'r1', service_name: 'FICTIONAL Demo Free Legal Advice', to_state: 'accepted', actor: 'provider', outcome_code: null, at: '2026-12-04T10:00:00Z' }],
  }

  it('dashboard shows real counts from the overview API, with links into filtered inbox views', async () => {
    const calls = mount('/provider/dashboard', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/staff/overview') ? json(overview) : undefined))
    const attention = await screen.findByRole('region', { name: 'Needs attention' })
    expect(within(attention).getByText('New, not opened yet').closest('a')).toHaveAttribute('href', '/provider/inbox?status=submitted')
    expect(within(attention).getByText('Will time out within 24 hours').closest('a')).toHaveAttribute('href', '/provider/inbox?status=submitted&sort=deadline')
    expect(within(screen.getByRole('region', { name: 'By status' })).getByText('Closed').closest('a')).toHaveTextContent('3')
    expect(within(screen.getByRole('region', { name: 'By service' })).getByRole('link')).toHaveAttribute('href', '/provider/inbox?service_id=s1')
    expect(calls.some((c) => c.url.endsWith('/staff/overview'))).toBe(true)
    expect(document.body).not.toHaveTextContent(/0911|contact_detail/)
  })

  it('dashboard says so when the overview cannot be loaded (no invented numbers)', async () => {
    mount('/provider/dashboard', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/staff/overview') ? json({}, 500) : undefined))
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/)
  })

  it('inbox filters are sent to the API as query parameters, and cleared again', async () => {
    const calls = mount('/provider/inbox?status=acknowledged&q=Legal', (u) => (u.endsWith('/staff/me') ? me() : u.includes('/staff/referrals') ? json([]) : u.endsWith('/staff/organisation') ? json({ services: [{ id: 's1', name: 'FICTIONAL Demo Free Legal Advice' }] }) : undefined))
    expect(await screen.findByText('No requests match these filters.')).toBeInTheDocument()
    expect(calls.some((c) => c.url === '/api/v1/staff/referrals?status=acknowledged&q=Legal')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    await waitFor(() => expect(calls.at(-1)!.url).toBe('/api/v1/staff/referrals'))
    expect(await screen.findByText('No requests.')).toBeInTheDocument()
  })

  it('request detail shows the timeline from the API with who did each step', async () => {
    mount('/provider/requests/r1', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/codes') ? json({ decline: [], close: [], progress: [] }) : u.endsWith('/staff/referrals/r1') ? json(req({ status: 'accepted', events: [
      { from_state: null, to_state: 'submitted', actor: 'system', outcome_code: null, at: '2026-12-04T10:00:00Z' },
      { from_state: 'submitted', to_state: 'acknowledged', actor: 'provider', outcome_code: null, at: '2026-12-04T10:01:00Z' },
      { from_state: 'in_progress', to_state: 'in_progress', actor: 'provider', outcome_code: 'contact_attempted', at: '2026-12-04T10:02:00Z' },
    ] })) : undefined))
    const tl = await screen.findByRole('region', { name: 'Timeline' })
    const items = within(tl).getAllByRole('listitem').map((li) => li.textContent)
    expect(items[0]).toMatch(/Request received.*by KELELA/)
    expect(items[1]).toMatch(/Opened.*by your organisation/)
    expect(items[2]).toMatch(/In progress \(Contact attempted\)/)
  })

  it('organisation page is read-only and says why a service is hidden', async () => {
    mount('/provider/organisation', (u) => (u.endsWith('/staff/me') ? me() : u.endsWith('/staff/organisation') ? json({
      name: "FICTIONAL Demo Women's Legal Aid", org_type: 'ngo', status: 'suspended', verified_by: 'FICTIONAL demo verifier', verified_at: '2026-11-04', verification_source: 'Fictional check', note: 'Only a platform administrator can change this information.',
      services: [{ id: 's1', name: 'FICTIONAL Demo Free Legal Advice', category: 'legal_aid', status: 'active', accepts_requests: true, visible_to_survivors: false, hidden_reason: 'organisation not active',
        verified_by: 'FICTIONAL demo verifier', verified_at: '2026-11-14', expires_at: '2027-02-12', locality: null, regions: [], covers_all_regions: true, languages: ['en', 'om'], access_mode: 'appointment', hours: null, safe_contact: ['sms'], summary: 'Sample' }],
    }) : undefined))
    expect(await screen.findByRole('alert')).toHaveTextContent(/not active/)
    const card = screen.getByRole('listitem', { name: 'FICTIONAL Demo Free Legal Advice' })
    expect(card).toHaveTextContent(/Hidden from survivors \(organisation not active\)/)
    expect(card).toHaveTextContent(/whole country/)
    expect(card).toHaveTextContent(/English, Afaan Oromoo/)
    expect(screen.getByText(/This page is read-only/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit|save|verify|suspend/i })).not.toBeInTheDocument()
  })
})
