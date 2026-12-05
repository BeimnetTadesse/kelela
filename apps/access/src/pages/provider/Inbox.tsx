import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { inbox, staffOrganisation } from '../../api/staff'
import { Empty, PageTitle, Pill, type Tone } from '../../components/staffUi'

export const STATUS_LABEL: Record<string, string> = {
  submitted: 'New (not opened)', acknowledged: 'Opened', accepted: 'Accepted', in_progress: 'In progress', closed: 'Closed',
  declined: "Can't help", cancelled: 'Withdrawn by survivor', no_response: 'No response (timed out)',
}
export const STATUS_TONE: Record<string, Tone> = {
  submitted: 'warn', acknowledged: 'info', accepted: 'ok', in_progress: 'info', closed: 'mute', declined: 'mute', cancelled: 'mute', no_response: 'bad',
}
const STATUS_FILTERS: [string, string][] = [['', 'All'], ['active', 'Active'], ...Object.entries(STATUS_LABEL)]

export default function Inbox() {
  const [sp, setSp] = useSearchParams()
  const f = { status: sp.get('status') ?? '', service_id: sp.get('service_id') ?? '', q: sp.get('q') ?? '', sort: sp.get('sort') ?? '' }
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }) }
  const q = useQuery({ queryKey: ['inbox', f], queryFn: () => inbox(f), refetchInterval: 15000 })
  const org = useQuery({ queryKey: ['org'], queryFn: staffOrganisation, staleTime: 60_000 })
  const filtered = Boolean(f.status || f.service_id || f.q)
  return (
    <div className="space-y-6">
      <PageTitle
        title="Requests for your organisation"
        sub={'This list shows no contact details. Details are visible only after you open a request, and opening is recorded and shown to the survivor as "Opened". These are synthetic requests.'}
      />
      <form role="search" aria-label="Filter requests" className="k-card grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.4fr_1fr_auto] xl:items-end" onSubmit={(e) => e.preventDefault()}>
        <label className="block"><span className="k-label">Status</span>
          <select value={f.status} onChange={(e) => set('status', e.target.value)} className="k-input w-full">
            {STATUS_FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        <label className="block"><span className="k-label">Service</span>
          <select value={f.service_id} onChange={(e) => set('service_id', e.target.value)} className="k-input w-full">
            <option value="">All services</option>
            {org.data?.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></label>
        <label className="block"><span className="k-label">Search service name or request id</span>
          <input value={f.q} maxLength={60} onChange={(e) => set('q', e.target.value)} className="k-input w-full" /></label>
        <label className="block"><span className="k-label">Sort</span>
          <select value={f.sort} onChange={(e) => set('sort', e.target.value)} className="k-input w-full">
            <option value="">Newest first</option><option value="oldest">Oldest first</option><option value="deadline">Closest to time-out first</option>
          </select></label>
        {filtered && <button type="button" onClick={() => setSp({}, { replace: true })} className="k-btn k-btn-secondary">Clear filters</button>}
      </form>
      {q.isLoading && <p role="status">Loading...</p>}
      {q.isError && <p role="alert">The inbox could not be loaded.</p>}
      {q.data && q.data.length === 0 && <Empty>{filtered ? 'No requests match these filters.' : 'No requests.'}</Empty>}
      <ul className="space-y-3">
        {q.data?.map((r) => (
          <li key={r.id}>
            <Link to={`/provider/requests/${r.id}`} className="k-card k-card-link group relative flex min-h-11 items-center gap-4 overflow-hidden p-5">
              <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${r.status === 'submitted' ? 'bg-amber-500' : r.status === 'acknowledged' ? 'bg-teal-600' : 'bg-slate-300'}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-semibold text-slate-900">{r.service_name}</span>
                <span className="block text-sm text-slate-600">
                  received {new Date(r.created_at).toLocaleString()}
                  {r.hours_until_no_response != null && ` · times out in about ${r.hours_until_no_response} hours`}
                </span>
              </span>
              <Pill tone={STATUS_TONE[r.status] ?? 'mute'}>{STATUS_LABEL[r.status] ?? r.status}</Pill>
              <span aria-hidden="true" className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-800">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
