import { chatAm } from '../content/chat'
import { ListenButton } from '../components/VoiceControls'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import rules from '../guide/emergencyRules.json'
import { isEmergencyText } from '../guide/emergency'
import { pickVoice } from '../lib/voice'
import type { AskResponse, KnowledgeCard } from '../api/guide'
import { LanguageProvider } from '../i18n/LanguageContext'
import Guide from '../components/GuideChat'

const card: KnowledgeCard = {
  slug: 'trusted-person', topic: 'support', title: 'Choosing someone you trust', summary: 'A trusted person can be a friend.',
  body: ['First paragraph.', 'Second paragraph.'], risk_class: 'general', source: 'Prototype team draft (KELELA prototype)',
  reviewers: [{ name: 'FICTIONAL Reviewer A (GBV practitioner)', role: 'gbv_practitioner', date: '2026-12-04' }],
  review_expires_at: '2027-06-02', synthetic: true,
}
const list = [{ slug: card.slug, topic: card.topic, title: card.title, summary: card.summary }]

function setup(askResponse?: AskResponse) {
  const f = vi.fn((url: string) => {
    const u = String(url)
    if (u.endsWith('/knowledge/cards')) return Promise.resolve(new Response(JSON.stringify(list)))
    if (u.includes('/knowledge/cards/')) return Promise.resolve(new Response(JSON.stringify(card)))
    if (u.endsWith('/assistant/chat')) return Promise.resolve(new Response(JSON.stringify(askResponse ?? { outcome: 'fallback', message: 'No reviewed information.', cards: [] })))
    return Promise.resolve(new Response('{}', { status: 404 }))
  })
  vi.stubGlobal('fetch', f)
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <LanguageProvider><MemoryRouter><Guide /></MemoryRouter></LanguageProvider>
    </QueryClientProvider>,
  )
  return f
}
const askCalls = (f: ReturnType<typeof vi.fn>) => f.mock.calls.filter((c) => String(c[0]).endsWith('/assistant/chat'))

beforeEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); localStorage.clear() })

describe('local emergency detection', () => {
  it('uses the shared rules file', () => {
    expect(rules.phrases.en.length).toBeGreaterThan(10)
    expect(isEmergencyText('He has a knife')).toBe(true)
    expect(isEmergencyText("she’s outside my door")).toBe(true)
    expect(isEmergencyText('what is a safety plan')).toBe(false)
    expect(isEmergencyText('a begun knifeless plan')).toBe(false)
  })

  it('shows the emergency panel while typing and never sends the message', async () => {
    const f = setup()
    await userEvent.type(screen.getByLabelText(/your question/i), 'he is choking me')
    expect(screen.getByRole('alert')).toHaveTextContent(/this sounds urgent/i)
    expect(screen.getByRole('link', { name: /get help now/i })).toHaveAttribute('href', '/emergency.html')
    const btn = screen.getByRole('button', { name: /^ask$/i })
    expect(btn).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/your question/i), '{Enter}')
    expect(askCalls(f)).toHaveLength(0)
  })
})

describe('asking', () => {
  it('shows cards with the demo-review tag and no citation block', async () => {
    const f = setup({ outcome: 'cards', message: 'These are reviewed cards.', cards: [card] })
    await userEvent.type(screen.getByLabelText(/your question/i), 'who can I trust')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    const answer = await screen.findByRole('region', { name: /answer/i })
    expect(answer).toHaveTextContent('First paragraph.')
    expect(answer).toHaveTextContent(/fictional review/i)
    expect(answer).not.toHaveTextContent(/Source:|Reviewer A/)
    const [, init] = askCalls(f)[0]
    expect((init as RequestInit).method).toBe('POST')
    expect((init as RequestInit).headers).toMatchObject({ 'X-Kelela-Client': '1' })
    expect(String(askCalls(f)[0][0])).not.toContain('trust') // never in the URL
  })

  it('fallback and refusal offer a person, never a guess', async () => {
    setup({ outcome: 'refused', message: 'I cannot help with that.', cards: [] })
    await userEvent.type(screen.getByLabelText(/your question/i), 'should I divorce him')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    expect(await screen.findByText(/cannot help with that/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /find services/i })).toHaveAttribute('href', '/services')
  })

  it('server emergency outcome shows the emergency panel', async () => {
    setup({ outcome: 'emergency', message: 'urgent', cards: [] })
    await userEvent.type(screen.getByLabelText(/your question/i), 'something unclear')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    expect(await screen.findByText(/this sounds urgent/i)).toBeInTheDocument()
  })

  it('shows the question only on screen: never stored or put in the URL; clear removes it', async () => {
    setup({ outcome: 'fallback', message: 'No reviewed information.', cards: [] })
    const input = screen.getByLabelText(/your question/i)
    await userEvent.type(input, 'private-words-xyz')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    await screen.findByText(/no reviewed information/i)
    expect(screen.getByText('private-words-xyz')).toBeInTheDocument()
    expect(input).toHaveValue('')
    expect(JSON.stringify({ ...localStorage })).not.toContain('private-words')
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('private-words')
    expect(window.location.href).not.toContain('private-words')
    await userEvent.click(screen.getByRole('button', { name: /clear question/i }))
    expect(screen.queryByText('private-words-xyz')).toBeNull()
    expect(screen.queryByText(/no reviewed information/i)).toBeNull()
  })

  it('shows a calm message when the server fails', async () => {
    vi.stubGlobal('fetch', vi.fn((u: string) => Promise.resolve(String(u).endsWith('/chat') ? new Response('', { status: 500 }) : new Response('[]'))))
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={qc}><LanguageProvider><MemoryRouter><Guide /></MemoryRouter></LanguageProvider></QueryClientProvider>)
    await userEvent.type(screen.getByLabelText(/your question/i), 'hello there')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    expect(await screen.findByText(/could not answer right now/i)).toBeInTheDocument()
  })
})

describe('honesty', () => {
  it('says that reviews are fictional demo reviews', () => {
    setup()
    expect(screen.getByRole('note')).toHaveTextContent(/demo reviewers/)
  })
})

describe('grounded answers (RAG)', () => {
  const rag: AskResponse = {
    outcome: 'answered', language: 'en', message: 'A health worker can offer care.\n\n- **Listen** first\n- Offer choices', cards: [],
    notices: ['This is general information, not professional advice.'],
    sources: [{ n: 1, chunk_id: 'c-1', title: 'Clinical management of rape', issuer: 'WHO', page: 12, section: 'Care', language: 'en', category: 'health',
      publication_date: '2022-05-25', last_verified_at: null, review_status: 'approved', source_url: null, excerpt: 'Offer first-line support.' }],
  }

  it('shows a formatted answer and notice, without citations or a source list', async () => {
    setup(rag)
    await userEvent.type(screen.getByLabelText(/your question/i), 'what can a health worker do')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    const answer = await screen.findByRole('region', { name: /answer/i })
    await screen.findByText(/offer care/i)
    expect(answer.querySelectorAll('li')).toHaveLength(2)
    expect(answer.querySelector('strong')).toHaveTextContent('Listen')
    expect(answer).not.toHaveTextContent('**')
    expect(answer).toHaveTextContent(/general information/i)
    expect(answer).not.toHaveTextContent(/Sources|Clinical management|page 12/)
  })

  it('sends the chosen answer language with the question', async () => {
    const f = setup(rag)
    await userEvent.selectOptions(screen.getByLabelText(/answer language/i), 'am')
    await userEvent.type(screen.getByLabelText(/your question/i), 'hello there')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    await screen.findByText(/offer care/i)
    expect(JSON.parse(String((askCalls(f)[0][1] as RequestInit).body))).toEqual({ question: 'hello there', language: 'am' })
  })

  it('feedback sends only the kind, language and chunk ids, never the question', async () => {
    const f = setup(rag)
    await userEvent.type(screen.getByLabelText(/your question/i), 'secret-question-text')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    await userEvent.click(await screen.findByRole('button', { name: /wrong language/i }))
    const call = f.mock.calls.find((c) => String(c[0]).endsWith('/assistant/feedback'))!
    const body = String(((call as unknown as [string, RequestInit])[1]).body)
    expect(JSON.parse(body)).toEqual({ kind: 'wrong_language', language: 'en', chunk_ids: ['c-1'] })
    expect(body).not.toContain('secret-question-text')
  })

  it('voice is optional: without microphone support it says so and typing still works', () => {
    setup(rag)
    expect(screen.getByText(/voice input is not available/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/your question/i)).toBeEnabled()
  })

  it('read-aloud is never offered unless a matching voice exists, and never auto-plays', async () => {
    setup(rag)
    await userEvent.type(screen.getByLabelText(/your question/i), 'what can a health worker do')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    await screen.findByText(/offer care/i)
    expect(screen.queryByRole('button', { name: /read this answer aloud/i })).toBeNull()
  })

  it('shows the unavailable outcome with a person to contact, never a made-up answer', async () => {
    setup({ outcome: 'unavailable', language: 'en', message: 'The assistant cannot answer right now.', cards: [] })
    await userEvent.type(screen.getByLabelText(/your question/i), 'hello there')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    expect(await screen.findByText(/cannot answer right now/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /find services/i })).toBeInTheDocument()
  })
})

describe('scope of the assistant', () => {
  it('says what it is for before anything is typed', () => {
    setup()
    expect(screen.getByText(/What this assistant is for/)).toBeInTheDocument()
    expect(screen.getByText(/gender-based violence, online abuse, supporting survivors, reporting, and related laws/)).toBeInTheDocument()
  })

  it('an off-topic reply shows the message and points to a person, with no sources or feedback buttons', async () => {
    setup({ outcome: 'off_topic', language: 'en', message: 'I am the KELELA assistant, so I can only help with questions about KELELA.', cards: [] })
    await userEvent.type(screen.getByLabelText(/your question/i), 'capital of france')
    await userEvent.click(screen.getByRole('button', { name: /^ask$/i }))
    expect(await screen.findByText(/I am the KELELA assistant/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /find services/i })).toBeInTheDocument()
    expect(screen.queryByText(/^Sources/)).toBeNull()
    expect(screen.queryByRole('button', { name: /wrong language/i })).toBeNull()
  })
})

describe('read-aloud voice', () => {
  const v = (name: string, lang: string) => ({ name, lang })
  it('prefers a woman\'s voice, in the right language', () => {
    const voices = [v('Daniel', 'en-GB'), v('Samantha', 'en-US'), v('Microsoft Mekdes', 'am-ET'), v('Microsoft Ameha', 'am-ET')]
    expect(pickVoice(voices, 'en')?.name).toBe('Samantha')
    expect(pickVoice(voices, 'am')?.name).toBe('Microsoft Mekdes')
    expect(pickVoice([v('Google UK English Male', 'en-GB'), v('Google UK English Female', 'en-GB')], 'en')?.name).toMatch(/Female/)
    expect(pickVoice(voices, 'ti')).toBeUndefined()
    expect(pickVoice([v('Flo (English)', 'en-GB'), v('Samantha', 'en-US')], 'en')?.name).toBe('Samantha')
  })
})

describe('Amharic read-aloud without a device voice', () => {
  it('asks the server for audio only when pressed, then plays it', async () => {
    const play = vi.fn(() => Promise.resolve())
    vi.stubGlobal('Audio', class { src = ''; play = play; pause = vi.fn(); currentTime = 0; onended = null; onpause = null })
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const fetch = vi.fn(() => Promise.resolve(new Response(new Blob(['RIFF']))))
    vi.stubGlobal('fetch', fetch)
    render(<ListenButton t={chatAm} text="**ሰላም**። እርዳታ አለ።" lang="am" />)
    expect(fetch).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: chatAm.listen }))
    expect(await screen.findByRole('button', { name: chatAm.stopListening })).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith('/api/v1/assistant/speech', expect.objectContaining({ body: JSON.stringify({ text: 'ሰላም። እርዳታ አለ።' }) }))
    expect(play).toHaveBeenCalledTimes(2) // once silently inside the press, once with the answer
    vi.unstubAllGlobals()
  })
})
