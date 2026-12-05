import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { logout, me } from '../../api/platform'
import StaffShell from '../../components/StaffShell'

const TABS = [['home', 'Overview', 'overview'], ['organisations', 'Organisations', 'organisation'], ['services', 'Services', 'services'], ['numbers', 'Emergency numbers', 'numbers'], ['knowledge', 'Knowledge review', 'knowledge'], ['audit', 'Audit', 'audit']]

// KELELA Intelligence: platform administration with a left sidebar.
export default function PlatformLayout() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const who = useQuery({ queryKey: ['platform-me'], queryFn: me, retry: false })
  useEffect(() => { if (who.isError) navigate('/platform/login', { replace: true }) }, [who.isError, navigate])
  const signOut = async () => { try { await logout() } finally { qc.clear(); navigate('/platform/login', { replace: true }) } }
  return (
    <StaffShell
      product="Intelligence"
      home="/platform/home"
      items={who.data ? TABS.map(([to, label, icon]) => ({ to: `/platform/${to}`, label, icon })) : []}
      person={who.data?.name}
      onSignOut={who.data ? signOut : undefined}
      banner="Platform administration. Prototype with FICTIONAL accounts and synthetic data only. Administrators cannot see referral content."
    >
      {who.data ? <Outlet /> : <p>Checking sign-in...</p>}
    </StaffShell>
  )
}
