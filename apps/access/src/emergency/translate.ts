import { EN } from './locales/en'
import { enFeatures, type Features } from './features'
import { enUi, type EmergencyLocale, type EmergencyUi } from './ui'

export const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

export type EmergencyLang = 'en' | 'am' | 'om' | 'ti' | 'ar'
export const RTL: EmergencyLang[] = ['ar']
const loaders: Record<Exclude<EmergencyLang, 'en'>, () => Promise<{ default: { texts: string[]; features: Features; ui: EmergencyUi; draft: string; region: string } }>> = {
  am: () => import('./locales/am'),
  om: () => import('./locales/om'),
  ti: () => import('./locales/ti'),
  ar: () => import('./locales/ar'),
}

export type Loaded = { dict: Map<string, string>; ui: EmergencyUi; features: Features; draft: string; region: string }

export async function loadLocale(lang: string): Promise<Loaded | null> {
  if (!(lang in loaders)) return null
  const mod = (await loaders[lang as keyof typeof loaders]()).default
  const dict = new Map<string, string>()
  EN.forEach((en, i) => {
    const t = mod.texts[i]
    if (t) dict.set(norm(en), t)
  })
  return { dict, ui: mod.ui, features: { ...enFeatures, ...mod.features }, draft: mod.draft, region: mod.region }
}

/** Replace the page's fixed text with the chosen language; anything without a translation stays English. */
export function translatePage(root: HTMLElement, loaded: Loaded) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text)
  for (const node of nodes) {
    const key = norm(node.nodeValue ?? '')
    if (!key) continue
    const t = loaded.dict.get(key)
    if (t) node.nodeValue = t
  }
  const nav = root.querySelector('nav[aria-label]')
  if (nav) nav.setAttribute('aria-label', loaded.region)
}

export type { EmergencyLocale }
export { enUi }
