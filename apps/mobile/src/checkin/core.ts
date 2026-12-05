// Safety check-in timer: the rules only, so they can be tested on a computer. KELELA sends nothing by itself.
// When the time is up the app reminds her, and she can open a prepared text message and send it herself.
export type Plan = { until: number; name: string; phone: string; message: string; location: boolean; reminder: string; reminded?: boolean
  // Files she chose from her locked record. Only their ids are kept here, never the files or their descriptions.
  email?: string; items?: string[] }

export const SOON_MS = 5 * 60_000
export const LONGEST_MINUTES = 24 * 60

export const minutesProblem = (minutes: number) => !Number.isInteger(minutes) || minutes < 1 || minutes > LONGEST_MINUTES
export const phoneProblem = (phone: string) => !/^\+?[0-9][0-9 ]{1,18}[0-9]$/.test(phone.trim())

export const emailProblem = (email: string) => !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email.trim())
// Many mail services refuse more than about 25 MB, and attachments grow when they are sent.
export const MOST_BYTES = 18 * 1024 * 1024

export const stage = (plan: Plan, now: number): 'running' | 'soon' | 'due' => (now >= plan.until ? 'due' : plan.until - now <= SOON_MS ? 'soon' : 'running')

/** When to remind: five minutes before (if the timer is long enough) and when the time is up. */
export const reminders = (plan: Plan, now: number) => [plan.until - SOON_MS, plan.until].filter((at) => at > now)

export function left(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const two = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  return `${h ? `${h}:` : ''}${h ? two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`
}

/** The words of the message. A place is added only when the phone has just reported one. */
export function compose(message: string, placeLabel: string, at?: { latitude: number; longitude: number }): string {
  if (!at) return message.trim()
  const point = `${at.latitude.toFixed(5)},${at.longitude.toFixed(5)}`
  return `${message.trim()}\n${placeLabel}: https://maps.google.com/?q=${point}`
}

export const smsUrl = (phone: string, body: string, ios = false) => `sms:${phone.replace(/ /g, '')}${ios ? '&' : '?'}body=${encodeURIComponent(body)}`

export function readPlan(raw: string | null): Plan | null {
  try {
    const p = JSON.parse(raw ?? 'null')
    return p && typeof p.until === 'number' && typeof p.phone === 'string' && typeof p.message === 'string' ? p : null
  } catch {
    return null
  }
}
