import type { ReactNode } from 'react'
import Logo from './Logo'

// Split-screen sign-in for staff areas: brand panel on the left (desktop), form on the right.
export default function AuthShell({ product, headline, points, children }: {
  product: 'Connect' | 'Intelligence'
  headline: string
  points: string[]
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <aside className="k-navy hidden flex-col justify-between p-12 lg:flex">
        <Logo product={product} tone="light" />
        <div>
          <p className="max-w-md text-4xl font-semibold leading-tight tracking-tight">{headline}</p>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-teal-100">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-200" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-teal-200">Prototype with fictional data.</p>
      </aside>
      <main className="flex items-center justify-center bg-stone-50 p-6">
        <div className="w-full max-w-md space-y-5">
          <div className="lg:hidden"><Logo product={product} /></div>
          {children}
        </div>
      </main>
    </div>
  )
}
