// Text the emergency page builds in code (the rest of the page is translated by matching its English
// text). English is the source. Kept separate from the React i18n so the static page stays small.
export type EmergencyUi = {
  call: (n: string) => string
  demoCall: string
  demoNote: string
  whoAnswers: (s: string) => string
  hours: (s: string) => string
  checked: (who: string, on: string, until: string) => string
  fictional: string
  updated: (d: string) => string
  loadFail: string
  kind: { osc: string; health_facility: string; police_unit: string; counselling: string; legal_aid: string; shelter: string }
}
export const enUi: EmergencyUi = {
  call: (n) => `Call ${n}`,
  demoCall: 'Call (demo button)',
  demoNote: 'DEMO: with a verified number this button would start the call. This fictional entry has no number, so nothing is dialled.',
  whoAnswers: (s) => `Who answers: ${s}`,
  hours: (s) => `Hours: ${s}`,
  checked: (who, on, until) => `Checked by ${who} on ${on}. Check valid until ${until}.`,
  fictional: 'FICTIONAL DEMO ENTRY. Not a real number or place.',
  updated: (d) => `List exported on ${d}.`,
  loadFail: 'The list of verified numbers could not be loaded. Use the general instructions on this page.',
  kind: { osc: 'Hospital One-Stop Centre', health_facility: 'Health facility', police_unit: 'Police unit', counselling: 'Counselling', legal_aid: 'Legal help', shelter: 'Safe shelter' },
}
import type { Features } from './features'
export type EmergencyLocale = { texts: string[]; features: Features; ui: EmergencyUi; draft: string; region: string }
