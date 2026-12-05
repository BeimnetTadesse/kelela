import { useState } from 'react'
import { Link } from 'react-router-dom'
import FindServicesButton from '../components/FindServicesButton'
import Checklist from '../components/online/Checklist'
import RecordTool, { EMPTY, type Draft, type Entry } from '../components/online/RecordTool'
import ReportTool from '../components/online/ReportTool'
import PageHeader from '../components/PageHeader'
import ReviewNotice from '../components/ReviewNotice'
import { ONLINE } from '../content/onlineTools'
import { useContent } from '../content/useContent'
import { useT } from '../i18n/LanguageContext'

const TABS = ['tabNow', 'tabReport', 'tabRecord', 'tabSecure'] as const

export default function OnlineAbuse() {
  const c = useContent().onlineAbuse
  const { lang } = useT()
  const o = ONLINE[lang]
  // Everything below is in memory only: never in the address bar, storage or a request.
  const [tab, setTab] = useState<(typeof TABS)[number]>('tabNow')
  const [open, setOpen] = useState<string | null>(null)
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [entries, setEntries] = useState<Entry[]>([])
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const topic = c.topics.find((t) => t.id === open)
  const toggle = (item: string) => setTicked((old) => {
    const next = new Set(old)
    if (!next.delete(item)) next.add(item)
    return next
  })

  return (
    <div className="space-y-6">
      <PageHeader icon="online" title={c.heading} intro={c.intro}>
        <p className="rounded-lg border-l-4 border-teal-800 bg-white p-3 font-medium shadow-sm">{c.neverAsk}</p>
        <ReviewNotice />
      </PageHeader>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {TABS.map((k, i) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
            className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-start font-semibold transition ${tab === k ? 'border-teal-800 bg-teal-800 text-white shadow-md' : 'border-slate-300 bg-white text-teal-900 hover:border-teal-800'}`}>
            <span aria-hidden="true" className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${tab === k ? 'bg-white text-teal-900' : 'bg-teal-100'}`}>{i + 1}</span>
            {o[k]}
          </button>
        ))}
      </div>

      {tab === 'tabNow' && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">{c.legend}</legend>
            {c.topics.map((t) => (
              <label key={t.id} className={`k-card k-card-link flex min-h-14 cursor-pointer items-center gap-3 p-4 ${open === t.id ? '!border-teal-800 bg-teal-50 ring-2 ring-teal-800/20' : ''}`}>
                <input type="radio" name="topic" checked={open === t.id} onChange={() => setOpen(t.id)} />
                <span>{t.title}</span>
              </label>
            ))}
          </fieldset>
          {topic && (
            <section className="k-card space-y-3 border-t-4 border-t-teal-800 p-6" aria-live="polite" aria-label="Steps">
              <h2 className="text-xl font-semibold text-teal-900">{topic.title}</h2>
              <Checklist items={topic.steps} ticked={ticked} toggle={toggle} doneWord={o.done} />
            </section>
          )}
        </div>
      )}
      {tab === 'tabReport' && <ReportTool o={o} />}
      {tab === 'tabRecord' && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-teal-900">{o.recordHeading}</h2>
          <RecordTool o={o} entries={entries} setEntries={setEntries} draft={draft} setDraft={setDraft} />
        </section>
      )}
      {tab === 'tabSecure' && (
        <section className="max-w-3xl space-y-3">
          <h2 className="text-xl font-semibold text-teal-900">{o.secureHeading}</h2>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="note">{o.secureWarn}</p>
          <Checklist items={o.secure} ticked={ticked} toggle={toggle} doneWord={o.done} />
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="k-card space-y-3 p-6">
          <p>{c.legal}</p>
          <p className="text-sm text-slate-700">{c.noSpecialist}</p>
          <div>
            <p className="mb-1 text-sm font-medium">{c.findLabel}</p>
            <FindServicesButton category="online_abuse" />
          </div>
        </section>
        <section className="k-navy space-y-3 rounded-2xl p-6">
          <h2 className="text-lg font-semibold">{o.appHeading}</h2>
          <p className="text-teal-100">{o.appText}</p>
          <Link to="/app" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-semibold text-teal-900">{o.appButton}</Link>
        </section>
      </div>
    </div>
  )
}
