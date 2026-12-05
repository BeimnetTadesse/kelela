import { useState } from 'react'
import { ABOUT } from '../content/about'
import { ONLINE } from '../content/onlineTools'
import { appUrl } from '../lib/appLink'
import { NavLink, useLocation } from 'react-router-dom'
import { useHasRequests } from '../hooks/useHasRequests'
import { useT } from '../i18n/LanguageContext'

export default function Nav() {
  const { t, lang } = useT()
  const [open, setOpen] = useState(false)
  const hasRequests = useHasRequests()
  const { pathname } = useLocation()
  const external = appUrl()
  const appButton = 'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-800 px-4 text-[0.9rem] font-semibold text-white shadow-sm transition-colors hover:bg-teal-900 lg:min-h-10 lg:w-auto'
  const appLabel = (
    <>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false" className="shrink-0"><rect x="6" y="3" width="12" height="18" rx="2.5" /><path d="M11 17.5h2" /></svg>
      {ONLINE[lang].getApp}
    </>
  )
  const items = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/whats-happening', label: t.nav.whatsHappening },
    { to: '/services', label: t.nav.findServices },
    { to: '/online-abuse', label: t.nav.onlineAbuse },
    { to: '/rights', label: t.nav.rights },
    ...(hasRequests ? [{ to: '/my-requests', label: 'My requests' }] : []),
    { to: '/about', label: ABOUT[lang].nav },
  ]
  return (
    <nav
      aria-label={t.navLabel}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        e.currentTarget.querySelector('button')?.focus()
      }}
    >
      <button
        type="button"
        className="my-2 flex min-h-11 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 font-semibold text-slate-800 lg:hidden"
        aria-expanded={open}
        aria-controls="main-nav-list"
        onClick={() => setOpen((o) => !o)}
      >
        {t.menu}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
      </button>
      <ul id="main-nav-list" className={`${open ? 'flex' : 'hidden'} flex-col gap-1 pb-3 lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-4 lg:gap-y-0 lg:py-0`}>
        {items.map((i) => (
          <li key={i.to}>
            <NavLink
              to={i.to}
              end={i.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `relative flex min-h-12 items-center rounded-md px-3 text-[0.9rem] font-medium transition-colors after:absolute after:bottom-0 after:h-[3px] after:rounded-t-full max-lg:after:hidden lg:rounded-none lg:px-0.5 lg:after:inset-x-0 xl:text-[0.95rem] ${
                  isActive || (i.to === '/about' && pathname === '/guide')
                    ? 'font-semibold text-teal-900 after:bg-teal-800 max-lg:bg-teal-50'
                    : 'text-slate-600 hover:text-teal-900 hover:after:bg-teal-200 max-lg:hover:bg-teal-50'
                }`
              }
            >
              {i.label}
            </NavLink>
          </li>
        ))}
        <li className="flex items-center py-1">
          {external
            ? <a href={external} className={appButton}>{appLabel}</a>
            : <NavLink to="/app" onClick={() => setOpen(false)} className={appButton}>{appLabel}</NavLink>}
        </li>
      </ul>
    </nav>
  )
}
