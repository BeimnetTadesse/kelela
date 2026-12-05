import { useT } from '../../i18n/LanguageContext'
import { A11Y } from '../../content/a11y'
import { useState } from 'react'
import type { OnlineText } from '../../content/onlineTools'
import { IMAGE_SERVICES, PLATFORMS } from '../../content/platforms'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

export default function ReportTool({ o }: { o: OnlineText }) {
  const [picked, setPicked] = useState<(typeof PLATFORMS)[number]['name'] | null>(null)
  const newTab = <span className="sr-only"> {A11Y[useT().lang].newTab}</span>
  const platform = PLATFORMS.find((p) => p.name === picked)
  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="note">{o.reportFirst} {o.leaves}</p>
      <section className="space-y-3">
        <h3 className="font-semibold text-teal-900">{o.reportHeading}</h3>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          {PLATFORMS.map((p) => (
            <button key={p.name} type="button" aria-pressed={picked === p.name} onClick={() => setPicked(p.name)}
              className={`min-h-14 rounded-2xl border font-semibold transition ${picked === p.name ? 'border-teal-800 bg-teal-800 text-white shadow-md' : 'border-slate-300 bg-white text-teal-900 hover:border-teal-800'}`}>
              {p.name}
            </button>
          ))}
        </div>
        {platform && (
          <div aria-live="polite" className="flex flex-col gap-3 rounded-2xl bg-teal-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p>{o[platform.how]}</p>
            <a href={platform.url} {...external} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-teal-800 px-5 font-medium text-white hover:bg-teal-900">{o.open}: {platform.name}{newTab}</a>
          </div>
        )}
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-teal-900">{o.imagesHeading}</h3>
        <ul className="grid gap-3 md:grid-cols-2">
          {IMAGE_SERVICES.map((s) => (
            <li key={s.name}>
              <a href={s.url} {...external} className="k-card k-card-link flex h-full flex-col gap-1 p-5">
                <span className="text-sm text-slate-600">{o[s.who]}</span>
                <span className="text-lg font-semibold text-teal-900">{s.name} <span aria-hidden="true">↗</span>{newTab}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-700">{o.imagesNote}</p>
      </section>
    </div>
  )
}
