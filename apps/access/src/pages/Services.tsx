import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getRegions, searchServices, type Category, type SearchFilters } from '../api/services'
import PageHeader from '../components/PageHeader'
import ServiceIcon from '../components/ServiceIcon'
import ServiceListItem from '../components/ServiceListItem'
import { EMPTY_FILTERS, useServiceFilters } from '../context/ServiceFilters'
import { useT } from '../i18n/LanguageContext'
import { regionName } from '../i18n/regions'

const CATEGORIES: Category[] = [
  'osc', 'health_facility', 'police_unit', 'legal_aid', 'counselling',
  'shelter', 'child_protection', 'disability_support', 'anti_trafficking', 'online_abuse',
]
// Mirrors the server's validation; the server is still the authority.
const schema = z.object({ q: z.string().max(100) })

export default function Services() {
  const { t, lang } = useT()
  const { filters, setFilters } = useServiceFilters()
  const form = useForm<{ q: string }>({ resolver: zodResolver(schema), values: { q: filters.q } })

  const regions = useQuery({ queryKey: ['regions'], queryFn: getRegions, staleTime: Infinity })
  const results = useQuery({ queryKey: ['services', filters], queryFn: () => searchServices(filters) })

  const set = (patch: Partial<SearchFilters>) => setFilters({ ...filters, ...patch })

  return (
    <div className="space-y-6">
      <PageHeader icon="services" title={t.services.heading} intro={t.services.intro}>
        <p className="rounded-lg border border-teal-200 bg-white p-3 text-sm text-teal-950 shadow-sm">{t.services.honestNote}</p>
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
      <section aria-label="Filters" className="k-card space-y-5 !rounded-2xl p-5 lg:sticky lg:top-36 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
        <fieldset>
          <legend className="k-eyebrow">{t.services.needLabel}</legend>
          <div className="mt-3 flex flex-wrap gap-2 lg:grid lg:gap-1">
            {(['', ...CATEGORIES] as const).map((c) => {
              const active = filters.category === c
              return (
                <label
                  key={c || 'all'}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm lg:gap-3 lg:border-0 leading-snug transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-[-2px] ${
                    active ? 'border-teal-800 bg-teal-800 font-semibold text-white shadow-sm' : 'border-slate-200 text-slate-800 hover:bg-teal-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    className="sr-only"
                    checked={active}
                    onChange={() => set({ category: c })}
                  />
                  <ServiceIcon name={c || 'all'} size={18} className={active ? '' : 'text-teal-700'} />
                  {c ? t.categories[c] : t.services.allNeeds}
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 border-t border-slate-200 pt-5">
          <label className="block">
            <span className="k-label">{t.services.regionLabel}</span>
            <select className="k-input w-full" value={filters.region} onChange={(e) => set({ region: e.target.value })}>
              <option value="">{t.services.allRegions}</option>
              {regions.data?.map((r) => (
                <option key={r.slug} value={r.slug}>{regionName(lang, r.slug, r.name)}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="k-label">{t.services.languageLabel}</span>
            <select className="k-input w-full" value={filters.language} onChange={(e) => set({ language: e.target.value as SearchFilters['language'] })}>
              <option value="">{t.services.anyLanguage}</option>
              {Object.entries(t.languageNames).filter(([code]) => code !== 'ar').map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </label>
        </div>

        <form className="grid gap-2 border-t border-slate-200 pt-5" onSubmit={form.handleSubmit((v) => set({ q: v.q }))} role="search">
          <label className="block">
            <span className="k-label">{t.services.searchLabel}</span>
            <input
              type="search"
              autoComplete="off"
              maxLength={100}
              className="k-input w-full"
              aria-describedby="search-hint"
              {...form.register('q')}
            />
          </label>
          <p id="search-hint" className="text-xs leading-relaxed text-slate-600">{t.services.searchHint}</p>
          <button type="submit" className="k-btn k-btn-primary">{t.services.searchButton}</button>
          <button type="button" className="k-btn k-btn-secondary" onClick={() => setFilters(EMPTY_FILTERS)}>{t.services.clear}</button>
        </form>
      </section>

      <section aria-live="polite" aria-label="Results" className="min-w-0">
        {results.isPending && <p role="status">{t.services.loading}</p>}
        {results.isError && (
          <div className="rounded border border-slate-400 bg-white p-4" role="alert">
            <p>{t.services.error}</p>
            <button type="button" className="mt-2 min-h-11 rounded-md border border-slate-500 px-4" onClick={() => results.refetch()}>
              {t.services.retry}
            </button>
          </div>
        )}
        {results.data && results.data.count === 0 && <p className="rounded border border-slate-300 bg-white p-4">{t.services.empty}</p>}
        {results.data && results.data.count > 0 && (
          <>
            <p className="mb-3 text-sm font-medium text-slate-600">{t.services.count(results.data.count)}</p>
            <ul className="grid gap-5 xl:grid-cols-2">{results.data.items.map((s) => <ServiceListItem key={s.id} s={s} />)}</ul>
          </>
        )}
      </section>
      </div>
    </div>
  )
}
