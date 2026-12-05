import { en, type Content } from '../en'
import type { DeepPartial } from '../../i18n/merge'

/**
 * Compact shape of one language's translation of the long information pages. Lists are in the same
 * order as `en.ts` (a test checks every count), so ids, categories and links come from English and
 * a translator only supplies words. Anything left out falls back to English.
 */
export type Compact = {
  reviewNotice: string
  happening: {
    heading: string; intro: string; noRecord: string; findLabel: string; guideLink: string; onlineLink: string
    under18: { heading: string; body: string; reporting: string; find: string }
    groups: [title: string, examples: string[], options: string][]
  }
  onlineAbuse: {
    heading: string; intro: string; legend: string; neverAsk: string; legal: string; noSpecialist: string; findLabel: string
    topics: [title: string, steps: string[]][]
  }
  rights: { heading: string; body: string; meanwhile: string; find: string }
}

export function build(c: Compact): DeepPartial<Content> {
  return {
    reviewNotice: c.reviewNotice,
    happening: {
      ...c.happening,
      groups: en.happening.groups.map((g, i) => ({
        ...g,
        title: c.happening.groups[i]?.[0] ?? g.title,
        examples: c.happening.groups[i]?.[1] ?? g.examples,
        options: c.happening.groups[i]?.[2] ?? g.options,
      })),
    },
    onlineAbuse: {
      ...c.onlineAbuse,
      topics: en.onlineAbuse.topics.map((t, i) => ({ ...t, title: c.onlineAbuse.topics[i]?.[0] ?? t.title, steps: c.onlineAbuse.topics[i]?.[1] ?? t.steps })),
    },
    rights: c.rights,
  } as DeepPartial<Content>
}
