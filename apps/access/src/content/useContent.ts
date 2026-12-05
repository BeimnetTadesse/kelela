import type { Content } from './en'
import { useT } from '../i18n/LanguageContext'

// The long information pages in the chosen language. Non-English text is a draft that has not been
// reviewed (decision D10); the language notice says so. Anything missing falls back to English.
export function useContent(): Content {
  return useT().bundle.content
}
