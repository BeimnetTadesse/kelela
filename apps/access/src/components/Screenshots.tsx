import { useState } from 'react'
import type { GetAppText } from '../content/getApp'

// Real screens captured from the app on an Android emulator (files in public/screens).
export const SHOTS = ['home', 'help', 'checkin', 'hidden', 'settings'] as const

export default function Screenshots({ t }: { t: GetAppText }) {
  const [at, setAt] = useState(0)
  const go = (i: number) => setAt((i + SHOTS.length) % SHOTS.length)
  const name = t.shots[SHOTS[at]!]
  const arrow = 'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-teal-900 shadow-[var(--shadow-card)] hover:border-teal-800 hover:bg-teal-50 rtl:-scale-x-100'
  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby="shots-h"
      className="space-y-5"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(at - 1)
        if (e.key === 'ArrowRight') go(at + 1)
      }}
    >
      <h2 id="shots-h" className="text-center text-2xl font-semibold text-teal-900">{t.shotsHeading}</h2>
      <div className="flex items-center justify-center gap-3 sm:gap-8">
        <button type="button" aria-label={t.previous} onClick={() => go(at - 1)} className={arrow}>‹</button>
        <figure aria-live="polite" className="space-y-3 text-center">
          <div className="overflow-hidden rounded-[2rem] border-[10px] border-slate-900 bg-white shadow-[var(--shadow-lift)]">
            <img src={`/screens/${SHOTS[at]}.png`} alt={`${name}. ${t.shot(at + 1, SHOTS.length)}`} width="540" height="1200" className="h-auto w-[220px] sm:w-[270px]" />
          </div>
          <figcaption className="font-semibold text-teal-900">{name}</figcaption>
        </figure>
        <button type="button" aria-label={t.next} onClick={() => go(at + 1)} className={arrow}>›</button>
      </div>
      <div className="flex justify-center gap-1">
        {SHOTS.map((s, i) => (
          <button key={s} type="button" aria-label={t.shot(i + 1, SHOTS.length)} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} className="inline-flex h-8 w-8 items-center justify-center rounded-full">
            <span aria-hidden="true" className={`h-3 rounded-full transition-all ${i === at ? 'w-6 bg-teal-800' : 'w-3 bg-teal-200'}`} />
          </button>
        ))}
      </div>
    </section>
  )
}
