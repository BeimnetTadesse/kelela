import { useQuery } from '@tanstack/react-query'
import { staffOrganisation } from '../../api/staff'
import { PageTitle, Pill } from '../../components/staffUi'

const LANG: Record<string, string> = { en: 'English', am: 'Amharic', om: 'Afaan Oromoo', ti: 'Tigrinya' }
const METHOD: Record<string, string> = { phone_call: 'phone call', sms: 'text message', in_person: 'in person' }

export default function Organisation() {
  const q = useQuery({ queryKey: ['org'], queryFn: staffOrganisation })
  if (q.isLoading) return <p role="status">Loading...</p>
  if (q.isError || !q.data) return <p role="alert">Your organisation could not be loaded.</p>
  const o = q.data
  return (
    <div className="space-y-6">
      <PageTitle title={o.name} sub={`${o.note} This page is read-only.`} actions={<Pill tone={o.status === 'active' ? 'ok' : 'bad'}>{o.status.replace('_', ' ')}</Pill>} />
      <section aria-label="Verification" className="k-card grid gap-4 p-5 text-sm md:grid-cols-3">
        <p><span className="k-label">Status</span><strong>{o.status.replace('_', ' ')}</strong> · type: {o.org_type.replace('_', ' ')}</p>
        {o.verified_by && <p className="md:col-span-2"><span className="k-label">Verification</span>Verified by {o.verified_by} on {o.verified_at}. Source: {o.verification_source}</p>}
        {o.status !== 'active' && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950 md:col-span-3">Your organisation is not active, so none of its services appear to survivors and no new requests can arrive.</p>}
      </section>
      <h2 className="text-lg font-semibold">Services ({o.services.length})</h2>
      <ul className="grid gap-4 lg:grid-cols-2">
        {o.services.map((s) => (
          <li key={s.id} className="k-card flex flex-col gap-2 border-t-4 border-t-teal-800 p-5 text-sm" aria-label={s.name}>
            <p className="text-lg font-semibold text-slate-900">{s.name}</p>
            <p className="text-slate-700">{s.summary}</p>
            <p className="flex flex-wrap items-center gap-2">
              <Pill tone={s.visible_to_survivors ? 'ok' : 'warn'}>{s.visible_to_survivors ? 'Visible to survivors' : `Hidden from survivors (${s.hidden_reason})`}</Pill>
              <Pill tone="mute">{s.accepts_requests ? 'accepts requests' : 'information only, no requests'}</Pill>
            </p>
            <p className="text-slate-600">{s.locality ? `${s.locality}, ` : ''}{s.covers_all_regions ? 'whole country' : s.regions.join(', ').replace(/-/g, ' ')} · {s.languages.map((l) => LANG[l] ?? l).join(', ')}</p>
            <p className="text-slate-600">{s.access_mode.replace(/_/g, ' ')}{s.hours ? ` · ${s.hours}` : ''} · safe contact: {s.safe_contact.map((m) => METHOD[m] ?? m).join(', ') || 'none'}</p>
            {s.verified_by && <p className="mt-auto border-t border-slate-200 pt-2 text-slate-600">Checked by {s.verified_by} on {s.verified_at}, valid until {s.expires_at}.</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
