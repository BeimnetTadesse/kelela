import { Link } from 'react-router-dom'
import type { ServiceCard } from '../api/services'
import { plain } from '../lib/display'
import { useT } from '../i18n/LanguageContext'
import ServiceIcon, { type IconName } from './ServiceIcon'

export function VerificationNote({ v, synthetic }: { v: ServiceCard['verification']; synthetic: boolean }) {
  const { t } = useT()
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700">
      {synthetic && (
        <p className="inline-block rounded-md border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-950">{t.services.sample}</p>
      )}
      <p className="flex gap-2">
        <ServiceIcon name="check" size={17} className="mt-0.5 text-green-700" />
        <span>{t.services.checkedBy(plain(v.verifier), v.verified_at, v.expires_at)}</span>
      </p>
    </div>
  )
}

export default function ServiceListItem({ s }: { s: ServiceCard }) {
  const { t } = useT()
  const facts: [IconName, string, string][] = [
    ['access', t.services.accessLabel, t.access[s.access_mode]],
    ['cost', t.services.costLabel, s.cost],
    ['languages', t.services.languagesLabel, s.languages.map((l) => t.languageNames[l]).join(', ')],
  ]
  return (
    // The name is the one link; it is stretched over the card so the whole card can be clicked.
    <li className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgb(23_43_69/0.08),0_8px_24px_-12px_rgb(23_43_69/0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_18px_40px_-16px_rgb(23_43_69/0.32)] focus-within:border-teal-800 focus-within:ring-2 focus-within:ring-teal-800 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex flex-1 flex-col p-5 lg:p-6">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-800 transition-colors group-hover:bg-teal-800 group-hover:text-white">
            <ServiceIcon name={s.category} size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold leading-snug text-teal-700">{t.categories[s.category]}</p>
            <h2 className="mt-1 text-lg font-semibold leading-snug tracking-tight">
              <Link to={`/services/${s.id}`} className="text-teal-900 after:absolute after:inset-0">
                {plain(s.name)}
              </Link>
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{plain(s.organisation)}</p>
          </div>
          <ServiceIcon name="arrow" className="mt-1 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-800 rtl:-scale-x-100 motion-reduce:transition-none" />
        </div>

        <p className="mt-4 leading-relaxed text-slate-700">{plain(s.summary)}</p>

        <dl className="mt-4 divide-y divide-slate-200 rounded-xl bg-slate-50 px-4 text-sm">
          {facts.map(([icon, label, value]) => (
            <div key={icon} className="flex items-start gap-3 py-2.5">
              <ServiceIcon name={icon} size={17} className="mt-0.5 text-teal-700" />
              <dt className="w-28 shrink-0 text-slate-600">{label}</dt>
              <dd className="min-w-0 flex-1 font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="border-t border-slate-100 px-5 py-3.5 lg:px-6">
        <VerificationNote v={s.verification} synthetic={s.synthetic} />
      </div>
    </li>
  )
}
