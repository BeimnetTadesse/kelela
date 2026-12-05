// "Know your rights": general legal information about Ethiopian law, as short awareness points.
//
// STATUS: DRAFT. Nothing here has been reviewed by a qualified Ethiopian legal professional, and the translations have
// not been checked by native speakers. The page says so on every screen. Do not change `reviewed` until a named lawyer
// has actually checked the text.
//
// This file holds what does not change with the language (sources, which point cites which source, links between
// topics). The words are in ./rightsText/<language>.ts and must keep the same number of points in the same order.
//  - `verified: 'text'`    : read in the primary text during drafting.
//  - `verified: 'summary'` : confirmed only from a summary; no penalties are quoted from it.
import { rightsEn } from './rightsText/en'
import { rightsAm } from './rightsText/am'
import { rightsOm } from './rightsText/om'
import { rightsTi } from './rightsText/ti'
import { rightsAr } from './rightsText/ar'
import type { Lang } from '../i18n/messages'
import type { RightsText, TopicId } from './rightsText/types'

export type { RightsText, TopicId } from './rightsText/types'
export const RIGHTS_TEXT: Record<Lang, RightsText> = { en: rightsEn, am: rightsAm, om: rightsOm, ti: rightsTi, ar: rightsAr }

export type SourceKind = 'primary' | 'institution' | 'secondary'

export type Source = {
  id: string
  title: string
  instrument: string // proclamation / treaty name and number
  year: string // year of adoption or publication
  kind: SourceKind
  url: string
  verified: 'text' | 'summary'
}

export const SOURCES: Source[] = [
  {
    id: 'const',
    title: 'Constitution of the Federal Democratic Republic of Ethiopia',
    instrument: 'Proclamation No. 1/1995',
    year: '1995 (in force 21 August 1995)',
    kind: 'primary',
    url: 'https://www.constituteproject.org/constitution/Ethiopia_1994',
    verified: 'text',
  },
  {
    id: 'cc',
    title: 'Criminal Code of the Federal Democratic Republic of Ethiopia',
    instrument: 'Proclamation No. 414/2004',
    year: '2004 (in force 9 May 2005)',
    kind: 'primary',
    url: 'https://www.wipo.int/wipolex/edocs/lexdocs/laws/en/et/et011en.pdf',
    verified: 'text',
  },
  {
    id: 'family',
    title: 'Revised Family Code',
    instrument: 'Proclamation No. 213/2000',
    year: '2000',
    kind: 'primary',
    url: 'https://faolex.fao.org/docs/pdf/eth208224.pdf',
    verified: 'summary',
  },
  {
    id: 'labour',
    title: 'Labour Proclamation',
    instrument: 'Proclamation No. 1156/2019',
    year: '2019',
    kind: 'primary',
    url: 'https://faolex.fao.org/es/documents/LEX-FAOC204430/labour-proclamation-no-1156-of-2019-eth-2019',
    verified: 'summary',
  },
  {
    id: 'wage',
    title: 'Sexual Harassment at Work – Ethiopia (WageIndicator Foundation)',
    instrument: 'Summary of Proclamation No. 1156/2019, Article 14',
    year: 'Page updated 27 March 2026',
    kind: 'secondary',
    url: 'https://wageindicator.org/en-et/work-in-ethiopia/labour-law/fair-treatment/sexual-harassment/',
    verified: 'text',
  },
  {
    id: 'traf',
    title: 'Prevention and Suppression of Trafficking in Persons and Smuggling of Migrants Proclamation',
    instrument: 'Proclamation No. 1178/2020',
    year: '2020',
    kind: 'primary',
    url: 'https://sherloc.unodc.org/cld/uploads/res/document/proclamation_no_11782020_prevention_and_suppression_of_trafficking_in_persons_and_smuggling_of_persons_proclamation_html/Proc.1178_Preven_supp._of_Traffic._in_person_Smuggling.pdf',
    verified: 'summary',
  },
  {
    id: 'computer',
    title: 'Computer Crime Proclamation',
    instrument: 'Proclamation No. 958/2016',
    year: '2016',
    kind: 'primary',
    url: 'https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=103967',
    verified: 'summary',
  },
]

export const SOURCE_BY_ID: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]))



export type ServiceCategory =
  | 'osc' | 'health_facility' | 'police_unit' | 'legal_aid' | 'counselling'
  | 'shelter' | 'child_protection' | 'anti_trafficking' | 'online_abuse'

// A point's sources and article number(s). The label shown under the point is built from these, so it is the same in
// every language.
export type Cite = { src: string[]; art: string }

export type Topic = {
  id: TopicId
  law: Cite[] // citation for each "what the law says" point, in order
  rights: Cite[] // citation for each "your rights" point
  limits: Cite[] // citation for each "limits" point
  myth: string[] // sources for the fact
  categories: ServiceCategory[]
  related: TopicId[]
}

export const META = { drafted: '2026-12-04', reviewed: false }

export const CITE_NAME: Record<string, string> = {
  const: 'Constitution', cc: 'Criminal Code 414/2004', family: 'Revised Family Code 213/2000',
  labour: 'Labour Proclamation 1156/2019', wage: 'WageIndicator summary', traf: 'Proclamation 1178/2020',
  computer: 'Computer Crime Proclamation 958/2016',
}

const c = (art: string, ...src: string[]): Cite => ({ art, src: src.length ? src : ['cc'] })
const k = (art: string) => c(art, 'const')
const none: Cite = { art: '', src: [] }

export const TOPICS: Topic[] = [
  { id: 'core-rights',
    law: [k('16, 24'), k('25, 26'), k('35, 37'), k('18'), k('13')], rights: [c('553'), k('36')], limits: [none, none], myth: ['const'],
    categories: ['legal_aid', 'counselling', 'osc'], related: ['domestic-violence', 'rape-sexual-assault', 'digital-abuse'] },
  { id: 'domestic-violence',
    law: [c('564'), c('555'), c('556, 560'), c('580, 582'), c('553'), c('556')], rights: [c('553'), c('554')], limits: [c('556, 560'), c('6, 7', 'family')], myth: ['cc'],
    categories: ['health_facility', 'counselling', 'shelter', 'legal_aid', 'police_unit'], related: ['core-rights', 'economic-abuse', 'rape-sexual-assault'] },
  { id: 'rape-sexual-assault',
    law: [c('620'), c('620'), c('622–625'), c('626, 627'), c('620'), c('628')], rights: [c('554'), c('620')], limits: [c('620'), c('620–625')], myth: ['cc'],
    categories: ['osc', 'health_facility', 'counselling', 'legal_aid', 'police_unit'], related: ['sexual-harassment', 'child-abuse', 'trafficking'] },
  { id: 'sexual-harassment',
    law: [c('625'), c('14', 'labour', 'wage'), c('14', 'wage'), c('615'), c('630'), c('14', 'wage')], rights: [c('14', 'wage'), k('24, 25')], limits: [c('615, 625'), c('14', 'wage')], myth: ['cc', 'wage'],
    categories: ['legal_aid', 'counselling'], related: ['rape-sexual-assault', 'digital-abuse', 'core-rights'] },
  { id: 'child-abuse',
    law: [k('36'), c('576'), c('626, 627'), c('661'), c('576'), c('626, 627')], rights: [k('36'), c('632')], limits: [c('576')], myth: ['const', 'cc'],
    categories: ['child_protection', 'osc', 'health_facility', 'legal_aid'], related: ['child-marriage', 'rape-sexual-assault', 'trafficking'] },
  { id: 'child-marriage',
    law: [c('34; 6', 'const', 'family'), c('7', 'family'), c('648'), c('587'), c('648'), c('587')], rights: [k('34'), c('587')], limits: [c('7', 'family')], myth: ['cc'],
    categories: ['child_protection', 'legal_aid', 'counselling', 'police_unit'], related: ['child-abuse', 'fgm-harmful-practices', 'core-rights'] },
  { id: 'fgm-harmful-practices',
    law: [k('35'), c('565'), c('566'), c('569'), c('567'), c('570')], rights: [k('16, 35'), c('568')], limits: [c('565')], myth: ['cc', 'const'],
    categories: ['health_facility', 'counselling', 'child_protection', 'legal_aid'], related: ['child-marriage', 'child-abuse', 'core-rights'] },
  { id: 'trafficking',
    law: [k('18'), c('597'), c('635'), c('', 'traf'), c('596'), c('598')], rights: [k('18'), c('', 'traf')], limits: [c('', 'cc', 'traf')], myth: ['cc'],
    categories: ['anti_trafficking', 'legal_aid', 'health_facility', 'shelter'], related: ['child-abuse', 'rape-sexual-assault', 'economic-abuse'] },
  { id: 'digital-abuse',
    law: [k('26'), c('606'), c('580, 581'), c('608, 613, 615'), c('', 'computer'), c('606'), c('582')], rights: [k('24'), c('610')], limits: [c('', 'cc', 'computer')], myth: ['const', 'cc'],
    categories: ['online_abuse', 'legal_aid', 'counselling'], related: ['sexual-harassment', 'core-rights', 'domestic-violence'] },
  { id: 'economic-abuse',
    law: [k('35'), c('658'), c('601–603'), k('35'), c('582')], rights: [k('37'), none], limits: [c('601–603, 658'), c('6, 7', 'family')], myth: ['const', 'cc'],
    categories: ['legal_aid', 'counselling', 'shelter'], related: ['domestic-violence', 'core-rights', 'trafficking'] },
]

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, Topic>

// Searches the words of the chosen language and the English words. Local only: nothing is sent anywhere.
export function searchTopics(query: string, lang: Lang): Topic[] {
  const words = query.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1)
  if (!words.length) return TOPICS
  return TOPICS.map((t) => {
    const texts = lang === 'en' ? [rightsEn.topics[t.id]] : [RIGHTS_TEXT[lang].topics[t.id], rightsEn.topics[t.id]]
    const title = texts.map((x) => x.title).join(' ').toLowerCase()
    const keys = `${texts.map((x) => x.keywords).join(' ')}`.toLowerCase()
    const body = texts.map((x) => [x.short, ...x.glance, x.myth, x.fact, ...x.law, ...x.rights, ...x.limits].join(' ')).join(' ').toLowerCase()
    const score = words.reduce((n, w) => n + (title.includes(w) ? 5 : 0) + (keys.includes(w) ? 4 : 0) + (body.includes(w) ? 1 : 0), 0)
    return { t, score }
  }).filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.t)
}
