import type { FormEvent, ReactNode } from 'react'

// Small shared pieces for the staff areas. Every status carries a word as well as a colour.
export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'mute'
export const Pill = ({ tone = 'mute', children }: { tone?: Tone; children: ReactNode }) => <span className={`k-pill k-pill-${tone}`}>{children}</span>

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {sub && <p className="mt-1 max-w-3xl text-slate-600">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export const Notice = ({ tone = 'info', children, role }: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode; role?: string }) => {
  const c = { info: 'border-teal-200 bg-teal-50 text-teal-950', warn: 'border-amber-200 bg-amber-50 text-amber-950', bad: 'border-red-200 bg-red-50 text-red-900' }[tone]
  return <p role={role} className={`rounded-lg border p-3 text-sm ${c}`}>{children}</p>
}

export const Panel = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`k-card p-5 ${className}`}>
    {title && <h2 className="mb-3 text-lg font-semibold text-slate-900">{title}</h2>}
    {children}
  </section>
)

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="k-card flex flex-col items-center gap-2 border-dashed p-10 text-center text-slate-600">
    <span aria-hidden="true" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-teal-800">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13h4l2 3h4l2-3h4M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /></svg>
    </span>
    {children}
  </div>
)

// ---- Form building blocks (service form, card editor, sources) ----
export function FormCard({ label, title, intro, children, footer, onSubmit }: { label: string; title: string; intro?: ReactNode; children: ReactNode; footer: ReactNode; onSubmit: (e: FormEvent) => void }) {
  return (
    <form aria-label={label} onSubmit={onSubmit} className="k-card overflow-hidden border-t-4 border-t-teal-800">
      <div className="border-b border-slate-200 bg-gradient-to-br from-teal-100 via-white to-white px-6 py-5">
        <h2 className="text-xl font-semibold text-teal-900">{title}</h2>
        {intro && <p className="mt-1 max-w-3xl text-sm text-slate-700">{intro}</p>}
      </div>
      <div className="space-y-8 p-6">{children}</div>
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white/95 px-6 py-4 backdrop-blur">{footer}</div>
    </form>
  )
}

export function FormSection({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 lg:grid-cols-[220px_1fr]">
      <div>
        <p className="flex items-center gap-2 font-semibold text-slate-900">
          <span aria-hidden="true" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-800 text-xs text-white">{n}</span>
          {title}
        </p>
        {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export const Hint = ({ children }: { children: ReactNode }) => <p className="mt-1 text-xs text-slate-600">{children}</p>

/** A checkbox shown as a chip. The real input stays in the page (visually hidden) so keyboards and screen readers work. */
export function Chip({ checked, onChange, disabled, children }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; children: ReactNode }) {
  return (
    <label className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-800 ${
      checked ? 'border-teal-800 bg-teal-800 text-white shadow-sm' : 'border-slate-300 bg-white text-slate-800 hover:border-teal-800 hover:bg-teal-50'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}>
      <input type="checkbox" className="sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[0.65rem] ${checked ? 'bg-white text-teal-900' : 'border border-slate-400'}`}>{checked ? '✓' : ''}</span>
      {children}
    </label>
  )
}
