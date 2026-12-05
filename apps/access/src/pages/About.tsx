import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ABOUT } from '../content/about'
import { aboutMore } from '../content/aboutMore'
import { useChat } from '../context/Chat'
import { useGuideText, useT } from '../i18n/LanguageContext'

const P = {
  services: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11zM12 10m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  chat: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  law: 'M12 4v16M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2.2.7 3.5 2.5 3.5 5.2',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10',
  phone: 'M6 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2C10.7 20 4 13.3 4 5a2 2 0 0 1 2-2z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v3',
  heart: 'M12 20s-8-4.7-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.3-8 11-8 11z',
  undo: 'M9 7H5V3M5 7a8 8 0 1 1-1 7',
  lock: 'M6 10h12v10H6zM8.5 10V7a3.5 3.5 0 0 1 7 0v3',
  exit: 'M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9',
} as const

const HELPS = [
  { key: 'services', to: '/services', tone: 'bg-teal-800', path: P.services },
  { key: 'guide', to: null, tone: 'bg-sky-600', path: P.chat },
  { key: 'rights', to: '/rights', tone: 'bg-indigo-700', path: P.law },
] as const

// Icons in the same order as the cards in content/aboutMore.ts.
const LAYER_ICONS = [P.person, P.people, P.shield]
const URGENT_ICONS = [P.phone, P.services, P.phone, P.clock]
const TRUST_ICONS = [P.chat, P.law]
const ACCESS_ICONS = [P.globe, P.eye, P.mic, P.heart]
const CONTROL_ICONS = [P.person, P.lock, P.undo, P.shield]

function Cards({ id, heading, items, icons, cols, lang }: { id: string; heading: string; items: { title: string; text: string; points?: string[] }[]; icons: string[]; cols: string; lang: string }) {
  return (
    <section aria-labelledby={id} lang={lang} className="space-y-5">
      <h2 id={id} className="text-center text-2xl font-semibold text-teal-900">{heading}</h2>
      <ul className={`grid gap-4 md:grid-cols-2 ${cols}`}>
        {items.map((x, i) => (
          <li key={x.title} className="k-card flex flex-col gap-3 p-6">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-100 text-teal-800"><Icon path={icons[i]} /></span>
            <h3 className="text-lg font-semibold text-teal-900">{x.title}</h3>
            <p className="text-sm leading-relaxed text-slate-600">{x.text}</p>
            {x.points && (
              <ul className="space-y-2 border-t border-slate-100 pt-3 text-sm">
                {x.points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden="true" className="font-bold text-teal-800">✓</span><span>{p}</span></li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Icon({ path, size = 24 }: { path: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={path} /></svg>
}

export default function About() {
  const { lang } = useT()
  const g = useGuideText()
  const a = ABOUT[lang]
  const { text: m, lang: more } = aboutMore(lang)
  const { setOpen } = useChat()
  const { pathname, key } = useLocation()
  const [step, setStep] = useState(0)

  // Old /guide links and bookmarks open the chat.
  useEffect(() => {
    if (pathname === '/guide') setOpen(true)
  }, [pathname, key, setOpen])

  const card = 'group flex h-full w-full flex-col items-start gap-3 rounded-3xl border border-slate-200 bg-white p-6 text-start shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:border-teal-800 hover:shadow-[var(--shadow-lift)]'

  return (
    <div className="space-y-14">
      <header className="k-navy k-hero overflow-hidden rounded-3xl px-6 py-12 text-center lg:px-12 lg:py-16">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-5xl">{a.heading}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-teal-100">{a.intro}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => setOpen(true)} className="min-h-12 rounded-full bg-white px-6 font-semibold text-teal-900 shadow-lg hover:bg-teal-50">{a.helps.guide.title}</button>
          <Link to="/services" className="inline-flex min-h-12 items-center rounded-full border border-white/50 px-6 font-semibold text-white hover:bg-white/10">{a.helps.services.title}</Link>
        </div>
      </header>

      <section aria-labelledby="purpose-h" lang={more} className="mx-auto max-w-3xl space-y-3 text-center">
        <h2 id="purpose-h" className="text-2xl font-semibold text-teal-900">{m.purposeHeading}</h2>
        <p className="text-lg leading-relaxed">{m.purpose}</p>
        <p role="note" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{m.prototype}</p>
      </section>

      <Cards id="layers-h" heading={m.layersHeading} items={m.layers} icons={LAYER_ICONS} cols="lg:grid-cols-3" lang={more} />

      <section aria-labelledby="steps-h" className="space-y-5">
        <h2 id="steps-h" className="text-center text-2xl font-semibold text-teal-900">{a.stepsHeading}</h2>
        <ol className="grid grid-cols-3 gap-2">
          {a.steps.map((s, i) => (
            <li key={s.title} className="relative">
              {i > 0 && <span aria-hidden="true" className="absolute top-7 h-0.5 w-full -translate-x-1/2 bg-teal-200 rtl:translate-x-1/2" />}
              <button type="button" aria-pressed={step === i} onClick={() => setStep(i)} className="relative flex w-full flex-col items-center gap-2 text-center font-semibold text-teal-900">
                <span className={`relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full border-2 text-lg transition ${step === i ? 'scale-110 border-teal-800 bg-teal-800 text-white shadow-lg' : 'border-teal-200 bg-white'}`}>{i + 1}</span>
                {s.title}
              </button>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mx-auto max-w-2xl rounded-2xl bg-teal-100 p-5 text-center text-lg">{a.steps[step].text}</p>
      </section>

      <section aria-labelledby="helps-h" className="space-y-5">
        <h2 id="helps-h" className="text-center text-2xl font-semibold text-teal-900">{a.helpsHeading}</h2>
        <ul className="grid gap-4 lg:grid-cols-3">
          {HELPS.map((h) => {
            const body = (
              <>
                <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white transition group-hover:scale-110 ${h.tone}`}><Icon path={h.path} /></span>
                <span className="text-lg font-semibold text-teal-900">{a.helps[h.key].title}</span>
                <span className="text-sm leading-relaxed text-slate-600">{a.helps[h.key].text}</span>
                <span aria-hidden="true" className="mt-auto text-xl text-teal-800 rtl:-scale-x-100">→</span>
              </>
            )
            return (
              <li key={h.key}>
                {h.to ? <Link to={h.to} className={card}>{body}</Link> : <button type="button" onClick={() => setOpen(true)} className={card}>{body}</button>}
              </li>
            )
          })}
        </ul>
      </section>

      <Cards id="urgent-h" heading={m.urgentHeading} items={m.urgentItems} icons={URGENT_ICONS} cols="lg:grid-cols-4" lang={more} />
      <Cards id="trust-h" heading={m.trustHeading} items={m.trust} icons={TRUST_ICONS} cols="" lang={more} />
      <Cards id="access-h" heading={m.accessHeading} items={m.access} icons={ACCESS_ICONS} cols="lg:grid-cols-4" lang={more} />
      <Cards id="control-h" heading={m.controlHeading} items={m.control} icons={CONTROL_ICONS} cols="lg:grid-cols-4" lang={more} />

      <section aria-labelledby="exit-h" lang={more} className="k-card flex flex-col gap-4 p-6 md:flex-row md:items-start lg:p-8">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white"><Icon path={P.exit} /></span>
        <div className="space-y-2">
          <h2 id="exit-h" className="text-xl font-semibold text-teal-900">{m.exitHeading}</h2>
          <p className="leading-relaxed">{m.exit}</p>
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{m.exitLimit}</p>
        </div>
      </section>

      <section aria-labelledby="expect-h" className="space-y-5">
        <h2 id="expect-h" className="text-center text-2xl font-semibold text-teal-900">{a.limitsHeading}</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {(['does', 'doesNot'] as const).map((side) => (
            <div key={side} className={`rounded-3xl border p-6 ${side === 'does' ? 'border-teal-200 bg-teal-50' : 'border-amber-200 bg-amber-50'}`}>
              <h3 className="text-lg font-semibold text-teal-900">{side === 'does' ? a.doesTab : a.doesNotTab}</h3>
              <ul className="mt-4 space-y-3">
                {a[side].map((x) => (
                  <li key={x} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                    <span aria-hidden="true" className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${side === 'does' ? 'bg-teal-800 text-white' : 'bg-amber-100 text-amber-900'}`}>{side === 'does' ? '✓' : '✕'}</span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="privacy-h" className="space-y-5">
        <h2 id="privacy-h" className="text-center text-2xl font-semibold text-teal-900">{a.privacyHeading}</h2>
        <ul className="grid gap-4 lg:grid-cols-3">
          {a.privacy.map((x) => (
            <li key={x} className="flex items-start gap-3 rounded-3xl border border-slate-200 bg-white p-5">
              <span className="text-teal-800"><Icon path="M6 10h12v10H6zM8.5 10V7a3.5 3.5 0 0 1 7 0v3" /></span>
              <span className="leading-relaxed">{x}</span>
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-center justify-center gap-3 rounded-3xl border border-red-200 bg-red-50 p-5">
          <span className="font-semibold text-red-900">{a.urgent}</span>
          <a href="/emergency.html" className="inline-flex min-h-11 items-center rounded-full bg-red-800 px-5 font-medium text-white">{g.emergencyButton}</a>
        </p>
      </section>
    </div>
  )
}
