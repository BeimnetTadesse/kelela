// Copies of chosen entries that leave the locked record. What goes in them is decided here, so it can be tested
// on a computer. File names are neutral: no incident name, account or other detail.
import type { Entry, Integrity } from './core.ts'

export type ExportWords = {
  title: string; date: string; where: string; who: string; what: string; incident: string; added: string; edited: string
  file: string; fingerprint: string; check: Record<Integrity, string>; note: string
}
const EXTENSIONS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'audio/mp4': 'm4a' }

export const folderName = (now: Date) => {
  const two = (n: number) => String(n).padStart(2, '0')
  return `files-${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`
}

/** One name per attached file, numbered in the order listed. Notes have no file. */
export const fileNames = (entries: Entry[]) =>
  new Map(entries.flatMap((e, i) => (e.picture ? [[e.id, `item-${String(i + 1).padStart(2, '0')}.${EXTENSIONS[e.picture.mime] ?? 'bin'}`] as const] : [])))

/** The text file that goes with the copies. Written details are included only if she asks for them. */
export function report(entries: Entry[], w: ExportWords, details: boolean, checks: Record<string, Integrity>, when: (iso: string) => string): string {
  const names = fileNames(entries)
  const blocks = entries.map((e, i) => {
    const lines = [`${i + 1}.`]
    const add = (label: string, value?: string) => { if (value?.trim()) lines.push(`${label}: ${value.trim()}`) }
    add(w.date, e.when)
    if (details) { add(w.incident, e.incident); add(w.where, e.where); add(w.who, e.who); add(w.what, e.what) }
    add(w.added, when(e.addedAt))
    if (e.editedAt) add(w.edited, when(e.editedAt))
    if (e.picture) {
      add(w.file, names.get(e.id))
      add(w.fingerprint, e.picture.sha256)
      lines.push(w.check[checks[e.id] ?? 'none'])
    }
    return lines.join('\n')
  })
  return [w.title, w.note, ...blocks].join('\n\n') + '\n'
}
