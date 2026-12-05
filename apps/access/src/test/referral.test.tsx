import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageContext'
import RequestContact, { buildPayload } from '../pages/RequestContact'

const SID = '11111111-1111-1111-1111-111111111111'
const service = (o = {}) => ({
  id: SID, name: 'FICTIONAL Demo Free Legal Advice', organisation: "FICTIONAL Demo Women's Legal Aid", category: 'legal_aid',
  summary: 's', regions: [], covers_all_regions: true, languages: ['en', 'am'], access_mode: 'appointment', cost: 'free', hours: null,
  verification: { verifier: 'v', verified_at: '2026-11-14', expires_at: '2027-02-12', source: 's' }, synthetic: true,
  offers: 'o', serves: 's', accessibility: null, safe_contact: ['phone_call', 'sms', 'in_person'], how_to_reach: 'Call the sample line (DEMO ONLY - NOT A NUMBER).',
  locality: null, accepts_requests: true, ...o,
})
const referral = { id: 'r1', service_id: SID, service_name: 'FICTIONAL Demo Free Legal Advice', organisation: "FICTIONAL Demo Women's Legal Aid", need: 'legal_aid', status: 'submitted', status_text: 't', outcome_code: null, created_at: '', updated_at: '', no_response_at: '', shared_fields: [], can_withdraw: true, opened: false, simulated: true, replayed: false, events: [] }
const consentOut = { consent_id: 'c1', service_id: SID, purpose: 'contact_request', fields: [], text_version: '2026-12-v1', expires_at: '' }

function setup(opts: { svc?: object; referralStatus?: number; referralCode?: string } = {}) {
  const calls: { url: string; init?: RequestInit }[] = []
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    const u = String(url)
    if (u.includes('/services/')) return Promise.resolve(new Response(JSON.stringify(service(opts.svc))))
    if (u.endsWith('/regions')) return Promise.resolve(new Response(JSON.stringify([{ slug: 'addis-ababa', name: 'Addis Ababa' }])))
    if (u.endsWith('/consents')) return Promise.resolve(new Response(JSON.stringify(consentOut), { status: 201 }))
    if (u.endsWith('/referrals')) {
      if (opts.referralStatus && opts.referralStatus >= 400) return Promise.resolve(new Response(JSON.stringify({ detail: { code: opts.referralCode ?? 'x' } }), { status: opts.referralStatus }))
      return Promise.resolve(new Response(JSON.stringify(referral), { status: 201 }))
    }
    return Promise.resolve(new Response('{}', { status: 404 }))
  }))
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}><LanguageProvider>
      <MemoryRouter initialEntries={[`/services/${SID}/request`]}>
        <Routes><Route path="/services/:id/request" element={<RequestContact />} /><Route path="*" element={<p>elsewhere</p>} /></Routes>
      </MemoryRouter>
    </LanguageProvider></QueryClientProvider>,
  )
  return calls
}
const posts = (calls: { url: string; init?: RequestInit }[]) => calls.filter((c) => c.init?.method === 'POST')

async function fillMinimal() {
  await screen.findByText(/ask this service to contact you/i)
  await userEvent.click(screen.getByRole('radio', { name: /in person/i }))
  await userEvent.selectOptions(screen.getByLabelText(/safest for them/i), 'any_time')
}

beforeEach(() => { vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear() })

describe('referral journey', () => {
  it('buildPayload only ever contains allow-listed keys', () => {
    const p = buildPayload({ method: 'sms', window: 'morning', detail: '0911 000 000', shareLanguage: false, language: 'en', shareRegion: false, region: '', shareAlias: false, alias: 'ignored', extra: 'family' }, 'legal_aid')
    expect(Object.keys(p).sort()).toEqual(['case_type', 'contact_detail', 'contact_method', 'contact_window'])
  })

  it('nothing is sent while drafting or reviewing', async () => {
    const calls = setup()
    await fillMinimal()
    await userEvent.click(screen.getByRole('button', { name: /^review$/i }))
    expect(await screen.findByText(/check exactly what will be shared/i)).toBeInTheDocument()
    expect(posts(calls)).toHaveLength(0)
  })

  it('confirm screen lists provider, fields and what is not shared; send needs explicit agreement', async () => {
    const calls = setup()
    await fillMinimal()
    await userEvent.click(screen.getByRole('button', { name: /^review$/i }))
    await screen.findByText('What will be shared')
    expect(screen.getByText(/Women's Legal Aid/)).toBeInTheDocument()
    expect(screen.getByText(/Way to contact you: I will go to them in person/)).toBeInTheDocument()
    expect(screen.getByText(/anything about what happened to you/i)).toBeInTheDocument()
    expect(screen.getByText(/cannot take back what they read/i)).toBeInTheDocument()
    const send = screen.getByRole('button', { name: /send request/i })
    expect(send).toBeDisabled()
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(send)
    expect(await screen.findByText(/request sent \(simulated\)/i)).toBeInTheDocument()
    expect(screen.getByText(/does not mean the service has seen it/i)).toBeInTheDocument()
    expect(screen.getByText(/DEMO ONLY - NOT A NUMBER/)).toBeInTheDocument() // direct contact still visible
    const [consent, ref] = posts(calls)
    expect(consent.url).toBe('/api/v1/consents')
    expect(JSON.parse(String(consent.init?.body)).fields.sort()).toEqual(['contact_method', 'contact_window'])
    expect((ref.init?.headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
    expect((ref.init?.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
  })

  it('a retry reuses the same consent and idempotency key', async () => {
    let n = 0
    const calls = setup()
    ;(fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation((url: string, init?: RequestInit) => {
      calls.push({ url: String(url), init })
      const u = String(url)
      if (u.includes('/services/')) return Promise.resolve(new Response(JSON.stringify(service())))
      if (u.endsWith('/regions')) return Promise.resolve(new Response('[]'))
      if (u.endsWith('/consents')) return Promise.resolve(new Response(JSON.stringify(consentOut), { status: 201 }))
      n += 1
      return Promise.resolve(n === 1 ? new Response('', { status: 500 }) : new Response(JSON.stringify(referral), { status: 200 }))
    })
    await fillMinimal()
    await userEvent.click(screen.getByRole('button', { name: /^review$/i }))
    await userEvent.click(await screen.findByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: /send request/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/nothing was shared/i)
    await userEvent.click(screen.getByRole('button', { name: /send request/i }))
    await screen.findByText(/request sent/i)
    const p = posts(calls)
    expect(p.filter((c) => c.url.endsWith('/consents'))).toHaveLength(1)
    const keys = p.filter((c) => c.url.endsWith('/referrals')).map((c) => (c.init?.headers as Record<string, string>)['Idempotency-Key'])
    expect(keys).toHaveLength(2)
    expect(keys[0]).toBe(keys[1])
  })

  it('duplicate active request shows a clear warning', async () => {
    setup({ referralStatus: 409, referralCode: 'duplicate_active' })
    await fillMinimal()
    await userEvent.click(screen.getByRole('button', { name: /^review$/i }))
    await userEvent.click(await screen.findByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: /send request/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/already have an active request/i)
  })

  it('phone number is required and validated when phone is chosen; optional fields are off by default', async () => {
    setup()
    await screen.findByText(/ask this service to contact you/i)
    expect(screen.getByRole('checkbox', { name: /share my language/i })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /first name/i })).not.toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: /phone call/i }))
    await userEvent.selectOptions(screen.getByLabelText(/safest for them/i), 'evening')
    expect(screen.getByRole('button', { name: /^review$/i })).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/phone number to use/i), 'abc')
    expect(screen.getByRole('button', { name: /^review$/i })).toBeDisabled()
    await userEvent.clear(screen.getByLabelText(/phone number to use/i))
    await userEvent.type(screen.getByLabelText(/phone number to use/i), '0911 000 000')
    expect(screen.getByRole('button', { name: /^review$/i })).toBeEnabled()
  })

  it('no free-text narrative field exists; draft is not stored in browser storage', async () => {
    setup()
    await fillMinimal()
    expect(screen.queryByRole('textbox', { name: /what happened|story|describe|message/i })).toBeNull()
    expect(document.querySelectorAll('textarea')).toHaveLength(0)
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toMatch(/contact_|alias|phone/)
  })

  it('child-protection services offer no request form', async () => {
    setup({ svc: { category: 'child_protection', accepts_requests: false } })
    expect(await screen.findByText(/does not send requests to this service/i)).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('says clearly that it is simulated', async () => {
    setup()
    expect((await screen.findAllByRole('note'))[0]).toHaveTextContent(/SIMULATED/)
  })
})
