import { useChat } from '../context/Chat'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useHasRequests } from '../hooks/useHasRequests'
import { useT } from '../i18n/LanguageContext'

// Simple outline icons (decorative). Stroke only, one weight, so they stay light on slow phones.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)
const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
const ICONS: Record<string, ReactNode> = {
  services: <Icon><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon>,
  happening: <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></Icon>,
  guide: <Icon><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></Icon>,
  online: <Icon><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></Icon>,
  rights: <Icon><path d="M12 4v16M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z" /></Icon>,
  requests: <Icon><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></Icon>,
}

export default function Home() {
  const { setOpen: setChat } = useChat()
  const { t } = useT()
  const hasRequests = useHasRequests()
  const cards = [
    { to: '/whats-happening', icon: 'happening', title: t.nav.whatsHappening, text: t.home.startHappeningText },
    { to: '/online-abuse', icon: 'online', title: t.nav.onlineAbuse, text: t.home.onlineText },
    { to: '/rights', icon: 'rights', title: t.nav.rights, text: t.home.rightsText },
    ...(hasRequests ? [{ to: '/my-requests', icon: 'requests', title: t.home.myRequestsTitle, text: t.home.myRequestsText }] : []),
  ]
  return (
    <div className="space-y-12">
      {/* Hero: statement on the left, the two main paths on the right. */}
      <section className="k-navy k-hero overflow-hidden rounded-2xl">
        <div className="grid gap-10 p-8 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:p-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-teal-100">KELELA Access</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.12] tracking-tight lg:text-5xl">{t.home.heading}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-teal-100">{t.home.intro}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-1">
              {t.home.reassure.map((x) => (
                <li key={x} className="flex items-start gap-3 text-[0.95rem] text-teal-50">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"><Check /></span>
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3" aria-label="Start here">
            <Link to="/services" className="group flex items-center gap-4 rounded-xl bg-white p-5 text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800">{ICONS.services}</span>
              <span className="flex-1">
                <span className="block text-lg font-semibold text-teal-900">{t.nav.findServices}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{t.home.startServicesText}</span>
              </span>
              <span className="text-teal-800 transition group-hover:translate-x-1"><Arrow /></span>
            </Link>
            <button type="button" onClick={() => setChat(true)} className="group flex w-full items-center text-start gap-4 rounded-xl border border-white/25 bg-white/10 p-5 text-white transition hover:bg-white/15">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">{ICONS.guide}</span>
              <span className="flex-1">
                <span className="block text-lg font-semibold">{t.home.startGuide}</span>
                <span className="mt-0.5 block text-sm text-teal-100">{t.home.startGuideText}</span>
              </span>
              <span className="transition group-hover:translate-x-1"><Arrow /></span>
            </button>
          </div>
        </div>
      </section>

      {/* Learn: a list of rows, not a grid of identical tiles. */}
      <section className="grid gap-8 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{t.nav.whatsHappening}</h2>
          <p className="mt-3 max-w-sm text-slate-600">{t.home.startHappeningText}</p>
        </div>
        <ul className="k-card divide-y divide-slate-200 overflow-hidden">
          {cards.map((c) => (
            <li key={c.to}>
              <Link to={c.to} className="group flex items-center gap-5 px-6 py-5 transition hover:bg-teal-50">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800">{ICONS[c.icon]}</span>
                <span className="flex-1">
                  <span className="block text-lg font-semibold text-teal-900">{c.title}</span>
                  <span className="mt-0.5 block text-slate-600">{c.text}</span>
                </span>
                <span className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-800"><Arrow /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Privacy band on powder blue. */}
      <section className="rounded-2xl bg-teal-100 p-8 lg:p-10">
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr] lg:items-start lg:gap-10">
          <h2 className="text-2xl font-semibold tracking-tight text-teal-900">{t.home.privacyHeading}</h2>
          <p className="text-lg leading-relaxed text-slate-800">{t.home.privacyBody}</p>
        </div>
      </section>
    </div>
  )
}
