import type { Lang } from '../i18n/messages'

// Get the app. Say only what the app really does. English and an Amharic DRAFT; other languages show English.
type Item = { title: string; text: string }
export type GetAppText = {
  intro: string; download: string; version: (v: string) => string; size: (mb: string) => string; android: string
  noFile: string; installHeading: string; install: string[]; needsServer: string
  shotsHeading: string; previous: string; next: string; shot: (i: number, n: number) => string
  shots: Record<'home' | 'help' | 'checkin' | 'settings' | 'hidden', string>
  aboutHeading: string; about: string
  nowHeading: string; now: Item[]
}

const en: GetAppText = {
  intro: 'The KELELA app appears on your phone as “Lumi”, with a game-like icon. Download it only if having it on your phone is safe for you.',
  download: 'Download App', version: (v) => `Version ${v}`, size: (mb) => `${mb} MB`, android: 'Android only. Prototype for testing.',
  noFile: 'The download is not available yet.',
  installHeading: 'Before you install',
  install: [
    'Your phone will ask you to allow installing from your browser, and may warn about an unknown app. This build is not from an app store.',
    'The download and the app can be seen in your browser history, downloads and app list.',
    'Someone who checks or controls your phone may find it. Do not install it if that could put you in danger.',
  ],
  needsServer: 'This download has no server yet: finding services, the guide chat and contact requests do not work in it. Get help now, the locked record, shake to lock and the check-in timer work on the phone.',
  shotsHeading: 'Screens from the app', previous: 'Previous screen', next: 'Next screen', shot: (i, n) => `Screen ${i} of ${n}`,
  shots: { home: 'Home', help: 'Get help now', checkin: 'Safety check-in', settings: 'Settings', hidden: 'The game screen shown after hiding' },
  aboutHeading: 'What the app gives you',
  about: 'Urgent help, information about your options, and private tools that stay on your phone.',
  nowHeading: 'In the app now',
  now: [
    { title: 'Shake to lock', text: 'Shake the phone, or tap the eye button, to hide the app behind a simple game. A PIN is optional. Tested with a simulated sensor, not yet on a real phone.' },
    { title: 'Encrypted evidence record', text: 'Keep photos, screenshots and voice recordings in a record that is encrypted and opens with your PIN. In the safety check-in you can select files, then send them yourself by email, or one at a time by picture message. What you send is no longer encrypted.' },
    { title: 'Safety check-in timer', text: 'It reminds you with game-like words and prepares a message to someone you trust. Nothing is sent unless you press send.' },
    { title: 'Discreet look', text: 'Named “Lumi” with a game-like icon, and a quick way out. Screens inside still say KELELA.' },
    { title: 'Quick access to support', text: 'Get help now is at the top of every screen, with call buttons and nearby police and hospitals. Not yet checked by KELELA.' },
  ],
}

const am: GetAppText = {
  intro: 'የኬለላ መተግበሪያ በስልክዎ ላይ «Lumi» ተብሎ በጨዋታ በሚመስል አዶ ይታያል። በስልክዎ መኖሩ ደህና ከሆነ ብቻ ያውርዱት።',
  download: 'መተግበሪያውን አውርድ', version: (v) => `ስሪት ${v}`, size: (mb) => `${mb} ሜባ`, android: 'ለAndroid ብቻ። ለሙከራ የተዘጋጀ።',
  noFile: 'ማውረዱ ገና አልተዘጋጀም።',
  installHeading: 'ከመጫንዎ በፊት',
  install: [
    'ስልክዎ ከአሳሽዎ እንዲጫን እንዲፈቅዱ ይጠይቃል፤ ስለማይታወቅ መተግበሪያም ሊያስጠነቅቅ ይችላል። ይህ ከመተግበሪያ መደብር አይደለም።',
    'ማውረዱና መተግበሪያው በአሳሽ ታሪክ፣ በወረዱ ፋይሎችና በመተግበሪያ ዝርዝር ውስጥ ሊታዩ ይችላሉ።',
    'ስልክዎን የሚፈትሽ ወይም የሚቆጣጠር ሰው ሊያገኘው ይችላል። ይህ አደጋ ላይ የሚጥልዎ ከሆነ አይጫኑት።',
  ],
  needsServer: 'ይህ ማውረድ ገና አገልጋይ የለውም፦ አገልግሎት መፈለግ፣ የመመሪያ ውይይትና የመገናኛ ጥያቄ አይሠሩም። አሁን እርዳታ ያግኙ፣ የተቆለፈ መዝገብ፣ በመነቅነቅ መቆለፍና የማረጋገጫ ሰዓት ቆጣሪ በስልኩ ላይ ይሠራሉ።',
  shotsHeading: 'የመተግበሪያው ማያ ገጾች', previous: 'ቀዳሚ ማያ', next: 'ቀጣይ ማያ', shot: (i, n) => `ማያ ${i} ከ ${n}`,
  shots: { home: 'መነሻ', help: 'አሁን እርዳታ ያግኙ', checkin: 'የደህንነት ማረጋገጫ', settings: 'ቅንብሮች', hidden: 'ከተደበቀ በኋላ የሚታየው የጨዋታ ማያ' },
  aboutHeading: 'መተግበሪያው የሚሰጥዎ',
  about: 'አስቸኳይ እርዳታ፣ ስለ አማራጮችዎ መረጃ፣ እና በስልክዎ ላይ የሚቀሩ የግል መሣሪያዎች።',
  nowHeading: 'አሁን በመተግበሪያው ውስጥ ያሉ',
  now: [
    { title: 'በመነቅነቅ መቆለፍ', text: 'ስልኩን ይነቅንቁ ወይም የዓይን ቁልፉን ይጫኑ፤ መተግበሪያው በቀላል ጨዋታ ይደበቃል። ፒን አማራጭ ነው። በእውነተኛ ስልክ ገና አልተሞከረም።' },
    { title: 'የተመሰጠረ የማስረጃ መዝገብ', text: 'ፎቶዎችን፣ የማያ ቅጂዎችንና የድምፅ ቅጂዎችን በተመሰጠረና በፒንዎ በሚከፈት መዝገብ ያስቀምጡ። በደህንነት ማረጋገጫ ፋይሎችን መምረጥ፣ ከዚያም ራስዎ በኢሜይል ወይም አንድ በአንድ በሥዕል መልእክት መላክ ይችላሉ። የላኩት ከዚህ በኋላ የተመሰጠረ አይደለም።' },
    { title: 'የደህንነት ማረጋገጫ ሰዓት ቆጣሪ', text: 'ጨዋታ በሚመስሉ ቃላት ያስታውሳል፤ ለሚያምኑት ሰው መልእክት ያዘጋጃል። ላክን ካልተጫኑ ምንም አይላክም።' },
    { title: 'ድብቅ ገጽታ', text: '«Lumi» ተብሎ በጨዋታ በሚመስል አዶ፤ ፈጣን መውጫም አለው። በውስጥ ያሉ ማያዎች ገና KELELA ይላሉ።' },
    { title: 'ወደ ድጋፍ ፈጣን መድረሻ', text: '«አሁን እርዳታ ያግኙ» በሁሉም ማያ አናት ላይ አለ፤ የመደወያ ቁልፎችና በአቅራቢያ ፖሊስና ሆስፒታል። ኬለላ ገና አላረጋገጣቸውም።' },
  ],
}

export const getAppText = (lang: Lang): { text: GetAppText; lang: Lang } => (lang === 'am' ? { text: am, lang } : { text: en, lang: 'en' })
