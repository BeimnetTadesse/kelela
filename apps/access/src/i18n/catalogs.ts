import { en as contentEn, type Content } from '../content/en'
import { amContent } from '../content/locales/am'
import { arContent } from '../content/locales/ar'
import { omContent } from '../content/locales/om'
import { tiContent } from '../content/locales/ti'
import { guideText } from '../content/guide'
import { myRequestsText } from '../content/myRequests'
import { referralText } from '../content/referral'
import { merge } from './merge'
import { am } from './locales/am'
import { ar } from './locales/ar'
import { om } from './locales/om'
import { ti } from './locales/ti'
import type { Locale } from './locales/types'
import { type Lang, type Messages, en } from './messages'

const CONTENT: Record<Lang, Locale['content']> = { en: undefined, am: amContent, om: omContent, ti: tiContent, ar: arContent }
const LOCALES: Record<Lang, Locale> = { en: {}, am, om, ti, ar }

export type Bundle = { messages: Messages; referral: typeof referralText; myRequests: typeof myRequestsText; guide: typeof guideText; content: Content }

// Built once per language. English is the base; a draft translation overlays what it has.
export const bundles: Record<Lang, Bundle> = Object.fromEntries(
  (Object.keys(LOCALES) as Lang[]).map((l) => [l, {
    messages: merge(en, LOCALES[l].messages),
    referral: merge(referralText, LOCALES[l].referral),
    myRequests: merge(myRequestsText, LOCALES[l].myRequests),
    guide: merge(guideText, LOCALES[l].guide),
    content: merge(contentEn, CONTENT[l]),
  }]),
) as Record<Lang, Bundle>
