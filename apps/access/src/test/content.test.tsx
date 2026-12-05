import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { en } from '../content/en'
import { META, RIGHTS_TEXT, SOURCES, SOURCE_BY_ID, TOPICS, TOPIC_BY_ID } from '../content/rights'
import { ServiceFiltersProvider } from '../context/ServiceFilters'
import { LanguageProvider } from '../i18n/LanguageContext'
import OnlineAbuse from '../pages/OnlineAbuse'
import Rights from '../pages/Rights'
import Services from '../pages/Services'
import WhatsHappening from '../pages/WhatsHappening'

function allStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach((v) => allStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach((v) => allStrings(v, out))
  return out
}

describe('content guard (SRS 10, 23.6, NFR-14, FR-50/51)', () => {
  const text = allStrings(en).join('\n')

  it('has no digits (no phone numbers, deadlines, article numbers or years) except the age "under 18"', () => {
    expect(text.split('under 18').join('')).not.toMatch(/\d/)
    expect(text.match(/\d+/g)).toEqual(Array(text.match(/under 18/g)!.length).fill('18'))
  })
  it('cites no law and makes no legal claim that a lawyer has not reviewed', () => {
    expect(text).not.toMatch(/proclamation|article|criminal code|is illegal|is a crime|punishable/i)
  })
  it('never overpromises or uses banned privacy words', () => {
    expect(text).not.toMatch(/100% private|you are safe|will be safe|anonymous|we will send|rescue|help is on the way/i)
    for (const m of text.matchAll(/guarantee/gi)) {
      expect(text.slice(Math.max(0, m.index! - 7), m.index! + 9).toLowerCase()).toContain('cannot guarantee')
    }
  })
  it('never tells anyone to confront, leave a person, or report', () => {
    expect(text).not.toMatch(/confront|leave (him|her|your partner|your husband|the relationship)|you (should|must) report|you have to report/i)
  })
  it('never asks for images or passwords, and says it never will', () => {
    expect(en.onlineAbuse.neverAsk).toMatch(/never ask for your pictures, chats or passwords/)
  })
  it('has exactly the eight SRS groups (FR-05)', () => {
    expect(en.happening.groups.map((g) => g.id)).toEqual(['physical', 'sexual', 'control', 'money', 'girl', 'online', 'trafficking', 'unsure'])
  })
  it('contains the SRS health wording without inventing a medical deadline', () => {
    const sexual = en.happening.groups.find((g) => g.id === 'sexual')!
    expect(sexual.options).toMatch(/sooner is better/)
    expect(sexual.options).toMatch(/still worth going later/)
  })
})

function Probe() {
  const l = useLocation()
  return <output data-testid="loc">{l.pathname + l.search + l.hash}</output>
}
function renderApp(path: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <LanguageProvider>
        <ServiceFiltersProvider>
          <MemoryRouter initialEntries={[path]}>
            <Probe />
            <Routes>
              <Route path="/whats-happening" element={<WhatsHappening />} />
              <Route path="/online-abuse" element={<OnlineAbuse />} />
              <Route path="/rights" element={<Rights />} />
              <Route path="/services" element={<Services />} />
              <Route path="/guide" element={<p>guide</p>} />
            </Routes>
          </MemoryRouter>
        </ServiceFiltersProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  )
}
const fetchMock = () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const f = vi.fn((url: string, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify(url === '/api/v1/regions' ? [] : { count: 0, items: [] }), { status: 200 })))
  vi.stubGlobal('fetch', f)
  return f
}
beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe("What's happening? (FR-05, FR-45)", () => {
  it('shows eight groups with examples, an honest no-record note, and the review notice', () => {
    fetchMock()
    renderApp('/whats-happening')
    expect(document.querySelectorAll('details')).toHaveLength(8)
    expect(screen.getByText(/not score your answers/)).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/not reviewed it yet|have not reviewed/i)
    expect(screen.getByText('Hitting, slapping, pushing or burning')).toBeInTheDocument()
  })

  it('opening a group never changes the URL or touches storage (no trace of which one was read)', async () => {
    fetchMock()
    renderApp('/whats-happening')
    const before = screen.getByTestId('loc').textContent
    await userEvent.click(screen.getByText('Someone forced or pressured me into sex or touching'))
    expect(screen.getByTestId('loc').textContent).toBe(before)
    expect(sessionStorage.length + localStorage.length).toBe(0)
  })

  it('a "Find services" link opens the directory pre-filtered, with the choice in memory only', async () => {
    const f = fetchMock()
    renderApp('/whats-happening')
    const group = screen.getByText('A partner or family member controls or threatens me').closest('details')!
    await userEvent.click(within(group).getByRole('button', { name: 'Counselling.' }))
    expect(screen.getByTestId('loc').textContent).toBe('/services') // no ?category=
    await waitFor(() => {
      const bodies = f.mock.calls.filter(([u]) => u === '/api/v1/services/search').map(([, i]) => JSON.parse(String((i as RequestInit).body)))
      expect(bodies.at(-1)).toEqual({ category: 'counselling' })
    })
    expect(sessionStorage.length + localStorage.length).toBe(0)
  })

  it('under-18 section: information only, asks no age, makes no reporting-rule claims', async () => {
    fetchMock()
    renderApp('/whats-happening')
    const sec = screen.getByRole('heading', { name: 'If you are under 18' }).closest('section')!
    expect(sec).toHaveTextContent(/does not ask your age/)
    expect(sec).toHaveTextContent(/cannot send a request on your behalf/)
    expect(sec).toHaveTextContent(/need legal review/)
    await userEvent.click(within(sec).getByRole('button', { name: /children and young people/ }))
    expect(screen.getByTestId('loc').textContent).toBe('/services')
  })
})

describe('Online abuse (FR-40)', () => {
  it('shows steps for the chosen topic: do not pay, keep evidence if safe, report to platform, legal route unclear', async () => {
    renderApp('/online-abuse')
    expect(screen.queryByRole('region', { name: 'Steps' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByLabelText(/threatening to share my private pictures/))
    const steps = screen.getByRole('region', { name: 'Steps' })
    expect(steps).toHaveTextContent(/Do not pay and do not send more/)
    expect(steps).toHaveTextContent(/If it is safe, keep the threats/)
    expect(steps).toHaveTextContent(/Report the account to the platform/)
    expect(screen.getByText(/legal route for online abuse in Ethiopia is not clear/)).toBeInTheDocument()
    expect(screen.getByText(/never ask for your pictures, chats or passwords/)).toBeInTheDocument()
    expect(screen.getByText(/No Ethiopian online-abuse specialist has been confirmed/)).toBeInTheDocument()
  })

  it('never takes files or passwords, and the topic view has no text boxes', () => {
    renderApp('/online-abuse')
    expect(document.querySelectorAll('input[type=file], input[type=password], input[type=text], textarea')).toHaveLength(0)
  })

  it('keeps a record on screen only: nothing is sent or stored, and it can be removed', async () => {
    const f = fetchMock()
    renderApp('/online-abuse')
    await userEvent.click(screen.getByRole('button', { name: /keep a record/i }))
    await userEvent.type(screen.getByLabelText('App or website'), 'Telegram')
    await userEvent.type(screen.getByLabelText('What happened'), 'private-threat-xyz')
    await userEvent.click(screen.getByRole('button', { name: 'Add to record' }))
    const record = screen.getByRole('region', { name: 'Your record' })
    expect(record).toHaveTextContent('private-threat-xyz')
    expect(document.querySelectorAll('input[type=file], input[type=password]')).toHaveLength(0)
    expect(f).not.toHaveBeenCalled()
    expect(sessionStorage.length + localStorage.length).toBe(0)
    await userEvent.click(within(record).getByRole('button', { name: 'Remove 1' }))
    expect(record).not.toHaveTextContent('private-threat-xyz')
  })

  it('links to official reporting help, in a new tab without passing the page address', async () => {
    renderApp('/online-abuse')
    await userEvent.click(screen.getByRole('button', { name: /report it/i }))
    await userEvent.click(screen.getByRole('button', { name: 'Telegram' }))
    const link = screen.getByRole('link', { name: /open official help: telegram/i })
    expect(link).toHaveAttribute('href', 'https://telegram.org/faq')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: /stopncii/i })).toHaveAttribute('href', 'https://stopncii.org/')
  })
})

describe('Know your rights (FR-44)', () => {
  const openChildMarriage = () => userEvent.click(screen.getByRole('button', { name: /Learn your rights: Child and forced marriage/ }))

  it('shows a short notice, search and one card per topic', () => {
    renderApp('/rights')
    expect(screen.getByTestId('rights-disclaimer')).toHaveTextContent(/not legal advice/)
    expect(screen.getByTestId('review-status')).toHaveTextContent(/not yet reviewed by a qualified Ethiopian legal professional/)
    expect(screen.getAllByTestId('topic-card')).toHaveLength(TOPICS.length)
    expect(screen.getByLabelText('What would you like to understand?')).toBeInTheDocument()
  })

  it('search narrows the cards, says so when nothing matches, and stores nothing', async () => {
    renderApp('/rights')
    const box = screen.getByLabelText('What would you like to understand?')
    await userEvent.type(box, 'harassment')
    expect(screen.getAllByTestId('topic-card')[0]).toHaveTextContent(/harassment/i)
    await userEvent.clear(box)
    await userEvent.type(box, 'zzzqqq')
    expect(screen.getByTestId('no-results')).toBeInTheDocument()
    expect(sessionStorage.length).toBe(0)
    expect(localStorage.length).toBe(0)
  })

  it('a topic shows the cited law first, keeps the rest in drop-downs, and every point is cited', async () => {
    renderApp('/rights')
    await openChildMarriage()
    const art = screen.getByTestId('rights-article')
    expect(within(screen.getByTestId('glance')).getAllByRole('listitem')).toHaveLength(3)
    expect(within(art).getByRole('button', { name: 'What the law says' })).toHaveAttribute('aria-expanded', 'true')
    for (const h of ['Your rights and protections', 'Limits and gaps', 'Sources'])
      expect(within(art).getByRole('button', { name: h })).toHaveAttribute('aria-expanded', 'false')
    expect(within(art).getAllByTestId('citation')).toHaveLength(RIGHTS_TEXT.en.topics['child-marriage'].law.length)
    expect(within(art).getAllByRole('link', { name: /Criminal Code 414\/2004, Art\. 648/ }).length).toBeGreaterThan(0)
    await userEvent.click(within(art).getByRole('button', { name: 'Open all' }))
    within(art).getAllByRole('link').filter((l) => l.getAttribute('target') === '_blank')
      .forEach((l) => expect(l.getAttribute('href')).toMatch(/^https:\/\//))
  })

  it('opening a drop-down does not move the page or the focus back to the top', async () => {
    const scroll = vi.fn()
    window.scrollTo = scroll as unknown as typeof window.scrollTo
    renderApp('/rights')
    await openChildMarriage()
    expect(scroll).toHaveBeenCalledTimes(1) // once, when the article opens
    const btn = screen.getByRole('button', { name: 'Limits and gaps' })
    await userEvent.click(btn)
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(btn)
  })

  it('myth or fact reveals the fact, and related topics open', async () => {
    renderApp('/rights')
    await openChildMarriage()
    expect(screen.getByTestId('myth-fact')).not.toHaveTextContent(/Article 587/)
    await userEvent.click(screen.getByRole('button', { name: 'Show me' }))
    expect(screen.getByTestId('myth-fact')).toHaveTextContent(/Article 587/)
    await userEvent.click(screen.getByRole('button', { name: 'Abuse of children' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Abuse of children' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show me' })).toBeInTheDocument()
  })

  it.each(['am', 'om', 'ti', 'ar'] as const)('follows the chosen language: %s', async (lang) => {
    sessionStorage.setItem('kelela.lang', lang)
    renderApp('/rights')
    const text = RIGHTS_TEXT[lang]
    expect(screen.getByRole('heading', { level: 1, name: text.ui.heading })).toBeInTheDocument()
    expect(screen.getByTestId('rights-disclaimer')).toHaveTextContent(text.ui.draftTranslation)
    await userEvent.click(screen.getByRole('button', { name: `${text.ui.learn}: ${text.topics['child-marriage'].title}` }))
    await userEvent.click(screen.getByRole('button', { name: text.ui.openAll }))
    expect(screen.getByText(text.topics['child-marriage'].law[2])).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: text.ui.next })).toBeInTheDocument()
    sessionStorage.clear()
  })
})

describe('Know your rights content rules', () => {
  // word order differs between languages, so compare which numbers appear, not their order
  const numbers = (t: string) => (t.match(/\d+/g) ?? []).sort().join(' ')

  it('every point cites known sources', () => {
    for (const t of TOPICS) {
      expect(t.law).toHaveLength(RIGHTS_TEXT.en.topics[t.id].law.length)
      expect(t.limits).toHaveLength(RIGHTS_TEXT.en.topics[t.id].limits.length)
      expect(t.rights).toHaveLength(RIGHTS_TEXT.en.topics[t.id].rights.length)
      for (const id of [...[...t.law, ...t.rights, ...t.limits].flatMap((p) => p.src), ...t.myth]) expect(SOURCE_BY_ID[id], `${t.id}:${id}`).toBeDefined()
      for (const p of t.law) expect(p.src.length, t.id).toBeGreaterThan(0)
      for (const r of t.related) expect(TOPIC_BY_ID[r]).toBeDefined()
    }
  })

  it.each(['am', 'om', 'ti', 'ar'] as const)('%s is complete and keeps every article number and penalty figure', (lang) => {
    for (const t of TOPICS) {
      const en = RIGHTS_TEXT.en.topics[t.id]
      const tr = RIGHTS_TEXT[lang].topics[t.id]
      expect(tr.law, t.id).toHaveLength(en.law.length)
      expect(tr.limits, t.id).toHaveLength(en.limits.length)
      expect(tr.rights, t.id).toHaveLength(en.rights.length)
      en.law.forEach((line, i) => expect(numbers(tr.law[i]), `${lang} ${t.id} law ${i}`).toBe(numbers(line)))
      en.rights.forEach((line, i) => expect(numbers(tr.rights[i]), `${lang} ${t.id} rights ${i}`).toBe(numbers(line)))
      for (const k of ['title', 'short', 'myth', 'fact', 'help'] as const) expect(tr[k], `${lang} ${t.id} ${k}`).not.toBe(en[k])
    }
  })

  it('has no phone numbers or promises and stays marked unreviewed', () => {
    const all = JSON.stringify(RIGHTS_TEXT.en)
    expect(all).not.toMatch(/\b\d{3,}[-\s]\d{3,}\b/)
    expect(all).not.toMatch(/hotline|you will win|guarantee that|100%/i)
    expect(META.reviewed).toBe(false)
    expect(SOURCES.some((s) => s.verified === 'summary')).toBe(true)
  })
})
