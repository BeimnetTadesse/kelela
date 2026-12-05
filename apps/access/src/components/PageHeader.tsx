import type { ReactNode } from 'react'

// Banner at the top of each survivor page: soft powder-blue wash, an icon tile, the title and intro.
// Extra notices go in as children, so the page keeps its own reassurance text and review notices.
const PATHS: Record<string, string> = {
  happening: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5M12 16.5v.5',
  guide: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  safety: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10',
  online: 'M3 5h18v12H3zM8 21h8M12 17v4',
  rights: 'M12 4v16M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z',
  services: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11zM12 10m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  requests: 'M7 3h10a2 2 0 0 1 2 2v16l-7-4-7 4V5a2 2 0 0 1 2-2z',
}

export default function PageHeader({ icon, title, intro, children }: { icon: keyof typeof PATHS; title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-100 via-white to-teal-50 p-6 shadow-[var(--shadow-card)] lg:p-8">
      <div className="flex items-start gap-4 lg:gap-5">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white shadow-md lg:h-14 lg:w-14">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={PATHS[icon]} /></svg>
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-teal-900 lg:text-3xl">{title}</h1>
          {intro && <p className="max-w-3xl text-[1.05rem] leading-relaxed text-slate-700">{intro}</p>}
          {children}
        </div>
      </div>
    </header>
  )
}
