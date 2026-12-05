import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Layout from '../components/Layout'
import Nav from '../components/Nav'
import { ABOUT } from '../content/about'
import { ChatProvider } from '../context/Chat'
import { appUrl } from '../lib/appLink'
import { LanguageProvider } from '../i18n/LanguageContext'
import About from '../pages/About'

function renderAt(path: string, ui?: React.ReactNode) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{"outcome":"fallback","message":"No reviewed information.","cards":[]}'))))
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}><LanguageProvider><ChatProvider><MemoryRouter initialEntries={[path]}>
      {ui ?? (
        <Routes>
          <Route element={<Layout />}>
            <Route path="about" element={<About />} />
            <Route path="guide" element={<About />} />
            <Route path="rights" element={<p>rights page</p>} />
          </Route>
        </Routes>
      )}
    </MemoryRouter></ChatProvider></LanguageProvider></QueryClientProvider>,
  )
}
beforeEach(() => { vi.unstubAllGlobals(); sessionStorage.clear() })

describe('About us page', () => {
  it('has no chat or cards on the page, and its steps can be picked', async () => {
    renderAt('/about')
    expect(screen.getByRole('heading', { level: 1, name: 'About KELELA' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText(/browse reviewed cards/i)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /you decide/i }))
    expect(screen.getByText(/only if you say yes/i)).toBeInTheDocument()
  })

  it('is the last page in the navigation, followed by the Get the App button', () => {
    sessionStorage.setItem('kelela.lang', 'am')
    renderAt('/', <Nav />)
    const links = screen.getAllByRole('link')
    expect(links[links.length - 2]).toHaveAttribute('href', '/about')
    expect(links[links.length - 2]).toHaveTextContent(ABOUT.am.nav)
    expect(links[links.length - 1]).toHaveAttribute('href', '/app')
    expect(links.some((l) => l.getAttribute('href') === '/safety')).toBe(false)
    expect(links.some((l) => l.getAttribute('href') === '/guide')).toBe(false)
  })
})

describe('floating guide chat', () => {
  const launcher = () => screen.getByRole('button', { name: 'Ask the guide', expanded: false })

  it('opens from any page, and keeps the conversation when closed and reopened', async () => {
    renderAt('/rights')
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(launcher())
    await userEvent.type(screen.getByLabelText(/your question/i), 'hello there{Enter}')
    expect(await screen.findByText('No reviewed information.')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getAllByRole('button', { name: /ask the guide/i, expanded: false })[0])
    expect(screen.getByRole('dialog')).toHaveTextContent('hello there')
  })

  it('old /guide links open the chat', async () => {
    renderAt('/guide')
    expect(await screen.findByRole('dialog', { name: 'Talk to the KELELA Guide' })).toBeInTheDocument()
  })
})

describe('Get the App', () => {
  it('only uses a configured https address', () => {
    expect(appUrl(undefined)).toBeNull()
    expect(appUrl('javascript:alert(1)')).toBeNull()
    expect(appUrl('https://example.org/app')).toBe('https://example.org/app')
  })
})

describe('About us explains the whole system without overclaiming', () => {
  it('names the three parts, says what is only planned, and what quick exit cannot do', () => {
    renderAt('/about')
    for (const name of ['KELELA Access', 'KELELA Connect', 'KELELA Intelligence']) expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    expect(screen.getByText(/no real provider is connected yet/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /quick reports \(planned\)/i })).toBeInTheDocument()
    expect(screen.getByText(/cannot erase your browser history, screenshots/i)).toBeInTheDocument()
  })
})
