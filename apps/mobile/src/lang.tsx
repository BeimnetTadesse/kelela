import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, useColorScheme } from 'react-native'
import { bundles, type Bundle } from '@web/i18n/catalogs'
import { LANGUAGES, type Lang, type Messages } from '@web/i18n/messages'
import { DEFAULTS, loadPrefs, savePrefs, type Prefs } from './prefs'
import { applyLook } from './theme'

// Language and display preferences share one context, so every screen redraws when either changes.
// Both are kept in memory only, unless the person turns on "remember my settings".
type Ctx = {
  lang: Lang; setLang: (l: Lang) => void; t: Messages; bundle: Bundle; rtl: boolean; draft: boolean
  prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void; dark: boolean; still: boolean
}
const C = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en')
  const [prefs, setAll] = useState<Prefs>(DEFAULTS)
  const [phoneStill, setPhoneStill] = useState(false)
  const loaded = useRef(false)
  const phone = useColorScheme()
  const dark = prefs.theme === 'system' ? phone === 'dark' : prefs.theme === 'dark'

  useEffect(() => {
    loadPrefs().then((saved) => {
      if (saved) { setAll(saved.prefs); setLang(saved.lang) }
      loaded.current = true
    })
    // The phone's own "remove animations" setting is respected too.
    AccessibilityInfo.isReduceMotionEnabled().then(setPhoneStill, () => undefined)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setPhoneStill)
    return () => sub.remove()
  }, [])
  useEffect(() => { if (loaded.current) savePrefs(prefs, lang) }, [prefs, lang])

  const value = useMemo<Ctx>(() => {
    applyLook({ dark, contrast: prefs.contrast, scale: prefs.scale, bold: prefs.bold })
    const entry = LANGUAGES.find((l) => l.code === lang)!
    return {
      lang, setLang, t: bundles[lang].messages, bundle: bundles[lang], rtl: entry.dir === 'rtl', draft: !entry.published,
      prefs, setPrefs: (p) => setAll((now) => ({ ...now, ...p })), dark, still: prefs.reduceMotion || phoneStill,
    }
  }, [lang, prefs, dark, phoneStill])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function useLang() {
  const v = useContext(C)
  if (!v) throw new Error('useLang must be used inside LangProvider')
  return v
}
