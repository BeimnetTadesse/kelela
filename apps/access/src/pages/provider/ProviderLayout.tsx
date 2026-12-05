import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { staffLogout, staffMe } from '../../api/staff'
import StaffShell from '../../components/StaffShell'

// KELELA Providers: separate area for staff, with a left sidebar. No survivor navigation, no quick-exit.
// Requires a fully verified (password + authenticator code) session; anything else goes to sign-in.
export default function ProviderLayout() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const me = useQuery({ queryKey: ['staff-me'], queryFn: staffMe, retry: false })
  useEffect(() => { if (me.isError) navigate('/provider/login', { replace: true }) }, [me.isError, navigate])
  const signOut = async () => {
    try { await staffLogout() } finally { qc.clear(); navigate('/provider/login', { replace: true }) }
  }
  return (
    <StaffShell
      product="Providers"
      home="/provider/dashboard"
      items={[
        { to: '/provider/dashboard', label: 'Overview', icon: 'overview' },
        { to: '/provider/inbox', label: 'Requests', icon: 'requests' },
        { to: '/provider/organisation', label: 'Organisation and services', icon: 'organisation' },
      ]}
      person={me.data?.name}
      detail={me.data?.organisation}
      onSignOut={me.data ? signOut : undefined}
      banner="Staff area. Prototype with FICTIONAL accounts and synthetic requests only."
    >
      {me.data ? <Outlet /> : <p>Checking sign-in...</p>}
    </StaffShell>
  )
}
