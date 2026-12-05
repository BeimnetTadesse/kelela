import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { act, openRequest, requestDetail, staffCodes, type StaffRequest } from '../../api/staff'
import { PageTitle, Pill } from '../../components/staffUi'
import { STATUS_LABEL, STATUS_TONE } from './Inbox'

const FIELD: Record<string, string> = {
  contact_method: 'Way to contact', contact_window: 'Safe time', contact_detail: 'Phone number', language: 'Language', region: 'Region',
  alias: 'First name or nickname', case_type: 'Type of legal help', appointment_slot: 'Appointment time', pre_arrival_window: 'Arrival window',
}
const VALUE: Record<string, string> = {
  sms: 'Text message (SMS)', phone_call: 'Phone call', in_person: 'In person',
  morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', any_time: 'Any time',
  family: 'Family', violence: 'Violence', property: 'Property', other: 'Other',
  weekday_morning: 'Weekday morning', weekday_afternoon: 'Weekday afternoon', weekend: 'Weekend',
  today: 'Today', within_few_days: 'Within a few days', unsure: 'Not sure',
  en: 'English', am: 'Amharic', om: 'Afaan Oromoo', ti: 'Tigrinya',
}
// Code lists in plain-label order with "Other" last (the server sends them in code order).
const byLabel = (list: string[] | undefined) =>
  [...(list ?? [])].sort((a, b) => (a === 'other' ? 1 : b === 'other' ? -1 : (CODE[a] ?? a).localeCompare(CODE[b] ?? b)))
const ACTOR: Record<string, string> = { survivor: 'by the survivor', provider: 'by your organisation', system: 'by KELELA' }
const CODE: Record<string, string> = {
  out_of_scope: 'Not the kind of help we offer', no_capacity: 'No capacity right now', not_served_here: 'Not served here', other: 'Other',
  support_arranged: 'Support arranged', contact_made: 'Contact made', no_contact_possible: 'No contact possible', survivor_declined: 'Survivor no longer needs it',
  contact_attempted: 'Contact attempted',
}

export default function RequestDetail() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['req', id], queryFn: () => requestDetail(id), retry: false })
  const codes = useQuery({ queryKey: ['codes'], queryFn: staffCodes })
  const [decline, setDecline] = useState('')
  const [close, setClose] = useState('')
  const [progress, setProgress] = useState('')
  const done = (r: StaffRequest) => { qc.setQueryData(['req', id], r); void qc.invalidateQueries({ queryKey: ['inbox'] }) }
  const open = useMutation({ mutationFn: () => openRequest(id), onSuccess: done })
  const run = useMutation<StaffRequest, Error, { a: string; c?: string }>({ mutationFn: ({ a, c }) => act(id, a, c), onSuccess: done })

  if (q.isLoading) return <p role="status">Loading...</p>
  if (q.isError || !q.data) return <p role="alert">This request was not found.</p>
  const r = q.data
  const busy = open.isPending || run.isPending
  const err = open.isError || run.isError
  const actions = (
    <>
      {r.status === 'submitted' && (
        <div className="space-y-3">
          <p>Fields the survivor agreed to share: {r.shared_fields.map((f) => FIELD[f] ?? f).join(', ')}.</p>
          <p className="text-sm text-slate-600">Opening shows the details, is recorded in the audit trail, and shows the survivor "Opened". It does not mean you have accepted.</p>
          <button type="button" disabled={busy} onClick={() => open.mutate()} className="k-btn k-btn-primary w-full">Open request</button>
        </div>
      )}
      {r.status === 'acknowledged' && (
        <div className="space-y-4">
          <button type="button" disabled={busy} onClick={() => run.mutate({ a: 'accept' })} className="k-btn k-btn-primary w-full">Accept</button>
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <label className="block"><span className="k-label">Can't help: reason</span>
              <select value={decline} onChange={(e) => setDecline(e.target.value)} className="k-input w-full">
                <option value="">-</option>{byLabel(codes.data?.decline).map((c) => <option key={c} value={c}>{CODE[c] ?? c}</option>)}
              </select></label>
            <button type="button" disabled={busy || !decline} onClick={() => run.mutate({ a: 'decline', c: decline })} className="k-btn k-btn-danger w-full">Can't help</button>
            <p className="text-xs text-slate-600">The request is not forwarded elsewhere. The survivor sees the reason code and other ways to get help.</p>
          </div>
        </div>
      )}
      {(r.status === 'accepted' || r.status === 'in_progress') && (
        <div className="space-y-4">
          {r.status === 'accepted' && <button type="button" disabled={busy} onClick={() => run.mutate({ a: 'start' })} className="k-btn k-btn-primary w-full">Start work</button>}
          <div className="space-y-2">
            <label className="block"><span className="k-label">Record progress</span>
              <select value={progress} onChange={(e) => setProgress(e.target.value)} className="k-input w-full">
                <option value="">-</option>{byLabel(codes.data?.progress).map((c) => <option key={c} value={c}>{CODE[c] ?? c}</option>)}
              </select></label>
            <button type="button" disabled={busy || !progress} onClick={() => run.mutate({ a: 'progress', c: progress })} className="k-btn k-btn-secondary w-full">Record</button>
          </div>
          {r.status === 'in_progress' && (
            <div className="space-y-2 border-t border-slate-200 pt-4">
              <label className="block"><span className="k-label">Close with outcome</span>
                <select value={close} onChange={(e) => setClose(e.target.value)} className="k-input w-full">
                  <option value="">-</option>{byLabel(codes.data?.close).map((c) => <option key={c} value={c}>{CODE[c] ?? c}</option>)}
                </select></label>
              <button type="button" disabled={busy || !close} onClick={() => run.mutate({ a: 'close', c: close })} className="k-btn k-btn-secondary w-full">Close request</button>
            </div>
          )}
        </div>
      )}
      {r.status === 'cancelled' && <p className="text-amber-950">The survivor withdrew this request. {r.opened ? 'You had opened it: please handle any details you already read under your agreement. KELELA cannot recall them.' : 'It was never opened and the details were deleted.'}</p>}
      {r.status === 'no_response' && <p>This request timed out unopened and the details were deleted. The survivor was shown other ways to get help.</p>}
      {(r.status === 'closed' || r.status === 'declined') && <p>This request has ended and the shared details have been deleted from KELELA.</p>}
    </>
  )
  return (
    <div className="space-y-6">
      <Link to="/provider/inbox" className="inline-flex min-h-11 items-center gap-1 font-medium text-teal-800 hover:underline">‹ Back to inbox</Link>
      <PageTitle
        title={r.service_name}
        sub={`Received ${new Date(r.created_at).toLocaleString()}. Kind of help: ${r.need.replace('_', ' ')}.`}
        actions={<><span className="sr-only">Status:</span><Pill tone={STATUS_TONE[r.status] ?? 'mute'}>{STATUS_LABEL[r.status] ?? r.status}</Pill></>}
      />
      {err && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">That change is not allowed now.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {r.payload && (
            <section className="k-card border-t-4 border-t-teal-800 p-6" aria-label="Shared details">
              <h2 className="text-lg font-semibold">Shared details</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {Object.entries(r.payload).map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="k-label">{FIELD[k] ?? k}</dt><dd className="font-medium text-slate-900">{VALUE[v] ?? v}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-slate-600">Handle these under your information-sharing agreement. Use only the contact way and time the survivor chose.</p>
            </section>
          )}
          {r.events && r.events.length > 0 && (
            <section aria-label="Timeline" className="k-card p-6">
              <h2 className="text-lg font-semibold">Timeline</h2>
              <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-5">
                {r.events.map((e, i) => (
                  <li key={i} className="relative text-sm">
                    <span aria-hidden="true" className="absolute -left-[1.62rem] top-1 h-3 w-3 rounded-full border-2 border-white bg-teal-800 ring-2 ring-teal-100" />
                    <span className="font-semibold text-slate-900">{e.to_state === 'submitted' ? 'Request received' : (STATUS_LABEL[e.to_state] ?? e.to_state)}</span>
                    {e.outcome_code ? ` (${CODE[e.outcome_code] ?? e.outcome_code})` : ''}
                    <span className="block text-slate-600">{new Date(e.at).toLocaleString()} · {ACTOR[e.actor] ?? e.actor}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <aside className="k-card space-y-3 p-6 lg:sticky lg:top-6" aria-label="Actions">
          <h2 className="text-lg font-semibold">Next step</h2>
          {actions}
        </aside>
      </div>
    </div>
  )
}
