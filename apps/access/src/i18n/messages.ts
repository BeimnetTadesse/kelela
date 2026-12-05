// All user-facing text lives here (NFR-12: externalised). English is the source language.
// am / om / ti have NO published text yet: SRS FR-01/NFR-12 and product decision D10 say
// they are shown to survivors only after native-speaker + GBV-practitioner review.
// Until then the UI falls back to English and says so.

export type Lang = 'en' | 'am' | 'om' | 'ti' | 'ar'

// `published: false` means a DRAFT translation: it works, but it is clearly labelled as not yet
// reviewed by a native speaker and a GBV practitioner (decision D10). Reviewed guide cards stay
// English-only until those reviews exist.
export const LANGUAGES: { code: Lang; name: string; published: boolean; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', name: 'English', published: true, dir: 'ltr' },
  { code: 'am', name: 'አማርኛ', published: false, dir: 'ltr' },
  { code: 'om', name: 'Afaan Oromoo', published: false, dir: 'ltr' },
  { code: 'ti', name: 'ትግርኛ', published: false, dir: 'ltr' },
  { code: 'ar', name: 'العربية', published: false, dir: 'rtl' },
]

export const en = {
  brand: 'KELELA',
  tagline: 'Information and support options, on your terms.',
  skip: 'Skip to main content',
  demoBanner: 'Prototype with sample information. Not a real service. Nobody will read what you enter here.',
  getHelp: 'Get help now',
  quickExit: 'Leave this page quickly',
  quickExitHint: 'Or press Esc twice',
  language: 'Language',
  languagePending:
    'This language is a draft translation. A native speaker and a GBV practitioner have not reviewed it yet, so some words may be wrong. Guide cards and the details of each service are in English only for now.',
  draftTag: 'draft translation',
  menu: 'Menu',
  navLabel: 'Main',
  nav: {
    home: 'Home',
    whatsHappening: "What's happening?",
    findServices: 'Find services',
    guide: "Talk to the KELELA Guide",
    onlineAbuse: 'Online abuse',
    rights: 'Know your rights',
  },
  home: {
    heading: 'You decide what happens next.',
    intro:
      'KELELA helps you understand your options and find services. You do not need to tell anyone anything, create an account, or report to anyone.',
    startHappening: "What's happening?",
    startHappeningText: 'Read examples in plain language and see what support exists.',
    startServices: 'Find services',
    startServicesText: 'Browse services with the date each was last checked.',
    startGuide: "Talk to the KELELA Guide",
    startGuideText: 'Ask a short question. Answers come from approved documents.',
    privacyHeading: 'About your privacy',
    privacyBody:
      'KELELA does not ask for your name, location or ID to read information. Pressing Leave this page quickly takes you to another website (Pinterest) and clears what KELELA keeps in this browser tab. It cannot erase your browser history, screenshots, or records kept by your network or phone company. If someone else can see your device, use a private window or a device they cannot check.',
    onlineText: 'Threats, shared images, blackmail, fake accounts and spying on your phone.',
    rightsText: 'General public information, not legal advice.',
    myRequestsTitle: 'My requests',
    myRequestsText: 'See where a request stands, or withdraw it.',
    reassure: ['No account needed', 'You choose what is shared', 'Nothing is sent without your clear yes'] as string[],
    limitsHeading: 'What KELELA does not do',
    limitsBody:
      'KELELA does not watch, track, send help to, or contact anyone for you. If you are in danger, use Get help now.',
  },
  placeholder: {
    notBuilt: 'This part of the prototype is not built yet.',
    back: 'Back to home',
  },
  notFound: 'That page does not exist.',
  services: {
    heading: 'Find services',
    intro: 'Browse services that a named person has checked. Each entry shows who checked it and when.',
    honestNote:
      'A listing does not mean a service is near you, or that it will accept you. You can always go or call directly: a request is optional.',
    searchLabel: 'Search by word',
    searchHint: 'Please do not type names or phone numbers.',
    searchButton: 'Search',
    needLabel: 'What kind of help?',
    allNeeds: 'All kinds',
    regionLabel: 'Region (optional)',
    allRegions: 'Any region',
    languageLabel: 'Language',
    anyLanguage: 'Any language',
    clear: 'Clear filters',
    loading: 'Loading services…',
    error:
      'Services could not be loaded right now. You can still use Get help now, which does not need this page to work.',
    retry: 'Try again',
    empty:
      'No checked service matches these choices. Try fewer filters. Listings with a region only appear where they say they work, and nothing is shown for places we have not checked.',
    count: (n: number) => (n === 1 ? '1 service' : `${n} services`),
    sample: 'Sample entry. Not a real service.',
    checkedBy: (who: string, date: string, until: string) => `Checked by ${who} on ${date}. Check valid until ${until}.`,
    nationwide: 'Listed as working in every region. That does not mean an office is near you.',
    regionsLabel: 'Works in',
    languagesLabel: 'Languages',
    accessLabel: 'How to go',
    costLabel: 'Cost',
    hoursLabel: 'Hours',
    hoursUnknown: 'Not confirmed',
    offersLabel: 'What it offers',
    servesLabel: 'Who it is for',
    accessibilityLabel: 'Accessibility',
    safeContactLabel: 'Safe ways this service can contact you',
    areaLabel: 'Area',
    reachHeading: 'How to reach them directly',
    reachNote: 'You do not need to use KELELA to contact this service.',
    sourceLabel: 'Source',
    back: 'Back to all services',
    notFound: 'This service is not listed. It may have been paused or its check may have expired.',
    verifiedHeading: 'Who checked this entry',
    requestHeading: 'Ask this service to contact you',
    requestIntro: 'You choose what to share and review it before anything is sent. This is simulated in the prototype: no real service receives it.',
    requestButton: 'Ask this service to contact me',
    requestNotForChildren:
      'This prototype does not send requests to child-protection services. Please use the direct contact details above, or ask a hospital One-Stop Centre to connect you.',
    more: 'See details',
  },
  categories: {
    osc: 'Hospital One-Stop Centre. Walk in.',
    health_facility: 'Health facility. Fees may apply.',
    police_unit: 'Police unit for women and children.',
    legal_aid: 'Free legal advice.',
    counselling: 'Counselling.',
    shelter: 'Safe housing. Call to arrange. (no address)',
    child_protection: 'Help for children and young people.',
    disability_support: 'Accessible support.',
    anti_trafficking: 'Help with trafficking or exploitation.',
    online_abuse: 'Online abuse help.',
  } as Record<string, string>,
  access: {
    walk_in: 'Walk in',
    appointment: 'By appointment',
    walk_in_or_appointment: 'Walk in or by appointment',
  } as Record<string, string>,
  safeContact: { phone_call: 'Phone call', sms: 'Text message', in_person: 'In person only' } as Record<string, string>,
  languageNames: { en: 'English', am: 'አማርኛ', om: 'Afaan Oromoo', ti: 'ትግርኛ', ar: 'العربية' } as Record<string, string>,
}

export type Messages = typeof en
