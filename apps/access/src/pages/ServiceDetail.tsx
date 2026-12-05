import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ApiError, getRegions, getService } from '../api/services'
import ServiceIcon, { type IconName } from '../components/ServiceIcon'
import { VerificationNote } from '../components/ServiceListItem'
import { plain } from '../lib/display'
import { useT } from '../i18n/LanguageContext'
import { regionName } from '../i18n/regions'

export default function ServiceDetail() {
  const { t, lang } = useT()
  const { id = '' } = useParams()
  const svc = useQuery({ queryKey: ['service', id], queryFn: () => getService(id) })
  const regions = useQuery({ queryKey: ['regions'], queryFn: getRegions, staleTime: Infinity })
  const back = (
    <Link to="/services" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-teal-900 shadow-sm transition-colors hover:border-teal-800 hover:bg-teal-50">
      <ServiceIcon name="back" size={16} className="rtl:-scale-x-100" />
      {t.services.back}
    </Link>
  )

  if (svc.isPending) return <p role="status">{t.services.loading}</p>
  if (svc.isError) {
    const gone = svc.error instanceof ApiError && svc.error.status === 404
    return (
      <div className="space-y-3">
        <p className="k-card p-4" role="alert">{gone ? t.services.notFound : t.services.error}</p>
        {back}
      </div>
    )
  }

  const s = svc.data
  const regionNames = s.regions.map((slug) => regionName(lang, slug, regions.data?.find((r) => r.slug === slug)?.name ?? slug))
  const facts: [IconName, string, string][] = [
    ['access', t.services.accessLabel, t.access[s.access_mode]],
    ['cost', t.services.costLabel, s.cost],
    ['hours', t.services.hoursLabel, s.hours ?? t.services.hoursUnknown],
    ['languages', t.services.languagesLabel, s.languages.map((l) => t.languageNames[l]).join(', ')],
  ]
  if (s.accessibility) facts.push(['accessibility', t.services.accessibilityLabel, s.accessibility])
  if (s.safe_contact.length > 0) facts.push(['contact', t.services.safeContactLabel, s.safe_contact.map((c) => t.safeContact[c]).join(', ')])
  if (s.locality) facts.push(['area', t.services.areaLabel, s.locality])
  facts.push(['regions', t.services.regionsLabel, s.covers_all_regions ? t.services.nationwide : regionNames.join(', ')])

  const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgb(23_43_69/0.08),0_10px_30px_-14px_rgb(23_43_69/0.2)] lg:p-7'
  const heading = (icon: IconName, text: string, id?: string) => (
    <h2 id={id} className="flex items-center gap-3 text-lg font-semibold text-teal-900">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-800"><ServiceIcon name={icon} size={19} /></span>
      {text}
    </h2>
  )

  return (
    <article className="space-y-5">
      {back}
      <header className="k-navy flex flex-col gap-4 rounded-2xl p-6 shadow-[0_18px_40px_-18px_rgb(23_43_69/0.55)] sm:flex-row sm:items-center lg:p-8">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
          <ServiceIcon name={s.category} size={32} />
        </span>
        <div className="min-w-0">
          <p className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">{t.categories[s.category]}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white lg:text-3xl">{plain(s.name)}</h1>
          <p className="mt-1 text-teal-100">{plain(s.organisation)}</p>
        </div>
      </header>

      {/* FR-32: direct contact is always visible, so a request is optional. */}
      <section className={`${panel} !border-teal-800 border-s-[6px]`} aria-labelledby="reach">
        {heading('phone', t.services.reachHeading, 'reach')}
        <p className="mt-3 text-[1.15rem] font-medium leading-relaxed text-slate-900">{s.how_to_reach}</p>
        <p className="mt-2 text-sm text-slate-600">{t.services.reachNote}</p>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className={panel}>
          {heading('offers', t.services.offersLabel)}
          <p className="mt-3 leading-relaxed text-slate-700">{s.offers}</p>
          <div className="mt-6">{heading('serves', t.services.servesLabel)}</div>
          <p className="mt-3 leading-relaxed text-slate-700">{s.serves}</p>
          <dl className="mt-6 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
            {facts.map(([icon, label, value]) => (
              <div key={icon} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <ServiceIcon name={icon} size={20} className="mt-0.5 text-teal-700" />
                <div className="min-w-0">
                  <dt className="text-sm text-slate-600">{label}</dt>
                  <dd className="mt-0.5 font-semibold leading-snug text-slate-900">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-5">
          <section className={panel} aria-labelledby="req">
            {heading('send', t.services.requestHeading, 'req')}
            {s.accepts_requests ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{t.services.requestIntro}</p>
                <Link to={`/services/${s.id}/request`} className="k-btn k-btn-primary mt-4 w-full text-center">{t.services.requestButton}</Link>
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{t.services.requestNotForChildren}</p>
            )}
          </section>

          <section className={panel} aria-labelledby="who">
            {heading('check', t.services.verifiedHeading, 'who')}
            <div className="mt-3">
              <VerificationNote v={s.verification} synthetic={s.synthetic} />
            </div>
            <p className="mt-2 text-sm text-slate-600">{t.services.sourceLabel}: {plain(s.verification.source)}</p>
          </section>
        </div>
      </div>
    </article>
  )
}
