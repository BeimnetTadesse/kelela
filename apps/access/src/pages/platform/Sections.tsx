import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as api from '../../api/platform'
import { Empty, PageTitle, Pill, type Tone } from '../../components/staffUi'
import ServiceForm from './ServiceForm'
import StaffPanel from './StaffPanel'
import { CardForm, History, SourcesPanel } from './KnowledgeEditor'

const d = (v: string | null) => (v ? new Date(v).toLocaleDateString() : '-')

function useAct<T>(fn: (a: T) => Promise<unknown>, keys: string[][]) {
  const qc = useQueryClient()
  return useMutation<unknown, api.PlatformError, T>({ mutationFn: fn, onSuccess: () => keys.forEach((k) => void qc.invalidateQueries({ queryKey: k })) })
}
function SourceBox({ label, onSubmit, pending }: { label: string; onSubmit: (src: string) => void; pending: boolean }) {
  const [src, setSrc] = useState('')
  return (
    <form className="mt-4 flex flex-wrap items-end gap-3 rounded-lg bg-teal-50 p-4" onSubmit={(e) => { e.preventDefault(); if (src.trim().length >= 12) { onSubmit(src.trim()); setSrc('') } }}>
      <label className="block grow"><span className="k-label">How was this checked, through an independent channel?</span>
        <input value={src} onChange={(e) => setSrc(e.target.value)} className="k-input w-full" placeholder="e.g. called the registered office and spoke to the manager" /></label>
      <button type="submit" disabled={pending || src.trim().length < 12} className="k-btn k-btn-primary disabled:opacity-50">{label}</button>
    </form>
  )
}
const Err = ({ e }: { e: unknown }) => (e ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{(e as api.PlatformError).detail ?? 'That was not allowed or could not be completed.'}</p> : null)

function Bars({ rows, threshold }: { rows: { label: string; count: number | null; suppressed: boolean }[]; threshold: number }) {
  const max = Math.max(1, ...rows.filter((r) => !r.suppressed).map((r) => r.count ?? 0))
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <p className="text-sm text-slate-800">{r.label}: {r.suppressed ? `fewer than ${threshold} (hidden)` : r.count}</p>
          <div className="mt-1 h-2 rounded-full bg-slate-100" aria-hidden="true">
            {!r.suppressed && <div className="h-2 rounded-full bg-teal-800" style={{ width: `${Math.max(4, ((r.count ?? 0) / max) * 100)}%` }} />}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Overview() {
  const q = useQuery({ queryKey: ['aggregates'], queryFn: api.aggregates })
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        {q.data && <p className="mt-1 max-w-3xl text-slate-600">{q.data.note}</p>}
      </header>
      {q.data && <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Requests" className="k-card p-5 lg:col-span-2"><h2 className="text-lg font-semibold">Requests by kind of help and status</h2>
          {q.data.referrals.length === 0 && <p className="mt-3">No requests.</p>}
          <Bars threshold={q.data.threshold} rows={q.data.referrals.map((r) => ({ label: `${r.need.replace('_', ' ')} / ${r.status}`, count: r.count, suppressed: r.suppressed }))} /></section>
        <section aria-label="Guide" className="k-card p-5"><h2 className="text-lg font-semibold">Guide outcomes (no questions are stored)</h2>
          <Bars threshold={q.data.threshold} rows={q.data.guide_outcomes.map((r) => ({ label: r.outcome, count: r.count, suppressed: r.suppressed }))} /></section>
        <section aria-label="Directory" className="k-card p-5"><h2 className="text-lg font-semibold">Directory entries by status</h2>
          <Bars threshold={q.data.threshold} rows={q.data.services_by_status.map((r) => ({ label: r.status, count: r.count, suppressed: false }))} /></section>
      </div>}
    </div>
  )
}

function NewOrg() {
  const qc = useQueryClient()
  const [name, setName] = useState('FICTIONAL ')
  const [type, setType] = useState<string>('ngo')
  const [msg, setMsg] = useState<string | null>(null)
  const create = useMutation<{ status: string }, api.PlatformError>({
    mutationFn: () => api.createOrg(name.trim(), type),
    onSuccess: () => { setMsg('Created as "pending verification". Verify it below before its services can appear.'); setName('FICTIONAL '); void qc.invalidateQueries({ queryKey: ['orgs'] }) },
  })
  return (
    <form aria-label="Add organisation" className="k-card flex flex-wrap items-end gap-3 border-t-4 border-t-teal-800 p-5" onSubmit={(e) => { e.preventDefault(); setMsg(null); create.mutate() }}>
      <label className="block grow"><span className="k-label">New organisation name (must contain FICTIONAL)</span>
        <input required minLength={8} value={name} onChange={(e) => setName(e.target.value)} className="k-input w-full" /></label>
      <label className="block"><span className="k-label">Type</span>
        <select value={type} onChange={(e) => setType(e.target.value)} className="k-input">{api.ORG_TYPES.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}</select></label>
      <button type="submit" disabled={create.isPending} className="k-btn k-btn-primary disabled:opacity-50">Add organisation</button>
      <Err e={create.error} />
      {msg && <p role="status" className="w-full text-sm">{msg}</p>}
    </form>
  )
}

function OrgEdit({ o, onDone }: { o: api.Org; onDone: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(o.name)
  const [type, setType] = useState(o.org_type)
  const save = useMutation<unknown, api.PlatformError>({ mutationFn: () => api.editOrg(o.id, { name, org_type: type }), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['orgs'] }); void qc.invalidateQueries({ queryKey: ['services'] }); onDone() } })
  return (
    <form aria-label={`Edit ${o.name}`} className="mt-2 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <label className="block grow"><span className="k-label">Name</span>
        <input required minLength={8} value={name} onChange={(e) => setName(e.target.value)} className="k-input w-full" /></label>
      <label className="block"><span className="k-label">Type</span>
        <select value={type} onChange={(e) => setType(e.target.value)} className="k-input">{api.ORG_TYPES.map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</select></label>
      <button type="submit" disabled={save.isPending} className="k-btn k-btn-primary disabled:opacity-50">Save</button>
      <button type="button" onClick={onDone} className="k-btn k-btn-secondary">Cancel</button>
      <Err e={save.error} />
    </form>
  )
}

export function Organisations() {
  const q = useQuery({ queryKey: ['orgs'], queryFn: api.organisations })
  const me = useQuery({ queryKey: ['platform-me'], queryFn: api.me })
  const [editing, setEditing] = useState<string | null>(null)
  const verify = useAct<{ id: string; src: string }>(({ id, src }) => api.verifyOrg(id, src), [['orgs'], ['services']])
  const suspend = useAct<string>((id) => api.suspendOrg(id), [['orgs'], ['services']])
  const reactivate = useAct<string>((id) => api.reactivateOrg(id), [['orgs'], ['services']])
  const can = Boolean(me.data?.can_verify)
  return (
    <div className="space-y-6">
      <PageTitle title="Organisations" sub="An organisation becomes active only after verification through an independent channel, recorded with who, when and how." />
      {can && <NewOrg />}
      <Err e={verify.error ?? suspend.error ?? reactivate.error} />
      {q.data?.map((o) => (
        <article key={o.id} className="k-card border-l-4 border-l-teal-800 p-6" aria-label={o.name}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold text-slate-900">{o.name}</h2>
            <Pill tone={o.status === 'active' ? 'ok' : o.status === 'suspended' ? 'bad' : 'warn'}>{o.status.replace('_', ' ')}</Pill>
          </div>
          <p className="mt-1 text-sm text-slate-600">Status: <strong>{o.status.replace('_', ' ')}</strong>{o.verified_at ? ` · verified ${d(o.verified_at)} by ${o.verified_by}` : ''} · {o.org_type.replace('_', ' ')}{o.service_count != null ? ` · ${o.service_count} services` : ''}</p>
          {o.verification_source && <p className="text-sm text-slate-600">How: {o.verification_source}</p>}
          {can && editing === o.id && <OrgEdit o={o} onDone={() => setEditing(null)} />}
          {can && o.status !== 'active' && <SourceBox label="Verify organisation" pending={verify.isPending} onSubmit={(src) => verify.mutate({ id: o.id, src })} />}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {can && editing !== o.id && <button type="button" onClick={() => setEditing(o.id)} className="k-btn k-btn-secondary">Edit</button>}
            {can && o.status === 'active' && <button type="button" onClick={() => suspend.mutate(o.id)} className="k-btn k-btn-danger">Suspend (hides its services now)</button>}
            {can && o.status === 'suspended' && o.verified_at && <button type="button" onClick={() => reactivate.mutate(o.id)} className="k-btn k-btn-primary">Reactivate (shows its valid services again)</button>}
          </div>
          <StaffPanel orgId={o.id} canManage={can} />
        </article>
      ))}
    </div>
  )
}

function ServiceEditor({ id, orgs, onDone }: { id: string; orgs: api.Org[]; onDone: () => void }) {
  const q = useQuery({ queryKey: ['service', id], queryFn: () => api.getService(id), gcTime: 0 })
  if (q.isLoading) return <p role="status">Loading...</p>
  if (!q.data) return <p role="alert">This service could not be loaded.</p>
  return <ServiceForm orgs={orgs} existing={q.data} onDone={onDone} />
}

export function Services() {
  const q = useQuery({ queryKey: ['services'], queryFn: api.services })
  const orgs = useQuery({ queryKey: ['orgs'], queryFn: api.organisations })
  const me = useQuery({ queryKey: ['platform-me'], queryFn: api.me })
  const [mode, setMode] = useState<'new' | string | null>(null)
  const verify = useAct<{ id: string; src: string }>(({ id, src }) => api.verifyService(id, src, 90), [['services']])
  const pause = useAct<string>((id) => api.pauseService(id), [['services']])
  const reactivate = useAct<string>((id) => api.reactivateService(id), [['services']])
  const retire = useAct<string>((id) => api.retireService(id), [['services']])
  const can = Boolean(me.data?.can_verify)
  return (
    <div className="space-y-6">
      <PageTitle title="Directory services" sub="Services appear to survivors only while verified, unexpired, active, and their organisation is active."
        actions={can && mode === null ? <button type="button" onClick={() => setMode('new')} className="k-btn k-btn-primary">Add service</button> : undefined} />
      {mode === 'new' && orgs.data && <ServiceForm orgs={orgs.data} onDone={() => setMode(null)} />}
      <Err e={verify.error ?? pause.error ?? reactivate.error ?? retire.error} />
      {q.data?.map((s) => (
        <article key={s.id} className="k-card border-l-4 border-l-teal-800 p-6" aria-label={s.name}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">{s.name}</h2>
            <Pill tone={s.hidden_reason ? 'warn' : 'ok'}>{s.hidden_reason ? 'Hidden' : 'Visible'}</Pill>
          </div>
          <p className="mt-1 text-sm text-slate-600">{s.organisation} · {s.category.replace('_', ' ')} · status {s.status}</p>
          <p className="text-sm">{s.hidden_reason ? <strong>Hidden from survivors: {s.hidden_reason}</strong> : <>Visible to survivors until {d(s.expires_at)}</>}{s.verified_by ? ` · verified by ${s.verified_by}` : ''}</p>
          {can && mode === s.id && orgs.data && <ServiceEditor id={s.id} orgs={orgs.data} onDone={() => setMode(null)} />}
          {can && s.status !== 'retired' && <SourceBox label={s.hidden_reason === 'not verified' || s.hidden_reason === 'verification expired' || s.status === 'draft' ? 'Verify for 90 days' : 'Re-verify for 90 days'} pending={verify.isPending} onSubmit={(src) => verify.mutate({ id: s.id, src })} />}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {can && mode !== s.id && s.status !== 'retired' && <button type="button" onClick={() => setMode(s.id)} className="k-btn k-btn-secondary">Edit</button>}
            {can && s.status === 'active' && <button type="button" onClick={() => pause.mutate(s.id)} className="k-btn k-btn-secondary">Pause</button>}
            {can && s.status === 'paused' && s.verified_at && <button type="button" onClick={() => reactivate.mutate(s.id)} className="k-btn k-btn-primary">Reactivate</button>}
            {can && s.status !== 'retired' && <button type="button" onClick={() => { if (window.confirm('Retire this service? It is removed permanently from the directory.')) retire.mutate(s.id) }} className="k-btn k-btn-danger">Retire</button>}
          </div>
        </article>
      ))}
    </div>
  )
}

export function Numbers() {
  const q = useQuery({ queryKey: ['numbers'], queryFn: api.numbers })
  const me = useQuery({ queryKey: ['platform-me'], queryFn: api.me })
  const verify = useAct<{ id: string; src: string }>(({ id, src }) => api.verifyNumber(id, src, 90), [['numbers']])
  return (
    <div className="space-y-6">
      <PageTitle title="Emergency numbers" sub={<>A number is shown to survivors only if it has a named verifier, a date and has not expired. Verify only after confirming it yourself through an independent channel. After verifying, refresh the static page with <code>python -m app.cli export-emergency</code>.</>} />
      <Err e={verify.error} />
      {q.data?.map((n) => (
        <article key={n.id} className="k-card border-l-4 border-l-red-700 p-6" aria-label={n.label}>
          <div className="flex flex-wrap items-start justify-between gap-3"><h2 className="text-lg font-semibold">{n.label}</h2><Pill tone={n.shown_to_survivors ? 'ok' : 'warn'}>{n.shown_to_survivors ? 'Shown' : 'Hidden'}</Pill></div>
          <p className="text-sm">{n.synthetic ? 'Fictional demo entry' : `Number on file: ${n.number}`} · {n.shown_to_survivors ? <strong>Shown to survivors until {d(n.expires_at)}</strong> : <strong>Hidden from survivors (unverified or expired)</strong>}</p>
          {me.data?.can_verify && !n.synthetic && <SourceBox label="Mark as verified for 90 days" pending={verify.isPending} onSubmit={(src) => verify.mutate({ id: n.id, src })} />}
        </article>
      ))}
    </div>
  )
}

export function Knowledge() {
  const q = useQuery({ queryKey: ['cards'], queryFn: api.cards })
  const me = useQuery({ queryKey: ['platform-me'], queryFn: api.me })
  const keys = [['cards']]
  const review = useAct<{ id: string; role: string; decision: string }>(({ id, role, decision }) => api.reviewCard(id, role, decision), keys)
  const activate = useAct<string>((id) => api.activateCard(id), keys)
  const retire = useAct<string>((id) => api.retireCard(id), keys)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [history, setHistory] = useState<string | null>(null)
  return (
    <div className="space-y-6">
      <PageTitle title="Knowledge review" sub="A card reaches survivors only when every required reviewer, each a different person who is not the author, has approved the exact current text. Editing a card cancels its approvals. Translations also need a native-speaker review."
        actions={editing === null ? <button type="button" onClick={() => setEditing('new')} className="k-btn k-btn-primary">Write a new card</button> : undefined} />
      {editing !== null && <CardForm key={editing} existingId={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      <SourcesPanel />
      <Err e={review.error ?? activate.error ?? retire.error} />
      {q.data?.map((c) => (
        <article key={c.id} className={`k-card border-l-4 p-6 ${c.servable ? 'border-l-green-700' : 'border-l-amber-500'}`} aria-label={`${c.title} (${c.language})`}>
          <div className="flex flex-wrap items-start justify-between gap-3"><h2 className="text-lg font-semibold">{c.title} <span className="text-sm font-normal">({c.language})</span></h2><Pill tone={c.servable ? 'ok' : 'warn'}>{c.servable ? 'Published' : 'Not published'}</Pill></div>
          <p className="text-sm">Status: {c.status} · {c.servable ? <strong>Published to survivors</strong> : <strong>Not published: {c.reason}</strong>} · needs: {c.required_roles.map((r) => r.replace('_', ' ')).join(', ')}</p>
          {c.current_decisions.length > 0 && <p className="text-sm text-slate-600">{c.current_decisions.map((x) => `${x.decision} by ${x.reviewer} (${x.role.replace('_', ' ')})`).join('; ')}</p>}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {me.data?.reviewer_roles.map((role) => (
              <span key={role} className="flex gap-1">
                <button type="button" onClick={() => review.mutate({ id: c.id, role, decision: 'approve' })} className="k-btn k-btn-secondary">Approve as {role.replace('_', ' ')}</button>
                <button type="button" onClick={() => review.mutate({ id: c.id, role, decision: 'reject' })} className="k-btn k-btn-secondary">Reject</button>
              </span>
            ))}
            <button type="button" onClick={() => { setEditing(c.id); window.scrollTo({ top: 0 }) }} className="k-btn k-btn-secondary" aria-label={`Edit ${c.title} (${c.language})`}>Edit</button>
            <button type="button" onClick={() => setHistory(history === c.id ? null : c.id)} className="k-btn k-btn-secondary" aria-label={`Review history for ${c.title} (${c.language})`}>History</button>
            {!c.servable && <button type="button" onClick={() => activate.mutate(c.id)} className="k-btn k-btn-primary">Publish</button>}
            {c.status === 'active' && <button type="button" onClick={() => retire.mutate(c.id)} className="k-btn k-btn-danger">Retire now</button>}
          </div>
          {history === c.id && <History id={c.id} />}
        </article>
      ))}
    </div>
  )
}

export function AuditTrail() {
  const q = useQuery({ queryKey: ['audit'], queryFn: api.audit })
  return (
    <div className="space-y-6">
      <PageTitle title="Audit trail (platform actions)" sub="Who did what. It never contains survivor information or request content." />
      {q.data && q.data.length === 0 && <Empty>No actions recorded yet.</Empty>}
      {q.data && q.data.length > 0 && (
        <div className="k-card overflow-x-auto">
          <table className="k-table">
            <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Outcome</th></tr></thead>
            <tbody>
              {q.data.map((a, i) => (
                <tr key={i}>
                  <td className="whitespace-nowrap text-slate-600">{new Date(a.at).toLocaleString()}</td>
                  <td>{a.actor_type}</td>
                  <td className="font-medium">{a.action}{a.target_type ? ` on ${a.target_type}` : ''}</td>
                  <td><Pill tone={outcomeTone(a.outcome)}>{a.outcome}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const outcomeTone = (o: string): Tone => (/^(ok|success|allowed)/i.test(o) ? 'ok' : /den|fail|refus|forbid/i.test(o) ? 'bad' : 'mute')
