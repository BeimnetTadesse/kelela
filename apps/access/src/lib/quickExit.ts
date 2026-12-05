// "Leave this page quickly" (FR-02). Honest limits (NFR-25): this clears what KELELA keeps in
// this tab and replaces the current history entry. It sends the visitor to an ordinary, harmless
// website so anyone glancing at the screen sees something unremarkable instead of a blank page. It cannot remove earlier history entries,
// screenshots, or network/telecom records.
export const NEUTRAL_URL = '/neutral.html' // locally hosted fallback, makes no external request

// An everyday destination (chosen by the project owner). If more than one is listed, one is picked at
// random. Override with VITE_QUICK_EXIT_URL (https only).
export const EXIT_SITES = ['https://www.pinterest.com/']

export function pickExitUrl(rand: () => number = Math.random): string {
  const custom = (import.meta.env?.VITE_QUICK_EXIT_URL as string | undefined)?.trim()
  if (custom && /^https:\/\//i.test(custom)) return custom
  return EXIT_SITES[Math.floor(rand() * EXIT_SITES.length) % EXIT_SITES.length] ?? NEUTRAL_URL
}

export function quickExit(): void {
  try {
    sessionStorage.clear()
    localStorage.clear()
  } catch {
    /* ignore */
  }
  // Best effort: ask the server to expire the survivor cookie. Never blocks leaving.
  try {
    void fetch('/api/v1/session', {
      method: 'DELETE',
      headers: { 'X-Kelela-Client': '1' },
      credentials: 'same-origin',
      keepalive: true,
    }).catch(() => {})
  } catch {
    /* ignore */
  }
  window.location.replace(pickExitUrl())
}

/** Keyboard quick exit: press Esc twice within 800 ms (FR-02). Returns a cleanup function. */
export function installEscapeExit(): () => void {
  let last = 0
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    const now = Date.now()
    if (now - last < 800) quickExit()
    last = now
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
}
