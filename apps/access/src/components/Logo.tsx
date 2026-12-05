// KELELA mark: a rounded badge holding a hand-drawn "K" with a small open arc (a door left open).
// Decorative; the link around it carries the accessible name. `tone="light"` is for dark navy surfaces.
export default function Logo({ product, tone = 'dark' }: { product?: string; tone?: 'dark' | 'light' }) {
  const light = tone === 'light'
  return (
    <span className={`inline-flex items-center gap-2.5 font-semibold ${light ? 'text-white' : 'text-teal-900'}`}>
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <rect x="1" y="1" width="30" height="30" rx="9" fill={light ? 'var(--color-teal-100)' : 'var(--color-teal-800)'} />
        <path d="M11 8.5v15M11 16l8.5-7.5M11 16l8.5 7.5" stroke={light ? 'var(--color-teal-900)' : '#fff'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="23" cy="9" r="2" fill={light ? 'var(--color-teal-800)' : 'var(--color-teal-300)'} />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-[0.12em]">KELELA</span>
        {product && <span className={`mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] ${light ? 'text-teal-200' : 'text-slate-600'}`}>{product}</span>}
      </span>
    </span>
  )
}
