import { A11Y } from '../content/a11y'
import { useRouteFocus } from '../hooks/useRouteFocus'
import { useEffect } from 'react'
import { Link, Outlet } from 'react-router-dom'
import Logo from './Logo'
import Nav from './Nav'
import ChatWidget from './ChatWidget'
import LanguageSelect from './LanguageSelect'
import { useT } from '../i18n/LanguageContext'
import { installEscapeExit, quickExit } from '../lib/quickExit'

// Looks like the "Ask the guide" button, but smaller.
const workspaceButton = 'inline-flex min-h-11 items-center rounded-full border-2 border-white/80 bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export default function Layout() {
  const { t, lang } = useT()
  useRouteFocus(['/guide']) // /guide opens the chat, which takes focus itself

  // Keyboard quick exit: press Esc twice within 800 ms (FR-02).
  useEffect(() => installEscapeExit(), [])

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3"
      >
        {t.skip}
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-[0_6px_20px_-16px_rgb(23_43_69/0.35)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 lg:px-8">
          <a href="/" aria-label={t.brand} className="me-auto rounded py-1 focus:outline-offset-2">
            <Logo product="Access" />
          </a>
          <LanguageSelect />
          {/* Same place on every screen (WCAG 3.2.6 Consistent Help). Plain link: works
              even if the app's JavaScript or API fail. */}
          <div className="grid w-full grid-cols-2 gap-2 sm:gap-3 lg:flex lg:w-auto lg:border-s lg:border-slate-200 lg:ps-4">
            <a
              href="/emergency.html"
              data-testid="get-help-now"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-700 px-3 text-center text-sm font-semibold leading-tight text-white shadow-sm transition-colors hover:bg-red-800 sm:px-5 sm:text-[0.95rem]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false" className="shrink-0"><path d="M12 5v14M5 12h14" /></svg>
              {t.getHelp}
            </a>
            <button
              type="button"
              onClick={quickExit}
              data-testid="quick-exit"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold leading-tight text-slate-800 transition-colors hover:border-slate-800 hover:bg-slate-50 sm:px-4 sm:text-[0.95rem]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="shrink-0 rtl:-scale-x-100"><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9" /></svg>
              {t.quickExit}
            </button>
          </div>
        </div>
        <div className="border-t border-slate-100">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <Nav />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 scroll-mt-40 px-5 py-8 lg:px-8">
        <Outlet />
      </main>

      <footer className="k-footer mt-8 bg-teal-900 text-teal-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pb-24 pt-8 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div className="max-w-md">
            <Logo product="Access" tone="light" />
            <p className="mt-3 text-sm text-teal-200">{t.quickExitHint}.</p>
            <Link to="/accessibility" className="inline-flex min-h-11 items-center text-sm text-white underline">{A11Y[lang].help}</Link>
            <nav aria-label="KELELA workspaces" lang="en" dir="ltr" className="mt-2 flex flex-wrap gap-2">
              <Link to="/ussd" className={workspaceButton}>USSD simulator</Link>
              <Link to="/provider/login" className={workspaceButton}>KELELA Providers</Link>
              <Link to="/platform/login" className={workspaceButton}>KELELA Admin</Link>
              {import.meta.env?.VITE_API_DOCS === 'true' && (
                <a href="/api/docs" className={workspaceButton}>API documentation</a>
              )}
            </nav>
          </div>
          <div className="max-w-2xl space-y-2 text-sm leading-relaxed text-teal-100">
            <p>{t.home.limitsBody}</p>
            <p className="text-teal-200" role="note">{t.demoBanner}</p>
          </div>
        </div>
      </footer>

      <ChatWidget />
    </div>
  )
}
