import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { staffOverview } from '../../api/staff'
import { STATUS_LABEL } from './Inbox'

const ORDER = ['submitted', 'acknowledged', 'accepted', 'in_progress', 'closed', 'declined', 'cancelled', 'no_response']

function Tile({ n, label, to, tone = '' }: { n: number; label: string; to: string; tone?: string }) {
  const accent = tone.includes('red') ? 'bg-red-700' : tone.includes('amber') ? 'bg-amber-500' : 'bg-teal-800'
  return (
    <Link to={to} className="k-card k-card-link relative block min-h-11 overflow-hidden p-5">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${accent}`} />
      <span className="block text-4xl font-semibold tracking-tight text-slate-900">{n}</span>
      <span className="mt-1 block text-sm text-slate-600">{label}</span>
    </Link>
  )
}

export default function Dashboard() {
  const q = useQuery({ queryKey: ['overview'], queryFn: staffOverview, refetchInterval: 15000 })
  if (q.isLoading) return <p role="status">Loading...</p>
  if (q.isError || !q.data) return <p role="alert">The overview could not be loaded.</p>
  const o = q.data
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-slate-600">Counts for your organisation only. No survivor details appear here. These are synthetic requests.</p>
      </header>

      <section aria-label="Needs attention" className="space-y-3">
        <h2 className="text-lg font-semibold">Needs attention</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Tile n={o.new_unopened} label="New, not opened yet" to="/provider/inbox?status=submitted" tone={o.new_unopened ? 'border-amber-500' : ''} />
          <Tile n={o.due_within_24h} label="Will time out within 24 hours" to="/provider/inbox?status=submitted&sort=deadline" tone={o.due_within_24h ? 'border-red-500' : ''} />
          <Tile n={o.opened_waiting_decision} label="Opened, waiting for accept or decline" to="/provider/inbox?status=acknowledged" tone={o.opened_waiting_decision ? 'border-amber-500' : ''} />
        </div>
        {o.oldest_unopened_at && <p className="text-sm text-slate-600">Oldest unopened request received {new Date(o.oldest_unopened_at).toLocaleString()}.</p>}
      </section>

      <section aria-label="By status" className="space-y-3">
        <h2 className="text-lg font-semibold">All requests by status ({o.active} active)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER.map((s) => <Tile key={s} n={o.counts[s] ?? 0} label={STATUS_LABEL[s] ?? s} to={`/provider/inbox?status=${s}`} />)}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="By service" className="k-card p-5">
          <h2 className="text-lg font-semibold">By service</h2>
          <ul className="mt-3 divide-y divide-slate-200">
            {o.per_service.map((s) => (
              <li key={s.service_id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <Link className="font-medium text-teal-900 hover:underline" to={`/provider/inbox?service_id=${s.service_id}`}>{s.name}</Link>
                <span className="shrink-0 text-slate-600">{s.active} active, {s.total} total</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Recent activity" className="k-card p-5">
          <h2 className="text-lg font-semibold">Recent activity</h2>
          {o.recent.length === 0 ? <p className="mt-3 text-sm text-slate-600">Nothing yet.</p> : (
            <ul className="mt-3 divide-y divide-slate-200 text-sm">
              {o.recent.map((e, i) => (
                <li key={i} className="py-3">
                  <Link className="font-medium text-teal-900 hover:underline" to={`/provider/requests/${e.request_id}`}>{e.service_name}</Link>: {STATUS_LABEL[e.to_state] ?? e.to_state}
                  {e.outcome_code ? ` (${e.outcome_code.replace(/_/g, ' ')})` : ''}
                  <span className="block text-xs text-slate-600">{new Date(e.at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
