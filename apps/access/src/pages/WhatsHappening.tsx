import PageHeader from '../components/PageHeader'
import { Link } from 'react-router-dom'
import FindServicesButton from '../components/FindServicesButton'
import ReviewNotice from '../components/ReviewNotice'
import { useContent } from '../content/useContent'
import { EMPTY_FILTERS, useServiceFilters } from '../context/ServiceFilters'
import { useNavigate } from 'react-router-dom'
import { useChat } from '../context/Chat'

export default function WhatsHappening() {
  const c = useContent().happening
  const { setFilters } = useServiceFilters()
  const navigate = useNavigate()
  const { setOpen: setChat } = useChat()
  return (
    <div className="space-y-5">
      <PageHeader icon="happening" title={c.heading} intro={c.intro}>
        <ReviewNotice />
      </PageHeader>

      {/* Groups open in place. No per-group URL, so browser history never shows which one she read. */}
      <section aria-label="Groups" className="grid items-start gap-4 lg:grid-cols-2">
        {c.groups.map((g) => (
          <details key={g.id} className="k-card group border-l-4 border-l-teal-800 p-5 open:shadow-[var(--shadow-lift)]">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-lg font-semibold text-teal-900 [&::-webkit-details-marker]:hidden">
              {g.title}
              <span aria-hidden="true" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800 transition group-open:rotate-180">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </span>
            </summary>
            <div className="mt-2 space-y-3">
              <ul className="list-disc space-y-1 pl-5">
                {g.examples.map((e) => <li key={e}>{e}</li>)}
              </ul>
              <p>{g.options}</p>
              <div>
                <p className="mb-1 text-sm font-medium">{c.findLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {g.categories.map((cat) => <FindServicesButton key={cat} category={cat} />)}
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <button type="button" onClick={() => setChat(true)} className="inline-flex min-h-11 items-center text-teal-800 underline">{c.guideLink}</button>
                {g.extra === 'online' && (
                  <Link to="/online-abuse" className="inline-flex min-h-11 items-center text-teal-800 underline">{c.onlineLink}</Link>
                )}
              </div>
              <p className="text-sm text-slate-600">{c.noRecord}</p>
            </div>
          </details>
        ))}
      </section>

      <section className="k-navy rounded-2xl p-6 shadow-[var(--shadow-lift)] lg:p-8" aria-labelledby="u18">
        <h2 id="u18" className="text-xl font-semibold">{c.under18.heading}</h2>
        <p className="mt-2 max-w-3xl text-teal-50">{c.under18.body}</p>
        <p className="mt-2 text-sm text-teal-100">{c.under18.reporting}</p>
        <button
          type="button"
          className="mt-4 min-h-11 rounded-lg bg-white px-5 font-semibold text-teal-900 hover:bg-teal-50"
          onClick={() => {
            setFilters({ ...EMPTY_FILTERS, category: 'child_protection' })
            navigate('/services')
          }}
        >
          {c.under18.find}
        </button>
      </section>
    </div>
  )
}
