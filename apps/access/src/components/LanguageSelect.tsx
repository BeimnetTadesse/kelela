import { LANGUAGES, type Lang } from '../i18n/messages'
import { useT } from '../i18n/LanguageContext'

export default function LanguageSelect() {
  const { lang, setLang, t } = useT()
  const icon = 'pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-500'
  return (
    <label className="relative block">
      <span className="sr-only">{t.language}</span>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false" className={`${icon} start-3`}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z" />
      </svg>
      <select
        className="min-h-11 w-40 appearance-none rounded-lg border border-slate-200 bg-slate-50 py-1 pe-8 ps-9 text-sm font-medium text-slate-900 transition-colors hover:border-slate-400 hover:bg-white sm:w-44"
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.name}
          </option>
        ))}
      </select>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`${icon} end-2.5`}>
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  )
}
