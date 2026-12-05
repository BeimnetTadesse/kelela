import rules from './emergencyRules.json'

// Same phrase list the backend uses (one shared JSON file). Checked in the browser BEFORE
// anything is sent, so an emergency message never has to travel to a server to be recognised.
const patterns = Object.values(rules.phrases as Record<string, string[]>)
  .flat()
  .map((p) => new RegExp('(?<!\\w)' + p.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\w)'))

export function normalise(text: string): string {
  return text.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
}

export function isEmergencyText(text: string): boolean {
  const t = normalise(text)
  return patterns.some((p) => p.test(t))
}
