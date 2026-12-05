import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Layout from '../components/Layout'
import { ChatProvider } from '../context/Chat'
import { LanguageProvider } from '../i18n/LanguageContext'
import About from '../pages/About'
import Accessibility from '../pages/Accessibility'
import GetApp from '../pages/GetApp'

function renderAt(path: string) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('[]'))))
  render(
    <QueryClientProvider client={new QueryClient()}><LanguageProvider><ChatProvider><MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="about" element={<About />} />
          <Route path="app" element={<GetApp />} />
          <Route path="accessibility" element={<Accessibility />} />
        </Route>
      </Routes>
    </MemoryRouter></ChatProvider></LanguageProvider></QueryClientProvider>,
  )
}
beforeEach(() => { vi.unstubAllGlobals(); sessionStorage.clear() })

describe('keyboard and screen reader support', () => {
  it('offers a skip link first, and no focus is taken on first load', async () => {
    renderAt('/about')
    expect(document.activeElement).toBe(document.body)
    await userEvent.tab()
    expect(document.activeElement).toHaveAttribute('href', '#main')
  })

  it('moves focus to the new page heading after navigating', async () => {
    renderAt('/about')
    await userEvent.click(screen.getByRole('link', { name: 'Get the App' }))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Get the App' })))
  })

  it('has a help page listing the usual keys', async () => {
    renderAt('/about')
    await userEvent.click(screen.getByRole('link', { name: 'Keyboard and screen reader help' }))
    expect(screen.getByRole('table', { name: /NVDA and JAWS/ })).toHaveTextContent('Next heading')
  })

  it('opens the chat with the keyboard, closes it with Escape and returns focus to what opened it', async () => {
    renderAt('/about')
    const opener = screen.getAllByRole('button', { name: 'Ask the guide' })[0]
    opener.focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('dialog', { name: 'Talk to the KELELA Guide' })).toBeInTheDocument()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/your question/i)))
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })
})
