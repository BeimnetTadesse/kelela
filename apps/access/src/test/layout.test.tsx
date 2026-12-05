import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import Layout from '../components/Layout'
import Home from '../pages/Home'
import Placeholder from '../pages/Placeholder'
import { LanguageProvider } from '../i18n/LanguageContext'

function renderAt(path: string) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="services" element={<Placeholder title="Find services" milestone="M3" />} />
            <Route path="guide" element={<Placeholder title="Guide" milestone="M5" />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  )
}

const replace = vi.fn()
const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })))

beforeEach(() => {
  replace.mockClear()
  fetchMock.mockClear()
  Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true })
  vi.stubGlobal('fetch', fetchMock)
})

describe('persistent Get help now (FR-25)', () => {
  it.each(['/', '/services', '/guide'])('is a plain link to the static emergency page on %s', (path) => {
    renderAt(path)
    const link = screen.getByTestId('get-help-now')
    expect(link).toHaveAttribute('href', '/emergency.html')
    expect(link).toHaveTextContent('Get help now')
  })
})

describe('quick exit (FR-02, NFR-25)', () => {
  it('clears tab storage, ends the session, and replaces history with an ordinary website', async () => {
    sessionStorage.setItem('kelela.lang', 'en')
    renderAt('/')
    await userEvent.click(screen.getByTestId('quick-exit'))
    expect(sessionStorage.length).toBe(0)
    expect(replace).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\//))
    const call = (fetchMock.mock.calls as unknown as [string, RequestInit][]).find(([u]) => u === '/api/v1/session')
    expect(call).toBeDefined()
    const [url, init] = call as [string, RequestInit]
    expect(url).toBe('/api/v1/session')
    expect(init.method).toBe('DELETE')
  })

  it('also works from the keyboard: Esc twice', async () => {
    renderAt('/')
    await userEvent.keyboard('{Escape}')
    expect(replace).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(replace).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\//))
  })
})

describe('language selector (FR-01, D10)', () => {
  it('lists five languages with plain names and no draft tags or notices', async () => {
    renderAt('/')
    const select = screen.getByLabelText('Language')
    expect(select.querySelectorAll('option')).toHaveLength(5)
    const labels = Array.from(select.querySelectorAll('option')).map((o) => o.textContent)
    expect(labels[0]).toBe('English')
    for (const l of labels) expect(l).not.toMatch(/draft|\(/i)
    await userEvent.selectOptions(select, 'am')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('switching language really changes the page, and stores only the tab choice', async () => {
    renderAt('/')
    const select = screen.getByLabelText('Language')
    await userEvent.selectOptions(select, 'am')
    expect(screen.getByRole('heading', { name: 'ቀጣዩን የሚወስኑት እርስዎ ነዎት።' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('am')
    expect(document.documentElement.dir).toBe('ltr')
    expect(sessionStorage.getItem('kelela.lang')).toBe('am')
    expect(localStorage.length).toBe(0) // nothing persistent
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'ቋንቋ' }), 'om')
    expect(screen.getByRole('heading', { name: 'Wanti itti aanu isin murteessitu.' })).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Afaan' }), 'ti')
    expect(screen.getByRole('heading', { name: 'እቲ ዝቕጽል ዝውስን ንስኻትኩም ኢኹም።' })).toBeInTheDocument()
  })

  it('Arabic switches the page to right-to-left', async () => {
    renderAt('/')
    await userEvent.selectOptions(screen.getByLabelText('Language'), 'ar')
    expect(screen.getByRole('heading', { name: 'أنتِ من يقرر ما يحدث بعد ذلك.' })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'اللغة' }), 'en')
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('anything not translated falls back to English, never to a blank or a key name', async () => {
    renderAt('/')
    await userEvent.selectOptions(screen.getByLabelText('Language'), 'om')
    const link = screen.getByTestId('get-help-now')
    expect(link.textContent?.trim()).toBeTruthy()
    expect(link.textContent).not.toMatch(/^[a-z]+\.[a-zA-Z.]+$/) // no raw key names
    expect(link).toHaveAttribute('href', '/emergency.html')
  })
})

describe('honest copy (NFR-14, NFR-25)', () => {
  it('states limits and never overpromises', () => {
    renderAt('/')
    expect(screen.getByText(/cannot erase your browser history/i)).toBeInTheDocument()
    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(/100% private|you are safe|completely anonymous/i)
  })
})
