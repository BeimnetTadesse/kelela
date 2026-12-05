/** Tickable steps with a progress bar. The ticks live in the page's memory only. */
export default function Checklist({ items, ticked, toggle, doneWord }: { items: string[]; ticked: Set<string>; toggle: (item: string) => void; doneWord: string }) {
  const n = items.filter((i) => ticked.has(i)).length
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm text-slate-600">
        <progress value={n} max={items.length} aria-label={doneWord} className="h-2 flex-1 accent-teal-800" />
        <span>{n} / {items.length} {doneWord}</span>
      </div>
      <ol className="space-y-2">
        {items.map((s) => (
          <li key={s}>
            <label className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${ticked.has(s) ? 'border-teal-800 bg-teal-50' : 'border-slate-200 bg-white hover:border-teal-800'}`}>
              <input type="checkbox" checked={ticked.has(s)} onChange={() => toggle(s)} className="mt-1 h-5 w-5 shrink-0 accent-teal-800" />
              <span>{s}</span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  )
}
