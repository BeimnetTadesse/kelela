import type { Content } from '../../content/en'
import type { guideText } from '../../content/guide'
import type { myRequestsText } from '../../content/myRequests'
import type { referralText } from '../../content/referral'
import type { DeepPartial } from '../merge'
import type { Messages } from '../messages'

/** One language's draft translation. Everything is optional: missing text falls back to English. */
export type Locale = {
  messages?: DeepPartial<Messages>
  referral?: DeepPartial<typeof referralText>
  myRequests?: DeepPartial<typeof myRequestsText>
  content?: DeepPartial<Content>
  guide?: DeepPartial<typeof guideText>
}
