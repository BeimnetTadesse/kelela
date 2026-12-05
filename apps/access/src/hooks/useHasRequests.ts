import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { listReferrals } from '../api/referrals'

// "My requests" is shown only if she has created one (SRS). With no session the server returns
// an empty list and creates nothing. Failures simply hide the link.
export function useHasRequests(): boolean {
  const [has, setHas] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    let live = true
    Promise.resolve()
      .then(() => listReferrals())
      .then((l) => { if (live) setHas(l.length > 0) })
      .catch(() => { if (live) setHas(false) })
    return () => { live = false }
  }, [pathname])
  return has
}
