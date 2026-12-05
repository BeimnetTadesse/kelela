import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as api from '../../api/platform'

// Provider accounts for one organisation. A temporary password is returned by the server ONCE and
// kept only in this component's memory: it is not stored, logged or put in the URL.
export default function StaffPanel({ orgId, canManage }: { orgId: string; canManage: boolean }) {
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['staff'], queryFn: api.staffList })
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [secret, setSecret] = useState<api.TempCredential | null>(null)
  const done = () => void qc.invalidateQueries({ queryKey: ['staff'] })
  const create = useMutation<api.TempCredential, api.PlatformError>({ mutationFn: () => api.createStaff(orgId, email, name), onSuccess: (r) => { setSecret(r); setEmail(''); setName(''); done() } })
  const act = useMutation<unknown, api.PlatformError, { id: string; a: 'activate' | 'deactivate' | 'unlock' }>({ mutationFn: ({ id, a }) => api.staffAction(id, a), onSuccess: done })
  const reset = useMutation<api.TempCredential, api.PlatformError, string>({ mutationFn: api.resetStaff, onSuccess: (r) => { setSecret(r); done() } })
  const mine = (list.data ?? []).filter((s) => s.organisation_id === orgId)
  const err = create.error ?? act.error ?? reset.error
  return (
    <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-teal-900">Provider staff accounts ({mine.length})</summary>
      {err && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 text-red-900 p-3 text-sm">{err.detail ?? 'That was not allowed or could not be completed.'}</p>}
      {secret && (
        <div role="status" className="my-2 rounded border-2 border-amber-500 bg-amber-50 p-3 text-sm">
          <p className="font-semibold">One-time password{secret.email ? ` for ${secret.email}` : ''}: <code className="select-all">{secret.temporary_password}</code></p>
          <p>{secret.note} It will not be shown again.</p>
          <button type="button" onClick={() => setSecret(null)} className="mt-2 k-btn k-btn-secondary">I have passed it on, hide it</button>
        </div>
      )}
      {mine.length === 0 && <p className="text-sm">No accounts yet.</p>}
      <ul className="space-y-2">
        {mine.map((s) => (
          <li key={s.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm" aria-label={s.email}>
            <p><strong>{s.email}</strong> · {s.display_name}</p>
            <p>{s.active ? 'Active' : 'Deactivated'} · {s.totp_enrolled ? 'authenticator set up' : 'authenticator not set up yet'}{s.locked ? ' · LOCKED after failed sign-ins' : ''}</p>
            {canManage && (
              <div className="mt-1 flex flex-wrap gap-2">
                {s.active
                  ? <button type="button" onClick={() => act.mutate({ id: s.id, a: 'deactivate' })} className="k-btn k-btn-secondary">Deactivate (signs out now)</button>
                  : <button type="button" onClick={() => act.mutate({ id: s.id, a: 'activate' })} className="k-btn k-btn-secondary">Activate</button>}
                {s.locked && <button type="button" onClick={() => act.mutate({ id: s.id, a: 'unlock' })} className="k-btn k-btn-secondary">Unlock</button>}
                <button type="button" onClick={() => { if (window.confirm('Reset this person\'s password and authenticator? They will be signed out everywhere.')) reset.mutate(s.id) }} className="k-btn k-btn-secondary">Reset password and authenticator</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <form className="mt-3 flex flex-wrap items-end gap-2" aria-label="Add staff account" onSubmit={(e) => { e.preventDefault(); create.mutate() }}>
          <label className="block"><span className="k-label">Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="k-input" /></label>
          <label className="block"><span className="k-label">Name (include FICTIONAL)</span>
            <input required minLength={3} value={name} onChange={(e) => setName(e.target.value)} className="k-input" /></label>
          <button type="submit" disabled={create.isPending} className="k-btn k-btn-primary disabled:opacity-50">Add account</button>
        </form>
      )}
    </details>
  )
}
