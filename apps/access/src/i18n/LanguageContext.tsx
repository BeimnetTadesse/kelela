import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { bundles, type Bundle } from './catalogs'
import { LANGUAGES, type Lang, type Messages } from './messages'

// Language is kept for the browser tab session only (FR-01). sessionStorage is cleared when
// the tab closes and by Leave this page quickly. It holds no sensitive data.
const KEY = 'kelela.lang'

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Messages; bundle: Bundle; pending: boolean; dir: 'ltr' | 'rtl' }
const LanguageContext = createContext<Ctx | null>(null)

function initialLang(): Lang {
  try {
    const stored = sessionStorage.getItem(KEY)
    if (stored && LANGUAGES.some((l) => l.code === stored)) return stored as Lang
  } catch {
    /* storage unavailable: fall back to English */
  }
  return 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const value = useMemo<Ctx>(() => {
    const entry = LANGUAGES.find((l) => l.code === lang)!
    return {
      lang,
      t: bundles[lang].messages,
      bundle: bundles[lang],
      pending: !entry.published,
      dir: entry.dir,
      setLang: (l) => {
        setLangState(l)
        try {
          sessionStorage.setItem(KEY, l)
        } catch {
          /* ignore */
        }
      },
    }
  }, [lang])
  // Tell the browser the page language and direction (screen readers, hyphenation, right-to-left Arabic).
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = value.dir
  }, [lang, value.dir])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useT() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useT must be used inside LanguageProvider')
  return ctx
}

export const useReferralText = () => useT().bundle.referral
export const useMyRequestsText = () => useT().bundle.myRequests
export const useGuideText = () => useT().bundle.guide
