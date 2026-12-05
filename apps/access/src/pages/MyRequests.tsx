import PageHeader from '../components/PageHeader'
import { plain } from '../lib/display'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useChat } from '../context/Chat'
import { listReferrals, withdrawReferral, type Referral } from '../api/referrals'
import { getService } from '../api/services'
import { useMyRequestsText } from '../i18n/LanguageContext'
import { EMPTY_FILTERS, useServiceFilters } from '../context/ServiceFilters'
import type { Category } from '../api/services'

const ALTERNATIVE_STATES = ['no_response', 'declined']

function Alternatives({ r }: { r: Referral }) {
  const m = useMyRequestsText()
  const { setFilters } = useServiceFilters()
  const navigate = useNavigate()
  const { setOpen: setChat } = useChat()
  // The service may have been hidden since; then simply no direct line is shown.
  const svc = useQuery({ queryKey: ['service', r.service_id], queryFn: () => getService(r.service_id), retry: false })
  return (
    <div className="space-y-2 rounded border border-slate-300 bg-slate-50 p-3">
      <h3 className="font-semibold">{m.alternativesHeading}</h3>
      {r.status === 'declined' && <p className="text-sm">{m.noForwarding}</p>}
      {svc.data && <p>{m.alternativeDirect} {svc.data.how_to_reach}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="min-h-11 rounded-md border border-teal-800 px-3 text-teal-900"
          onClick={() => { setFilters({ ...EMPTY_FILTERS, category: r.need as Category }); navigate('/services') }}>
          {m.alternativeServices}
        </button>
        <button type="button" onClick={() => setChat(true)} className="inline-flex min-h-11 items-center px-2 text-teal-800 underline">{m.alternativeGuide}</button>
        <a href="/emergency.html" className="inline-flex min-h-11 items-center px-2 text-teal-800 underline">{m.alternativeEmergency}</a>
      </div>
    </div>
  )
}

function RequestCard({ r }: { r: Referral }) {
  const m = useMyRequestsText()
  const qc = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const w = useMutation({
    mutationFn: () => withdrawReferral(r.id),
    onSuccess: () => { setConfirming(false); void qc.invalidateQueries({ queryKey: ['my-requests'] }) },
  })
  return (
    <article className="k-card space-y-3 border-l-4 border-l-teal-800 p-6" aria-label={`${r.organisation}: ${r.service_name}`}>
      <header>
        <h2 className="text-lg font-semibold">{plain(r.service_name)}</h2>
        <p className="text-sm text-slate-700">{plain(r.organisation)}</p>
      </header>
      <p><span className="font-medium">{m.statusLabel}:</span> <strong>{m.statusNames[r.status] ?? r.status}</strong></p>
      <p>{r.status_text}</p>
      <p className="text-sm text-slate-700">{m.sentLabel}: {new Date(r.created_at).toLocaleString()}</p>
      <p className="text-sm text-slate-700">{m.sharedLabel}: {r.shared_fields.map((f) => m.fieldNames[f] ?? f).join(', ')}</p>
      {r.events.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">{m.history}</summary>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {r.events.map((e, i) => (
              <li key={i}>
                {m.statusNames[e.to_state] ?? e.to_state}{e.outcome_code ? ` (${m.codeNames[e.outcome_code] ?? e.outcome_code})` : ''}, {new Date(e.at).toLocaleString()}
              </li>
            ))}
          </ul>
        </details>
      )}
      {r.outcome_code && r.status !== 'cancelled' && <p className="text-sm">{m.codeNames[r.outcome_code] ?? r.outcome_code}</p>}
      {ALTERNATIVE_STATES.includes(r.status) && <Alternatives r={r} />}

      {r.can_withdraw && !confirming && (
        <button type="button" onClick={() => setConfirming(true)} className="min-h-11 rounded-md border border-slate-500 px-4">{m.withdraw}</button>
      )}
      {r.can_withdraw && confirming && (
        <div role="alertdialog" aria-label={m.withdraw} className="space-y-2 rounded border-2 border-amber-500 bg-amber-50 p-3">
          <p>{r.opened ? m.confirmOpened : m.confirmUnopened}</p>
          {w.isError && <p role="alert">{m.withdrawFailed}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={w.isPending} onClick={() => w.mutate()} className="min-h-11 rounded-md bg-slate-800 px-4 text-white disabled:opacity-50">
              {w.isPending ? m.withdrawing : m.confirmWithdraw}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-md border border-slate-500 px-4">{m.keep}</button>
          </div>
        </div>
      )}
    </article>
  )
}

export default function MyRequests() {
  const m = useMyRequestsText()
  const q = useQuery({ queryKey: ['my-requests'], queryFn: listReferrals, gcTime: 0, staleTime: 0 })
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader icon="requests" title={m.heading} intro={m.intro}>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="note">{m.simulated}</p>
        <p className="text-sm text-slate-600">{m.noNotifications} {m.notGuaranteed}</p>
      </PageHeader>
      {q.isLoading && <p role="status">Loading...</p>}
      {q.isError && <p role="alert">{m.loadError}</p>}
      {q.data && q.data.length === 0 && <p>{m.empty}</p>}
      {q.data?.map((r) => <RequestCard key={r.id} r={r} />)}
    </div>
  )
}
