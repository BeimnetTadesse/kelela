import { useState } from 'react'
import type { OnlineText } from '../../content/onlineTools'

export type Entry = { id: number; when: string; where: string; who: string; what: string }
export type Draft = Omit<Entry, 'id'>
export const EMPTY: Draft = { when: '', where: '', who: '', what: '' }

const asText = (o: OnlineText, entries: Entry[]) =>
  entries.map((e, i) => [`${i + 1}.`, `${o.when}: ${e.when}`, `${o.where}: ${e.where}`, `${o.who}: ${e.who}`, `${o.what}: ${e.what}`].join('\n')).join('\n\n')

/** A dated record kept in the page's memory only. It leaves the page only if the person downloads or copies it. */
export default function RecordTool({ o, entries, setEntries, draft, setDraft }: {
  o: OnlineText; entries: Entry[]; setEntries: (e: Entry[]) => void; draft: Draft; setDraft: (d: Draft) => void
}) {
  const [copied, setCopied] = useState(false)
  const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-base focus:bg-white'
  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.what.trim()) return
    setEntries([...entries, { ...draft, id: Math.max(0, ...entries.map((x) => x.id)) + 1 }])
    setDraft(EMPTY)
    setCopied(false)
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([asText(o, entries)], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'notes.txt' // a plain name: it should not say what is inside
    a.click()
    URL.revokeObjectURL(url)
  }
  const copy = () => navigator.clipboard?.writeText(asText(o, entries)).then(() => setCopied(true)).catch(() => undefined)
  const button = 'min-h-11 rounded-full border border-teal-800 bg-white px-4 text-sm font-medium text-teal-900 hover:bg-teal-50'

  return (
    <div className="space-y-4">
      <p>{o.recordNote}</p>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950" role="note">{o.recordWarn}</p>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form onSubmit={add} className="k-card space-y-3 p-5" autoComplete="off">
          <label className="block text-sm font-medium">{o.when}
            <input type="datetime-local" className={field} value={draft.when} onChange={(e) => setDraft({ ...draft, when: e.target.value })} />
          </label>
          {(['where', 'who'] as const).map((k) => (
            <label key={k} className="block text-sm font-medium">{o[k]}
              <input type="text" maxLength={200} className={field} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </label>
          ))}
          <label className="block text-sm font-medium">{o.what}
            <textarea rows={3} maxLength={1000} className={field} value={draft.what} onChange={(e) => setDraft({ ...draft, what: e.target.value })} />
          </label>
          <button type="submit" disabled={!draft.what.trim()} className="min-h-12 rounded-full bg-teal-800 px-6 font-semibold text-white hover:bg-teal-900 disabled:opacity-50">{o.add}</button>
        </form>

        <section aria-label={o.entries} className="space-y-3">
          <h3 role="status" className="font-semibold text-teal-900">{o.entries} ({entries.length})</h3>
          <ol className="space-y-2">
            {entries.map((e, i) => (
              <li key={e.id} className="k-card flex items-start justify-between gap-3 p-4">
                <div className="min-w-0 break-words">
                  <p className="text-sm text-slate-600">{[e.when.replace('T', ' '), e.where, e.who].filter(Boolean).join(' · ')}</p>
                  <p className="whitespace-pre-line">{e.what}</p>
                </div>
                <button type="button" onClick={() => setEntries(entries.filter((x) => x.id !== e.id))} aria-label={`${o.remove} ${i + 1}`} className="min-h-11 shrink-0 text-sm text-teal-800 underline">{o.remove}</button>
              </li>
            ))}
          </ol>
          {entries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={download} className={button}>{o.download}</button>
              <button type="button" onClick={copy} className={button}>{copied ? o.copied : o.copy}</button>
              <button type="button" onClick={() => { setEntries([]); setDraft(EMPTY) }} className={button}>{o.clearAll}</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
