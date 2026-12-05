import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Login from '../pages/provider/Login'
import PlatformLayout from '../pages/platform/PlatformLayout'
import { Knowledge, Numbers, Organisations, Overview, Services } from '../pages/platform/Sections'

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status })
type H = (url: string, init?: RequestInit) => Response | undefined
function mount(path: string, handler: H) {
  const calls: { url: string; init?: RequestInit }[] = []
  vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return Promise.resolve(handler(String(url), init) ?? new Response('{}', { status: 404 }))
  }))
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}><MemoryRouter initialEntries={[path]}><Routes>
      <Route path="/platform/login" element={<Login realm="platform" />} />
      <Route path="/platform" element={<PlatformLayout />}>
        <Route path="home" element={<Overview />} />
        <Route path="organisations" element={<Organisations />} />
        <Route path="services" element={<Services />} />
        <Route path="numbers" element={<Numbers />} />
        <Route path="knowledge" element={<Knowledge />} />
      </Route>
    </Routes></MemoryRouter></QueryClientProvider>,
  )
  return calls
}
const me = (o = {}) => json({ name: 'FICTIONAL Platform verifier', can_verify: true, reviewer_roles: [], ...o })

beforeEach(() => vi.unstubAllGlobals())

describe('platform area', () => {
  it('sign-in uses the platform API, not the staff API', async () => {
    const calls = mount('/platform/login', (u) => (u.endsWith('/platform/login') ? json({}, 401) : undefined))
    expect(screen.getByText('Platform sign-in')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email'), 'a@example.test')
    await userEvent.type(screen.getByLabelText('Password'), 'x')
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password not accepted.')
    expect(calls[0].url).toBe('/api/v1/platform/login')
  })

  it('without a verified platform session it redirects to platform sign-in', async () => {
    mount('/platform/home', (u) => (u.endsWith('/platform/me') ? json({}, 401) : undefined))
    expect(await screen.findByText('Platform sign-in')).toBeInTheDocument()
  })

  it('overview hides small counts and says admins cannot see referral content', async () => {
    mount('/platform/home', (u) => u.endsWith('/me') ? me() : u.endsWith('/aggregates') ? json({
      threshold: 10, note: 'Counts below 10 are hidden. Administrators cannot see referral content.',
      referrals: [{ need: 'legal_aid', status: 'submitted', count: null, suppressed: true }, { need: 'osc', status: 'closed', count: 14, suppressed: false }],
      guide_outcomes: [{ outcome: 'answered', count: null, suppressed: true }], services_by_status: [{ status: 'active', count: 10 }] }) : undefined)
    expect(await screen.findByText(/legal aid \/ submitted: fewer than 10 \(hidden\)/)).toBeInTheDocument()
    expect(screen.getByText(/osc \/ closed: 14/)).toBeInTheDocument()
    expect(screen.getAllByRole('note')[0]).toHaveTextContent(/cannot see referral content/)
  })

  it('verifying an organisation needs a recorded source of at least 12 characters', async () => {
    const calls = mount('/platform/organisations', (u) => u.endsWith('/me') ? me() : u.endsWith('/organisations') ? json([{ id: 'o1', name: 'FICTIONAL Demo Pending Organisation', org_type: 'ngo', status: 'pending_verification', verified_by: null, verified_at: null, verification_source: null }]) : u.endsWith('/verify') ? json({ id: 'o1', status: 'active' }) : undefined)
    const card = await screen.findByRole('article', { name: /pending organisation/i })
    const btn = await within(card).findByRole('button', { name: /verify organisation/i })
    expect(btn).toBeDisabled()
    await userEvent.type(within(card).getByRole('textbox', { name: /checked/i }), 'short')
    expect(btn).toBeDisabled()
    await userEvent.clear(within(card).getByRole('textbox', { name: /checked/i }))
    await userEvent.type(within(card).getByRole('textbox', { name: /checked/i }), 'called the registered office')
    await userEvent.click(btn)
    const post = calls.find((c) => c.url.endsWith('/organisations/o1/verify'))
    expect(JSON.parse(String(post?.init?.body))).toEqual({ source: 'called the registered office' })
    expect((post?.init?.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
  })

  it('reviewers without verifier permission see no verify buttons', async () => {
    mount('/platform/organisations', (u) => u.endsWith('/me') ? me({ can_verify: false, reviewer_roles: ['gbv_practitioner'] }) : u.endsWith('/organisations') ? json([{ id: 'o1', name: 'FICTIONAL Demo Pending Organisation', org_type: 'ngo', status: 'pending_verification', verified_by: null, verified_at: null, verification_source: null }]) : undefined)
    await screen.findByRole('article', { name: /pending organisation/i })
    expect(screen.queryByRole('button', { name: /verify organisation/i })).toBeNull()
  })

  it('emergency numbers: unverified shown as hidden, real number only on the admin side', async () => {
    mount('/platform/numbers', (u) => u.endsWith('/me') ? me() : u.endsWith('/emergency-numbers') ? json([{ id: 'n1', label: 'National helpline (lead)', number: '7711', synthetic: false, verified_by: null, expires_at: null, shown_to_survivors: false }]) : undefined)
    const card = await screen.findByRole('article', { name: /national helpline/i })
    expect(card).toHaveTextContent(/Hidden from survivors \(unverified or expired\)/)
    expect(within(card).getByRole('button', { name: /mark as verified/i })).toBeDisabled()
  })

  it('knowledge review: shows why a card is unpublished, offers only own-role approval', async () => {
    const calls = mount('/platform/knowledge', (u) => u.endsWith('/me') ? me({ can_verify: false, reviewer_roles: ['lawyer'] }) : u.endsWith('/knowledge/cards') ? json([{ id: 'c1', slug: 'legal-options', language: 'en', title: 'Legal information', status: 'draft', risk_class: 'legal', author: 'Prototype team', required_roles: ['gbv_practitioner', 'lawyer'], servable: false, reason: 'not active', review_expires_at: null, current_decisions: [] }]) : u.endsWith('/review') ? json({}) : undefined)
    const card = await screen.findByRole('article', { name: /legal information/i })
    expect(card).toHaveTextContent(/Not published: not active/)
    expect(await within(card).findByRole('button', { name: /approve as lawyer/i })).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: /approve as gbv/i })).toBeNull()
    await userEvent.click(within(card).getByRole('button', { name: /approve as lawyer/i }))
    expect(JSON.parse(String(calls.find((c) => c.url.endsWith('/review'))?.init?.body))).toEqual({ role: 'lawyer', decision: 'approve' })
  })
})

describe('platform management (M3)', () => {
  const org = (o = {}) => ({ id: 'o1', key: 'org-x', service_count: 2, name: 'FICTIONAL Demo Women\'s Legal Aid', org_type: 'ngo', status: 'active', verified_by: 'FICTIONAL demo verifier', verified_at: '2026-11-04', verification_source: 'Fictional check', ...o })
  const orgRoutes = (extra: H = () => undefined, list = [org()]): H => (u, init) =>
    extra(u, init) ?? (u.endsWith('/me') ? me() : u.endsWith('/organisations') && !init?.method ? json(list) : u.endsWith('/platform/staff') ? json([]) : undefined)

  it('adding an organisation posts to the API and says it still needs verification', async () => {
    const calls = mount('/platform/organisations', orgRoutes((u, i) => (u.endsWith('/organisations') && i?.method === 'POST' ? json({ id: 'o9', key: 'k', status: 'pending_verification' }, 201) : undefined)))
    const form = await screen.findByRole('form', { name: 'Add organisation' })
    const name = within(form).getByRole('textbox')
    await userEvent.clear(name)
    await userEvent.type(name, 'FICTIONAL Test Women Centre')
    await userEvent.selectOptions(within(form).getByRole('combobox'), 'hospital')
    await userEvent.click(within(form).getByRole('button', { name: 'Add organisation' }))
    const post = calls.find((c) => c.init?.method === 'POST')!
    expect(post.url).toBe('/api/v1/platform/organisations')
    expect(JSON.parse(String(post.init!.body))).toEqual({ name: 'FICTIONAL Test Women Centre', org_type: 'hospital' })
    expect((post.init!.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
    expect(await screen.findByRole('status')).toHaveTextContent(/pending verification/)
  })

  it('the server\'s plain refusal message is shown, not a fake success', async () => {
    mount('/platform/organisations', orgRoutes((u, i) => (u.endsWith('/organisations') && i?.method === 'POST' ? json({ detail: { code: 'fictional_label', message: 'In this prototype every name must contain the word FICTIONAL.' } }, 422) : undefined)))
    const form = await screen.findByRole('form', { name: 'Add organisation' })
    await userEvent.click(within(form).getByRole('button', { name: 'Add organisation' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent(/must contain the word FICTIONAL/)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('reactivate appears only for a suspended, previously verified organisation, and calls the API', async () => {
    const calls = mount('/platform/organisations', orgRoutes((u) => (u.endsWith('/reactivate') ? json({ id: 'o1', status: 'active' }) : undefined),
      [org({ id: 'o1', status: 'suspended' }), org({ id: 'o2', name: 'FICTIONAL Active One', status: 'active' }), org({ id: 'o3', name: 'FICTIONAL Never Verified', status: 'suspended', verified_at: null })]))
    const suspended = await screen.findByRole('article', { name: /Legal Aid/ })
    expect(within(screen.getByRole('article', { name: /Active One/ })).queryByRole('button', { name: /reactivate/i })).toBeNull()
    expect(within(screen.getByRole('article', { name: /Never Verified/ })).queryByRole('button', { name: /reactivate/i })).toBeNull()
    await userEvent.click(within(suspended).getByRole('button', { name: /reactivate/i }))
    await waitFor(() => expect(calls.some((c) => c.url === '/api/v1/platform/organisations/o1/reactivate' && c.init?.method === 'POST')).toBe(true))
  })

  it('staff account creation shows the one-time password once and it can be hidden', async () => {
    const calls = mount('/platform/organisations', orgRoutes((u, i) => (u.endsWith('/organisations/o1/staff') && i?.method === 'POST'
      ? json({ id: 's1', email: 'new@example.test', temporary_password: 'Tmp-Pass-123456', note: 'Shown once.' }, 201) : undefined)))
    const card = await screen.findByRole('article', { name: /Legal Aid/ })
    await userEvent.click(within(card).getByText(/Provider staff accounts/))
    const form = within(card).getByRole('form', { name: 'Add staff account' })
    await userEvent.type(within(form).getByLabelText('Email'), 'new@example.test')
    await userEvent.type(within(form).getByLabelText(/Name/), 'FICTIONAL New Person')
    await userEvent.click(within(form).getByRole('button', { name: 'Add account' }))
    const box = await within(card).findByRole('status')
    expect(box).toHaveTextContent('Tmp-Pass-123456')
    expect(box).toHaveTextContent(/will not be shown again/)
    const post = calls.find((c) => c.url.endsWith('/organisations/o1/staff'))!
    expect(JSON.parse(String(post.init!.body))).toEqual({ email: 'new@example.test', display_name: 'FICTIONAL New Person' })
    await userEvent.click(within(box).getByRole('button', { name: /hide it/ }))
    expect(within(card).queryByText('Tmp-Pass-123456')).toBeNull()
    expect(sessionStorage.length + localStorage.length).toBe(0)  // never persisted in the browser
  })

  it('staff list shows state, and deactivate / unlock call their endpoints', async () => {
    const calls = mount('/platform/organisations', orgRoutes((u) => (u.endsWith('/platform/staff') ? json([
      { id: 's1', organisation_id: 'o1', email: 'a@example.test', display_name: 'FICTIONAL A', active: true, totp_enrolled: false, locked: true },
      { id: 's2', organisation_id: 'other', email: 'b@example.test', display_name: 'FICTIONAL B', active: true, totp_enrolled: true, locked: false }]) : u.includes('/staff/s1/') ? json({}) : undefined)))
    const card = await screen.findByRole('article', { name: /Legal Aid/ })
    await userEvent.click(await within(card).findByText(/Provider staff accounts \(1\)/))
    const row = await within(card).findByRole('listitem', { name: 'a@example.test' })
    expect(row).toHaveTextContent(/authenticator not set up yet/)
    expect(row).toHaveTextContent(/LOCKED/)
    expect(within(card).queryByText('b@example.test')).toBeNull()  // another organisation's account is not listed here
    await userEvent.click(within(row).getByRole('button', { name: /unlock/i }))
    await userEvent.click(within(row).getByRole('button', { name: /deactivate/i }))
    await waitFor(() => {
      expect(calls.some((c) => c.url.endsWith('/staff/s1/unlock') && c.init?.method === 'POST')).toBe(true)
      expect(calls.some((c) => c.url.endsWith('/staff/s1/deactivate') && c.init?.method === 'POST')).toBe(true)
    })
  })

  it('without verifier permission there are no management controls at all', async () => {
    mount('/platform/organisations', (u, i) => (u.endsWith('/me') ? me({ can_verify: false, reviewer_roles: ['lawyer'] }) : u.endsWith('/organisations') && !i?.method ? json([org({ status: 'suspended' })]) : u.endsWith('/platform/staff') ? json([{ id: 's1', organisation_id: 'o1', email: 'a@example.test', display_name: 'FICTIONAL A', active: true, totp_enrolled: true, locked: true }]) : undefined))
    const card = await screen.findByRole('article', { name: /Legal Aid/ })
    expect(screen.queryByRole('form', { name: 'Add organisation' })).toBeNull()
    for (const n of [/edit/i, /reactivate/i, /suspend/i, /unlock/i, /deactivate/i, /reset password/i, /add account/i]) expect(within(card).queryByRole('button', { name: n })).toBeNull()
  })

  const svc = (o = {}) => ({ id: 'sv1', name: 'FICTIONAL Demo Free Legal Advice', organisation: 'FICTIONAL Org', category: 'legal_aid', status: 'paused', verified_by: 'FICTIONAL v', verified_at: '2026-11-14', expires_at: '2027-02-12', hidden_reason: 'status is paused', ...o })
  it('services: reactivate only for paused ones, add service form posts the full record and reports the draft state', async () => {
    const calls = mount('/platform/services', (u, i) => (u.endsWith('/me') ? me() : u.endsWith('/organisations') ? json([org()]) : u.endsWith('/v1/regions') ? json([{ slug: 'amhara', name: 'Amhara' }]) : u.endsWith('/services') && i?.method === 'POST' ? json({ ...svc(), status: 'draft', hidden_reason: 'status is draft' }, 201)
      : u.endsWith('/services') ? json([svc(), svc({ id: 'sv2', name: 'FICTIONAL Active Svc', status: 'active', hidden_reason: null })]) : u.endsWith('/reactivate') ? json({ status: 'active', hidden_reason: null }) : undefined))
    const paused = await screen.findByRole('article', { name: 'FICTIONAL Demo Free Legal Advice' })
    expect(within(screen.getByRole('article', { name: 'FICTIONAL Active Svc' })).queryByRole('button', { name: 'Reactivate' })).toBeNull()
    await userEvent.click(within(paused).getByRole('button', { name: 'Reactivate' }))
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/services/sv1/reactivate'))).toBe(true))

    await userEvent.click(screen.getByRole('button', { name: 'Add service' }))
    const form = await screen.findByRole('form', { name: 'Add service' })
    const set = async (label: RegExp, v: string) => { const el = within(form).getByLabelText(label); await userEvent.clear(el); await userEvent.type(el, v) }
    await set(/Service name/, 'FICTIONAL Test Counselling')
    await set(/Short summary/, 'A test entry.')
    await set(/Services offered/, 'Sample counselling.')
    await set(/Who it is for/, 'Anyone.')
    await set(/How to reach/, 'Ask at the sample desk.')
    await userEvent.click(await within(form).findByLabelText('Amhara'))
    await userEvent.click(within(form).getByLabelText('Phone call'))
    await userEvent.click(within(form).getByRole('button', { name: 'Create service' }))
    const post = calls.find((c) => c.url.endsWith('/services') && c.init?.method === 'POST')!
    const body = JSON.parse(String(post.init!.body))
    expect(body).toMatchObject({ organisation_id: 'o1', name: 'FICTIONAL Test Counselling', category: 'counselling', regions: ['amhara'], safe_contact: ['phone_call'], languages: ['en'], accepts_requests: true })
    expect(await within(form).findByRole('status')).toHaveTextContent(/draft.*hidden from survivors until you verify/i)
  })
})

describe('knowledge authoring (M4)', () => {
  const card = (o = {}) => ({ id: 'c1', slug: 'sample', language: 'en', title: 'A sample card', status: 'active', risk_class: 'general', author: 'FICTIONAL Author', required_roles: ['gbv_practitioner'], servable: true, reason: 'ok', review_expires_at: null, current_decisions: [], ...o })
  const full = { ...card(), topic: 'support', summary: 'A sample summary here.', body: 'First paragraph of the body text.\n\nSecond one.', keywords: 'a b', source_id: null, source: null }
  const srcs = [{ id: 's1', key: 'fictional-src', title: 'FICTIONAL Handbook', publisher: 'FICTIONAL Institute', note: null, card_count: 2 }]
  const handler = (extra?: H): H => (u, i) => {
    if (extra) { const r = extra(u, i); if (r) return r }
    if (u.endsWith('/me')) return me({ reviewer_roles: ['gbv_practitioner'] })
    if (u.endsWith('/knowledge/sources')) return i?.method === 'POST' ? json({ ...srcs[0], id: 's2', card_count: 0 }, 201) : json(srcs)
    if (u.endsWith('/knowledge/cards')) return i?.method === 'POST' ? json({ ...full, id: 'c9', status: 'draft' }, 201) : json([card()])
    if (u.endsWith('/c1/edit')) return json(full)
    if (u.endsWith('/c1/history')) return json([{ reviewer: 'FICTIONAL Rev', role: 'gbv_practitioner', decision: 'approve', on: '2026-12-01', applies_to_current_text: false }])
    return undefined
  }

  it('writing a new card posts the whole record and says it is a draft needing review', async () => {
    const calls = mount('/platform/knowledge', handler())
    await userEvent.click(await screen.findByRole('button', { name: 'Write a new card' }))
    const form = await screen.findByRole('form', { name: 'New card' })
    const type = async (l: RegExp, v: string) => userEvent.type(within(form).getByLabelText(l), v)
    await type(/Slug/, 'talking-sample')
    await type(/^Title/, 'A new sample card')
    await type(/Summary/, 'A short sample summary.')
    await type(/Body/, 'A body with enough sample text to pass the minimum length.')
    await userEvent.click(within(form).getByRole('button', { name: 'Save draft' }))
    const post = calls.find((c) => c.url.endsWith('/knowledge/cards') && c.init?.method === 'POST')!
    expect(JSON.parse(String(post.init!.body))).toMatchObject({ slug: 'talking-sample', language: 'en', risk_class: 'general', title: 'A new sample card', source_id: null })
    expect((post.init!.headers as Record<string, string>)['X-Kelela-Client']).toBe('1')
    expect(await within(form).findByRole('status')).toHaveTextContent(/draft.*only after review and publishing/i)
  })

  it('a server refusal of the text is shown, never a fake success', async () => {
    mount('/platform/knowledge', handler((u, i) => u.endsWith('/knowledge/cards') && i?.method === 'POST'
      ? json({ detail: { code: 'text_not_allowed', message: 'Card text may not contain digits.' } }, 422) : undefined))
    await userEvent.click(await screen.findByRole('button', { name: 'Write a new card' }))
    const form = await screen.findByRole('form', { name: 'New card' })
    for (const [l, v] of [[/Slug/, 'bad-one'], [/^Title/, 'A bad sample card'], [/Summary/, 'Sample summary text.'], [/Body/, 'Body text that is long enough to be accepted by the form.']] as [RegExp, string][]) await userEvent.type(within(form).getByLabelText(l), v)
    await userEvent.click(within(form).getByRole('button', { name: 'Save draft' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent('Card text may not contain digits.')
    expect(within(form).queryByRole('status')).toBeNull()
  })

  it('editing loads the record, locks slug and language, and warns that changed text is unpublished', async () => {
    const calls = mount('/platform/knowledge', handler((u, i) => u.endsWith('/knowledge/cards/c1') && i?.method === 'PATCH'
      ? json({ ...full, status: 'draft', changed: ['body'], unpublished: true }) : undefined))
    await userEvent.click(await screen.findByRole('button', { name: /Edit A sample card/ }))
    const form = await screen.findByRole('form', { name: 'Edit card' })
    expect(await within(form).findByDisplayValue('sample')).toBeDisabled()
    expect(within(form).getByLabelText('Language')).toBeDisabled()
    await userEvent.type(within(form).getByLabelText(/Body/), ' Extra.')
    await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }))
    const patch = calls.find((c) => c.init?.method === 'PATCH')!
    const sent = JSON.parse(String(patch.init!.body))
    expect(sent.body).toContain('Extra.')
    expect(sent).not.toHaveProperty('slug')
    expect(await within(form).findByRole('status')).toHaveTextContent(/no longer shown to survivors.*new review by other people/i)
  })

  it('history marks decisions on older text as no longer counting', async () => {
    mount('/platform/knowledge', handler())
    await userEvent.click(await screen.findByRole('button', { name: /Review history for A sample card/ }))
    expect(await screen.findByText(/older text, no longer counts/)).toBeInTheDocument()
  })

  it('sources list shows card counts, and adding one needs verifier permission', async () => {
    const calls = mount('/platform/knowledge', handler())
    expect(await screen.findByText(/FICTIONAL Handbook \(FICTIONAL Institute\), 2 cards/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add source' }))
    const form = await screen.findByRole('form', { name: 'Add source' })
    await userEvent.type(within(form).getByLabelText(/Key/), 'fictional-new')
    await userEvent.type(within(form).getByLabelText(/Source title/), 'FICTIONAL New Source')
    await userEvent.type(within(form).getByLabelText(/Publisher/), 'FICTIONAL Org')
    await userEvent.click(within(form).getByRole('button', { name: 'Save source' }))
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/knowledge/sources') && c.init?.method === 'POST')).toBe(true))
  })

  it('a reviewer without verifier permission cannot add sources', async () => {
    mount('/platform/knowledge', handler((u) => (u.endsWith('/me') ? me({ can_verify: false, reviewer_roles: ['gbv_practitioner'] }) : undefined)))
    await screen.findByText(/FICTIONAL Handbook/)
    expect(screen.queryByRole('button', { name: 'Add source' })).toBeNull()
  })
})
