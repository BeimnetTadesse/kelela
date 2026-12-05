import AuthShell from '../../components/AuthShell'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as platform from '../../api/platform'
import { mfaState, mfaVerify } from '../../api/staff'

export default function Mfa({ realm = 'staff' }: { realm?: 'staff' | 'platform' }) {
  const base = realm === 'platform' ? '/platform' : '/provider'
  const api = realm === 'platform' ? { state: platform.mfaState, verify: platform.mfaVerify } : { state: mfaState, verify: mfaVerify }
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const st = useQuery({ queryKey: ['mfa', realm], queryFn: api.state, retry: false, gcTime: 0 })
  useEffect(() => { if (st.isError) navigate(`${base}/login`, { replace: true }) }, [st.isError, navigate])
  const m = useMutation({ mutationFn: () => api.verify(code), onSuccess: () => navigate(realm === 'platform' ? '/platform/home' : '/provider/dashboard') })
  if (!st.data) return <p role="status" className="p-4">Loading...</p>
  return (
    <AuthShell
      product={realm === 'platform' ? 'Intelligence' : 'Connect'}
      headline="One more step before you continue."
      points={['A time-based code protects every staff account', 'The code changes every 30 seconds', 'Nothing here is shared with survivors']}
    >
      <h1 className="text-3xl font-semibold tracking-tight">{st.data.enrolled ? 'Enter your authenticator code' : 'Set up your authenticator'}</h1>
      {!st.data.enrolled && (
        <div className="space-y-2 k-card p-5 text-sm">
          <p>Add this key to an authenticator app (time-based, 6 digits), then enter the code it shows. This key is shown only until your first code is accepted.</p>
          <p className="break-all font-mono text-base" data-testid="secret">{st.data.secret}</p>
          <p className="break-all text-xs text-slate-600">{st.data.otpauth_uri}</p>
        </div>
      )}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); m.mutate() }}>
        <label htmlFor="code" className="block font-medium">6-digit code</label>
        <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="k-input w-full text-lg tracking-widest" />
        {m.isError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 text-red-900 p-3">Code not accepted. Try the next code.</p>}
        <button type="submit" disabled={m.isPending || code.length !== 6} className="min-h-11 w-full rounded-lg bg-teal-800 px-5 font-semibold text-white hover:bg-teal-900 disabled:opacity-50">Verify</button>
      </form>
    </AuthShell>
  )
}
