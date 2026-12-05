import { A11Y } from '../content/a11y'
import { plain } from '../lib/display'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { createConsent, createReferral, RefusalError, type Consent, type Referral } from '../api/referrals'
import { getRegions, getService } from '../api/services'
import { useReferralText, useT } from '../i18n/LanguageContext'
import { regionName } from '../i18n/regions'
import type { referralText } from '../content/referral'
import { buildPayload, EMPTY, EXTRA_BY_CATEGORY, isValid, type Draft } from '../lib/referralDraft'

export { buildPayload }

// Looks only.
const CARD = 'k-card space-y-4 p-6'
const LEGEND = 'float-start mb-3 w-full text-lg font-semibold text-teal-900 [&+*]:clear-both'
const LABEL = 'block font-semibold text-slate-900'
const FIELD = 'k-input min-h-12 w-full'
const TITLE = 'text-3xl font-semibold tracking-tight text-teal-900'
const NOTE = 'rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950'
const CHOICE = 'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 transition hover:border-teal-800 has-[:checked]:border-teal-800 has-[:checked]:bg-teal-50 has-[:checked]:font-semibold'
const TICK = 'h-5 w-5 shrink-0 accent-teal-800'
const PRIMARY = 'k-btn k-btn-primary min-h-12 px-6'
const SECONDARY = 'k-btn k-btn-secondary min-h-12'
const QUIET = 'inline-flex min-h-12 items-center rounded-lg px-3 font-medium text-teal-800 underline underline-offset-4 hover:bg-teal-50'
const FACT = 'text-sm font-semibold text-slate-600'

function valueLabel(r: typeof referralText, k: string, v: string, regionNames: Record<string, string>): string {
  if (k === 'contact_method') return r.methods[v] ?? v
  if (k === 'contact_window') return r.windows[v] ?? v
  if (k === 'region') return regionNames[v] ?? v
  if (r.extra[k]) return r.extra[k].options[v] ?? v
  return v
}

export default function RequestContact() {
  const r = useReferralText()
  const { lang } = useT()
  const { id = '' } = useParams()
  const svc = useQuery({ queryKey: ['service', id], queryFn: () => getService(id) })
  const regions = useQuery({ queryKey: ['regions'], queryFn: getRegions, staleTime: 300_000 })
  // The draft exists only in this component's memory (D2): nothing is stored or sent until she agrees.
  const [step, setStep] = useState<'edit' | 'confirm' | 'done'>('edit')
  const [d, setD] = useState<Draft>(EMPTY)
  const [agreed, setAgreed] = useState(false)
  const [result, setResult] = useState<Referral | null>(null)
  const idemKey = useRef(crypto.randomUUID()) // same key on retry, so a double click or flaky network cannot send twice
  const consentRef = useRef<Consent | null>(null)

  // The three steps share one address, so move focus to the new heading when the step changes.
  const shownStep = useRef(step)
  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    const heading = document.querySelector<HTMLElement>('h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus()
  }, [step])

  const s = svc.data
  const payload = s ? buildPayload(d, s.category) : {}
  const needsDetail = d.method === 'phone_call' || d.method === 'sms'
  const valid = !!s && isValid(d)

  const send = useMutation<Referral, RefusalError>({
    mutationFn: async () => {
      if (!s) throw new RefusalError(0, 'no_service')
      // Consent is recorded by the server first; the request is created only if it validates.
      if (!consentRef.current) consentRef.current = await createConsent(s.id, Object.keys(payload))
      return createReferral(consentRef.current, payload, idemKey.current)
    },
    onSuccess: (ref) => { setResult(ref); setStep('done') },
  })

  if (svc.isLoading) return <p role="status">Loading...</p>
  if (svc.isError || !s) return <p role="alert">This service is not listed.</p>
  if (!s.accepts_requests) {
    return (
      <div className="space-y-3">
        <p>{r.noRequests}</p>
        <Link to={`/services/${s.id}`} className="text-teal-800 underline">{r.backLink}</Link>
      </div>
    )
  }
  const regionNames = Object.fromEntries((regions.data ?? []).map((x) => [x.slug, regionName(lang, x.slug, x.name)]))
  const extraKey = EXTRA_BY_CATEGORY[s.category]

  if (step === 'done' && result) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className={TITLE}>{r.doneHeading}</h1>
        <p className={NOTE} role="note">{r.simulated}</p>
        <div className={`${CARD} border-t-4 border-t-teal-800`}>
          <span aria-hidden="true" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-teal-800 text-2xl text-white">✓</span>
          <p className="text-lg font-semibold text-teal-900">{r.doneStatus}</p>
          <p className="leading-relaxed">{r.doneLimits}</p>
          <p className="font-medium">{plain(result.organisation)}: {plain(result.service_name)}</p>
        </div>
        <p className="rounded-xl border border-teal-200 bg-teal-50 p-4">{r.doneDirect} {s.how_to_reach}</p>
        <Link to="/my-requests" className={PRIMARY}>{r.doneMy}</Link>
      </div>
    )
  }

  if (step === 'confirm') {
    const keys = Object.keys(payload)
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className={TITLE}>{r.confirmHeading}</h1>
        <p className={NOTE} role="note">{r.simulated}</p>
        <dl className="k-card divide-y divide-slate-100 border-t-4 border-t-teal-800 px-6 py-2 [&>div]:py-3">
          <div><dt className={FACT}>{r.recipient}</dt><dd>{plain(s.organisation)}: {plain(s.name)}</dd></div>
          <div><dt className={FACT}>{r.purpose}</dt><dd>{r.purposeText}</dd></div>
          <div><dt className={FACT}>{r.need}</dt><dd>{s.category.replace('_', ' ')}</dd></div>
          <div>
            <dt className={FACT}>{r.willShare}</dt>
            <dd>
              <ul className="mt-1 list-disc space-y-1 ps-5">
                {keys.map((k) => <li key={k}>{r.fieldNames[k] ?? k}: {valueLabel(r, k, payload[k], regionNames)}</li>)}
              </ul>
            </dd>
          </div>
          <div>
            <dt className={FACT}>{r.notShared}</dt>
            <dd><ul className="mt-1 list-disc space-y-1 ps-5">{r.notSharedList.map((x) => <li key={x}>{x}</li>)}</ul></dd>
          </div>
        </dl>
        <ul className="list-disc space-y-2 rounded-xl bg-slate-50 p-5 ps-9 text-sm leading-relaxed text-slate-700">{r.limits.map((x) => <li key={x}>{x}</li>)}</ul>
        <label className={`${CHOICE} items-start py-4`}>
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-teal-800" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{r.agree}</span>
        </label>
        {send.isError && (
          <p role="alert" className="rounded-xl border border-red-100 border-s-4 border-s-red-700 bg-red-50 p-4 font-medium text-red-900">
            {send.error.code === 'duplicate_active' ? r.duplicate : r.failedGeneric}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!agreed || send.isPending} onClick={() => send.mutate()}
            className={PRIMARY}>
            {send.isPending ? r.sending : r.send}
          </button>
          <button type="button" onClick={() => { setAgreed(false); setStep('edit') }} className={SECONDARY}>{r.back}</button>
          <Link to={`/services/${s.id}`} className={QUIET}>{r.cancel}</Link>
        </div>
      </div>
    )
  }

  const set = (p: Partial<Draft>) => setD({ ...d, ...p })
  const methods = s.safe_contact
  return (
    <form className="mx-auto max-w-3xl space-y-5" onSubmit={(e) => { e.preventDefault(); if (valid) setStep('confirm') }}>
      <h1 className={TITLE}>{r.heading}</h1>
      <p className={NOTE} role="note">{r.simulated}</p>
      <p className="text-lg leading-relaxed">{r.intro}</p>
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5">
        <p className="text-lg font-semibold text-teal-900">{plain(s.organisation)}: {plain(s.name)}</p>
        <p className="mt-1 text-sm text-slate-700">{r.directNote} {s.how_to_reach}</p>
      </div>

      <div className={CARD}>
      <fieldset className="space-y-2">
        <legend className={LEGEND}>{r.methodLabel}</legend>
        {methods.map((m) => (
          <label key={m} className={CHOICE}>
            <input type="radio" name="method" className={TICK} checked={d.method === m} onChange={() => set({ method: m, detail: m === 'in_person' ? '' : d.detail })} />
            {r.methods[m]}
          </label>
        ))}
      </fieldset>

      {needsDetail && (
        <div className="space-y-1">
          <label htmlFor="detail" className={LABEL}>{r.detailLabel}</label>
          <p className="text-sm text-slate-600">{r.detailHelp}</p>
          <input id="detail" inputMode="tel" autoComplete="off" value={d.detail} onChange={(e) => set({ detail: e.target.value })}
            className={FIELD} />
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="window" className={LABEL}>{r.windowLabel}</label>
        <select id="window" value={d.window} onChange={(e) => set({ window: e.target.value })} className={FIELD}>
          <option value="">-</option>
          {Object.entries(r.windows).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {extraKey && (
        <div className="space-y-1">
          <label htmlFor="extra" className={LABEL}>{r.extra[extraKey].label} (optional)</label>
          <select id="extra" value={d.extra} onChange={(e) => set({ extra: e.target.value })} className={FIELD}>
            <option value="">-</option>
            {Object.entries(r.extra[extraKey].options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      )}

      </div>

      <div className={CARD}>
      <fieldset className="space-y-3">
        <legend className={LEGEND}>{r.optionalHeading}</legend>
        <label className={CHOICE}><input type="checkbox" className={TICK} checked={d.shareLanguage} onChange={(e) => set({ shareLanguage: e.target.checked })} />{r.shareLanguage}</label>
        {d.shareLanguage && (
          <select aria-label={r.languageLabel} value={d.language} onChange={(e) => set({ language: e.target.value })} className={FIELD}>
            {s.languages.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        )}
        <label className={CHOICE}><input type="checkbox" className={TICK} checked={d.shareRegion} onChange={(e) => set({ shareRegion: e.target.checked })} />{r.shareRegion}</label>
        {d.shareRegion && (
          <select aria-label={r.regionLabel} value={d.region} onChange={(e) => set({ region: e.target.value })} className={FIELD}>
            <option value="">-</option>
            {(regions.data ?? []).map((x) => <option key={x.slug} value={x.slug}>{regionName(lang, x.slug, x.name)}</option>)}
          </select>
        )}
        <label className={CHOICE}><input type="checkbox" className={TICK} checked={d.shareAlias} onChange={(e) => set({ shareAlias: e.target.checked })} />{r.shareAlias}</label>
        {d.shareAlias && (
          <input aria-label={r.aliasLabel} placeholder={r.aliasLabel} maxLength={40} autoComplete="off" value={d.alias} onChange={(e) => set({ alias: e.target.value })} className={FIELD} />
        )}
      </fieldset>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!valid && <p id="form-needs" className="w-full rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-700">{A11Y[lang].required}</p>}
        <button type="submit" disabled={!valid} aria-describedby={valid ? undefined : 'form-needs'} className={PRIMARY}>{r.review}</button>
        <Link to={`/services/${s.id}`} className={QUIET}>{r.cancel}</Link>
      </div>
    </form>
  )
}
