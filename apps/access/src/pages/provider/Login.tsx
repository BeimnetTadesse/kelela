import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as platform from '../../api/platform'
import { StaffError, staffLogin } from '../../api/staff'
import AuthShell from '../../components/AuthShell'

export default function Login({ realm = 'staff' }: { realm?: 'staff' | 'platform' }) {
  const base = realm === 'platform' ? '/platform' : '/provider'
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const m = useMutation<unknown, StaffError | platform.PlatformError>({
    mutationFn: () => (realm === 'platform' ? platform.login(email, password) : staffLogin(email, password)),
    onSuccess: () => navigate(`${base}/mfa`),
  })
  return (
    <AuthShell
      product={realm === 'platform' ? 'Admin' : 'Providers'}
      headline={realm === 'platform' ? 'Verification, knowledge and privacy-safe insight.' : 'Requests that survivors chose to send you.'}
      points={realm === 'platform'
        ? ['Administrators cannot see referral content', 'Every change is written to an audit trail', 'Sign-in needs a password and a one-time code']
        : ['You see only what the survivor agreed to share', 'No stories or narratives are stored', 'Sign-in needs a password and a one-time code']}
    >
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="note">
        {realm === 'platform' ? 'Platform administration' : 'Staff'} sign-in for the prototype. Accounts are fictional. After your password you must also enter a one-time code, from your email or an authenticator app.
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">{realm === 'platform' ? 'Platform sign-in' : 'Staff sign-in'}</h1>
      <form className="k-card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); m.mutate() }}>
        <div>
          <label htmlFor="email" className="block font-medium">Email</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="k-input w-full hover:border-slate-500" />
        </div>
        <div>
          <label htmlFor="pw" className="block font-medium">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="k-input w-full hover:border-slate-500" />
        </div>
        {m.isError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 text-red-900 p-3">
            {m.error.status === 429 ? 'Too many attempts. Please wait and try again.' : 'Email or password not accepted.'}
          </p>
        )}
        <button type="submit" disabled={m.isPending || !email || !password} className="min-h-11 w-full rounded-lg bg-teal-800 px-5 font-semibold text-white hover:bg-teal-900 disabled:opacity-50">Continue</button>
      </form>
    </AuthShell>
  )
}
