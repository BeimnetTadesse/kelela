import * as SecureStore from 'expo-secure-store'
import type { Lang } from '@web/i18n/messages'

export type Prefs = {
  theme: 'system' | 'light' | 'dark'
  contrast: boolean
  scale: 1 | 1.15 | 1.3
  bold: boolean
  reduceMotion: boolean
  autoRead: boolean
  speechRate: 0.75 | 1 | 1.25
  remember: boolean
  shakeLock: boolean
  shakeLevel: 'low' | 'medium' | 'high'
}
export const DEFAULTS: Prefs = { theme: 'system', contrast: false, scale: 1, bold: false, reduceMotion: false, autoRead: false, speechRate: 1, remember: false, shakeLock: true, shakeLevel: 'medium' }

// Nothing is written to the phone unless the person turns "remember" on. Turning it off removes what was saved.
const KEY = 'prefs'
export async function loadPrefs(): Promise<{ prefs: Prefs; lang: Lang } | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY)
    if (!raw) return null
    const saved = JSON.parse(raw)
    return { prefs: { ...DEFAULTS, ...saved.prefs }, lang: saved.lang ?? 'en' }
  } catch {
    return null
  }
}
export const savePrefs = (prefs: Prefs, lang: Lang) =>
  (prefs.remember ? SecureStore.setItemAsync(KEY, JSON.stringify({ prefs, lang })) : SecureStore.deleteItemAsync(KEY)).catch(() => undefined)
