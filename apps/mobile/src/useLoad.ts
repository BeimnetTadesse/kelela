import { useCallback, useEffect, useState } from 'react'

/** Load something and remember nothing: results live only while the screen is open. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ data?: T; failed?: boolean; key?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    load().then(
      (data) => live && setState({ data, key }),
      () => live && setState({ failed: true, key }),
    )
    return () => { live = false }
    // `key` and `attempt` stand for everything `load` reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])
  const retry = useCallback(() => { setState({}); setAttempt((n) => n + 1) }, [])
  const fresh = state.key === key
  return { data: fresh ? state.data : undefined, failed: fresh && !!state.failed, retry }
}
