export type TopicId =
  | 'core-rights' | 'domestic-violence' | 'rape-sexual-assault' | 'sexual-harassment' | 'child-abuse'
  | 'child-marriage' | 'fgm-harmful-practices' | 'trafficking' | 'digital-abuse' | 'economic-abuse'

export type TopicText = {
  title: string
  short: string
  keywords: string
  glance: [string, string, string]
  myth: string
  fact: string
  law: string[]
  rights: string[]
  limits: string[]
  help: string
}

export type RightsText = {
  ui: {
    heading: string; intro: string; notAdvice: string; reviewStatus: string; draftTranslation: string
    searchLabel: string; searchPlaceholder: string; searchPrivate: string; clear: string
    noResults: string; showAll: string; learn: string; allTopics: string; notFault: string
    rights: string
    glance: string; mythOrFact: string; showMe: string; hide: string; myth: string; fact: string
    more: string; openAll: string; closeAll: string; law: string; limits: string; sources: string
    general: string; checkedText: string; checkedSummary: string; sourceNote: string
    next: string; nextIntro: string; ask: string; helpNow: string; danger: string; related: string
  }
  topics: Record<TopicId, TopicText>
}
