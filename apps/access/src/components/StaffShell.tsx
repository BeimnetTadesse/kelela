import { useRouteFocus } from '../hooks/useRouteFocus'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Logo from './Logo'

// One shell for KELELA Connect (provider staff) and KELELA Intelligence (platform administration):
// dark-navy sidebar, slim top bar with the area name and the signed-in person, wide content area.
// No survivor navigation and no quick-exit here (staff area, FR separation of realms).
const P = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>
)
const ICON: Record<string, string> = {
  overview: 'M4 13h6V4H4zM14 20h6V11h-6zM14 4h6v4h-6zM4 20h6v-3H4z',
  requests: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  organisation: 'M4 21V7l8-4 8 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01',
  services: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11zM12 10m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  numbers: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  knowledge: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h7',
  audit: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10',
}

export type StaffNavItem = { to: string; label: string; icon: keyof typeof ICON | string }

export default function StaffShell({
  product, home, items, person, detail, onSignOut, banner, children,
}: {
  product: 'Connect' | 'Intelligence'
  home: string
  items: StaffNavItem[]
  person?: string
  detail?: string
  onSignOut?: () => void
  banner: string
  children: ReactNode
}) {
  useRouteFocus()
  const current = person ? person.trim().charAt(0).toUpperCase() : ''
  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3 focus:text-slate-900">Skip to main content</a>
      <aside className="bg-teal-900 text-teal-100 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Link to={home} aria-label={`KELELA ${product} home`} className="rounded"><Logo product={product} tone="light" /></Link>
        </div>
        {items.length > 0 && (
          <nav aria-label={product === 'Connect' ? 'Staff' : 'Platform sections'} className="flex flex-wrap gap-1 px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0">
            {items.map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.95rem] transition-colors ${
                    isActive ? 'bg-white font-semibold text-teal-900 shadow-sm' : 'text-teal-100 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <P d={ICON[i.icon] ?? ICON.overview} />
                {i.label}
              </NavLink>
            ))}
          </nav>
        )}
        {person && (
          <div className="m-3 rounded-xl bg-white/10 p-3 text-sm">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 font-semibold text-teal-900">{current}</span>
              <p className="min-w-0">
                <span className="block truncate font-semibold text-white">{person}</span>
                {detail && <span className="block truncate text-teal-200">{detail}</span>}
              </p>
            </div>
            {onSignOut && (
              <button type="button" onClick={onSignOut} className="mt-3 min-h-11 w-full rounded-lg border border-white/30 px-3 font-medium text-white hover:bg-white/10">Sign out</button>
            )}
          </div>
        )}
      </aside>
      <div className="min-w-0 flex-1">
        <p className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-[0.8rem] text-amber-950" role="note">{banner}</p>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl p-5 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
