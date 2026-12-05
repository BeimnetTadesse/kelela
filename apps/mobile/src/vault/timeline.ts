// The private incident timeline: ordering and grouping only, so it can be tested on a computer.
import type { Entry } from './core.ts'

/** The day an entry is about, if its date starts with a real year-month-day (Gregorian). The date stays free text,
 *  so "last Easter" can be written too; such entries are listed without a day. */
export function dayOf(when: string): string | null {
  const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(when)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null
  return `${m[1]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
const minuteOf = (when: string) => {
  const m = /\s(\d{1,2}):(\d{2})/.exec(when)
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0
}

export const incidentsOf = (entries: Entry[]) => [...new Set(entries.map((e) => e.incident?.trim() ?? '').filter(Boolean))].sort()

export type Day = { day: string | null; entries: Entry[] }
/** Grouped by the day it happened. Entries without a usable date always come last. */
export function timeline(entries: Entry[], newestFirst: boolean, incident = ''): Day[] {
  const way = newestFirst ? -1 : 1
  const days = new Map<string | null, Entry[]>()
  for (const e of entries) {
    if (incident && e.incident?.trim() !== incident) continue
    const day = dayOf(e.when)
    days.set(day, [...(days.get(day) ?? []), e])
  }
  const order = (a: Entry, b: Entry) => way * (minuteOf(a.when) - minuteOf(b.when) || a.addedAt.localeCompare(b.addedAt))
  return [...days]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : way * a.localeCompare(b)))
    .map(([day, list]) => ({ day, entries: list.sort(order) }))
}
