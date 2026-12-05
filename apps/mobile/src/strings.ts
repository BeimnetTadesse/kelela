import type { Lang } from '@web/i18n/messages'

// Words used only by the mobile app. Tab names have draft translations in all five languages.
// The evidence record's safety wording is in English with an Amharic DRAFT; om/ti/ar show English until translated.
// Nothing here has been reviewed by a native speaker or a GBV practitioner.
type Mobile = { services: string; guide: string; record: string; more: string; vaultTitle: string; vaultRow: string; privacy: string }

const en: Mobile = {
  services: 'Services', guide: 'Guide', record: 'Record', more: 'More',
  vaultTitle: 'Locked record', vaultRow: 'Keep screenshots and notes locked with a PIN on this phone.',
  privacy:
    'No account, name or ID is needed. Questions you ask the guide, typed or spoken, are sent to the KELELA server and the AI service it uses; KELELA does not save them. Your location is asked only if you tap Find near me, is used on this phone and is not sent. The locked record stays on this phone. Leaving quickly locks it, clears the screen and opens Pinterest; it cannot erase your phone history, recent apps or records kept by your network.',
}

// The website's privacy note talks about reloading the page and the address bar, which do not apply to the app.
export const guideIntro = (lang: Lang) =>
  lang === 'am'
    ? { hello: 'ሰላም። ጥያቄዎን ይጻፉ ወይም ይናገሩ።', privacy: 'መልእክቶቹ እስኪያጠፏቸው ወይም በፍጥነት እስኪወጡ ድረስ በዚህ ማያ ላይ ይቆያሉ። በስልኩ ላይ አይቀመጡም። ከተናገሩ፣ ቀረጻው ወደ ጽሑፍ ለመቀየር ወደ KELELA አገልጋይና የAI አገልግሎቱ ይላካል፤ KELELA አያስቀምጠውም። መመሪያው የአደጋ ጊዜ አገልግሎት አይደለም።' }
    : { hello: 'Hello. Type or speak a question.', privacy: 'Messages stay on this screen until you clear them or leave quickly. They are not saved on the phone. If you speak, the recording is sent to the KELELA server and its AI service to be turned into words; KELELA does not keep it. The guide is not an emergency service.' }

export const MOBILE: Record<Lang, Mobile> = {
  en,
  am: {
    services: 'አገልግሎቶች', guide: 'መመሪያ', record: 'መዝገብ', more: 'ተጨማሪ',
    vaultTitle: 'የተቆለፈ መዝገብ', vaultRow: 'ቅጽበታዊ ገጽ እይታዎችንና ማስታወሻዎችን በዚህ ስልክ ላይ በሚስጥር ቁጥር ቆልፈው ያስቀምጡ።',
    privacy:
      'መለያ፣ ስም ወይም መታወቂያ አያስፈልግም። ለመመሪያው በጽሑፍ ወይም በድምጽ የሚጠይቁት ጥያቄ ወደ KELELA አገልጋይና ወደሚጠቀምበት የAI አገልግሎት ይላካል፤ KELELA አያስቀምጠውም። መገኛዎ የሚጠየቀው «በአቅራቢያዬ ፈልግ» ሲጫኑ ብቻ ነው፤ በዚህ ስልክ ላይ ይጠቅማል፤ አይላክም። የተቆለፈው መዝገብ በዚህ ስልክ ላይ ይቀራል። በፍጥነት መውጣት መዝገቡን ይቆልፋል፣ ማያውን ያጸዳል፣ Pinterest ይከፍታል፤ የስልክዎን ታሪክ፣ የቅርብ መተግበሪያዎችን ወይም የኔትወርክ መዝገቦችን ማጥፋት አይችልም።',
  },
  om: { ...en, services: 'Tajaajiloota', guide: 'Qajeelcha', record: 'Galmee', more: 'Dabalata' },
  ti: { ...en, services: 'ኣገልግሎታት', guide: 'መምርሒ', record: 'መዝገብ', more: 'ተወሳኺ' },
  ar: { ...en, services: 'الخدمات', guide: 'المرشد', record: 'السجل', more: 'المزيد' },
}

const vaultEn = {
  intro: 'Screenshots, photos, recordings and notes, encrypted and kept only on this phone. Nothing is sent to KELELA.',
  warnHeading: 'Before you start, think about safety',
  warnings: [
    'If someone checks or controls this phone, keeping records here may put you in danger. Do this only if it is safe.',
    'Adding a screenshot does not remove the original from your gallery or cloud backup. Delete it there yourself if that is safe.',
    'If you forget the PIN there is no way to get the record back.',
    'Removing the app, clearing its data or losing the phone also loses the record. You can export copies of chosen items; those copies are not locked.',
    'This record can help you remember what happened. KELELA cannot promise that police or a court will accept it.',
  ],
  understand: 'I understand and it is safe now',
  newPin: 'Choose a 6-digit PIN', repeatPin: 'Type the PIN again', createPin: 'Create locked record',
  pinNote: 'Do not use your phone unlock code or a date someone may guess.',
  pinShort: 'Use exactly 6 digits.', pinWeak: 'That PIN is too easy to guess.', pinMismatch: 'The two PINs are not the same.',
  enterPin: 'Enter your PIN', unlock: 'Unlock', wrongPin: 'Wrong PIN.',
  wait: (sec: number) => `Too many wrong tries. Wait ${sec} seconds.`,
  lock: 'Lock now', addScreenshot: 'Add screenshot', addNote: 'Write a note', save: 'Save', cancel: 'Cancel',
  when: 'Date and time', where: 'App or website', who: 'Their account name or link', what: 'What happened',
  empty: 'Nothing saved yet.', added: (d: string) => `Added ${d}`, view: 'View picture', close: 'Close', remove: 'Delete',
  removeAsk: 'Delete this entry? It cannot be undone.',
  erase: 'Erase everything', eraseAsk: 'Erase every saved picture and note, and the PIN? This cannot be undone.',
  forgot: 'Forgot the PIN? You can only erase the record and start again.',
  failed: 'That did not work. Nothing was sent anywhere.', tooBig: 'This picture is too large (over 10 MB).',
  originalKept: 'Saved here. The original is still in your gallery.',
  addedAt: (d: string) => `Added to this record: ${d}`,
  fingerprint: 'File fingerprint (SHA-256)', checkFile: 'Check this file',
  fingerprintNote: 'The fingerprint helps show whether the saved copy has changed since you added it. It does not prove the picture is genuine or when it was made, and police or a court may not accept it.',
  integrity: {
    same: 'Unchanged: the saved copy matches its fingerprint.', changed: 'Changed: the saved copy does not match its fingerprint.',
    unreadable: 'The saved copy cannot be read. It is missing or damaged.', none: 'No fingerprint was kept for this file.',
  },
}
export type VaultText = typeof vaultEn

const vaultAm: VaultText = {
  intro: 'ቅጽበታዊ ገጽ እይታዎች፣ ፎቶዎች፣ የድምጽ ቅጂዎችና ማስታወሻዎች ተመስጥረው በዚህ ስልክ ላይ ብቻ ይቀመጣሉ። ወደ KELELA ምንም አይላክም።',
  warnHeading: 'ከመጀመርዎ በፊት ስለ ደህንነት ያስቡ',
  warnings: [
    'ይህን ስልክ የሚፈትሽ ወይም የሚቆጣጠር ሰው ካለ እዚህ መዝገብ መያዝ አደጋ ላይ ሊጥልዎ ይችላል። አስተማማኝ ከሆነ ብቻ ያድርጉት።',
    'ቅጽበታዊ ገጽ እይታ ማከል ዋናውን ከማዕከለ-ስዕላትዎ ወይም ከደመና ምትኬ አያጠፋም። አስተማማኝ ከሆነ እራስዎ ያጥፉት።',
    'የሚስጥር ቁጥሩን ከረሱ መዝገቡን መልሶ ማግኘት አይቻልም።',
    'መተግበሪያውን ማስወገድ፣ ውሂቡን ማጽዳት ወይም ስልኩን ማጣት መዝገቡንም ያጠፋል። የመረጧቸውን ቅጂዎች ወደ ውጭ ማውጣት ይችላሉ፤ እነዚያ ቅጂዎች የተቆለፉ አይደሉም።',
    'ይህ መዝገብ የተፈጠረውን ለማስታወስ ይረዳል። ፖሊስ ወይም ፍርድ ቤት እንደሚቀበለው KELELA ቃል መግባት አይችልም።',
  ],
  understand: 'ተረድቻለሁ፤ አሁን አስተማማኝ ነው',
  newPin: '6 አሃዝ የሚስጥር ቁጥር ይምረጡ', repeatPin: 'ቁጥሩን እንደገና ይጻፉ', createPin: 'የተቆለፈ መዝገብ ፍጠር',
  pinNote: 'የስልክዎን መክፈቻ ቁጥር ወይም ሰው ሊገምተው የሚችል ቀን አይጠቀሙ።',
  pinShort: 'በትክክል 6 አሃዝ ይጠቀሙ።', pinWeak: 'ይህ ቁጥር በቀላሉ ይገመታል።', pinMismatch: 'ሁለቱ ቁጥሮች አይመሳሰሉም።',
  enterPin: 'የሚስጥር ቁጥርዎን ያስገቡ', unlock: 'ክፈት', wrongPin: 'የተሳሳተ ቁጥር።',
  wait: (sec: number) => `ብዙ የተሳሳቱ ሙከራዎች። ${sec} ሰከንድ ይጠብቁ።`,
  lock: 'አሁን ቆልፍ', addScreenshot: 'ቅጽበታዊ ገጽ እይታ አክል', addNote: 'ማስታወሻ ጻፍ', save: 'አስቀምጥ', cancel: 'ተው',
  when: 'ቀንና ሰዓት', where: 'መተግበሪያ ወይም ድረ ገጽ', who: 'የእነሱ መለያ ስም ወይም አገናኝ', what: 'ምን ተፈጠረ',
  empty: 'እስካሁን ምንም አልተቀመጠም።', added: (d: string) => `የተጨመረው ${d}`, view: 'ሥዕሉን እይ', close: 'ዝጋ', remove: 'አጥፋ',
  removeAsk: 'ይህ ይጥፋ? መመለስ አይቻልም።',
  erase: 'ሁሉንም አጥፋ', eraseAsk: 'የተቀመጡ ሥዕሎች፣ ማስታወሻዎችና የሚስጥር ቁጥሩ ሁሉ ይጥፉ? መመለስ አይቻልም።',
  forgot: 'ቁጥሩን ረሱ? መዝገቡን አጥፍተው እንደገና መጀመር ብቻ ይችላሉ።',
  failed: 'አልተሳካም። ወደ የትም ምንም አልተላከም።', tooBig: 'ይህ ሥዕል በጣም ትልቅ ነው (ከ10 ሜባ በላይ)።',
  originalKept: 'እዚህ ተቀምጧል። ዋናው አሁንም በማዕከለ-ስዕላትዎ ውስጥ አለ።',
  addedAt: (d: string) => `ወደ መዝገቡ የተጨመረው፦ ${d}`,
  fingerprint: 'የፋይል አሻራ (SHA-256)', checkFile: 'ይህን ፋይል አረጋግጥ',
  fingerprintNote: 'አሻራው የተቀመጠው ቅጂ ካከሉት በኋላ ተቀይሮ እንደሆነ ለማሳየት ይረዳል። ሥዕሉ እውነተኛ መሆኑን ወይም መቼ እንደተነሳ አያረጋግጥም፤ ፖሊስ ወይም ፍርድ ቤትም ላይቀበለው ይችላል።',
  integrity: {
    same: 'አልተቀየረም፦ የተቀመጠው ቅጂ ከአሻራው ጋር ይመሳሰላል።', changed: 'ተቀይሯል፦ የተቀመጠው ቅጂ ከአሻራው ጋር አይመሳሰልም።',
    unreadable: 'የተቀመጠው ቅጂ ሊነበብ አይችልም። ጠፍቷል ወይም ተበላሽቷል።', none: 'ለዚህ ፋይል አሻራ አልተቀመጠም።',
  },
}
export const vaultText = (lang: Lang): VaultText => (lang === 'am' ? vaultAm : vaultEn)

// Settings page. The Amharic is a DRAFT; Oromo, Tigrinya and Arabic show English until translated.
const settingsEn = {
  title: 'Settings', row: 'Language, text size, screen reader, voice and privacy', language: 'Language',
  appearance: 'Appearance', theme: { system: 'Same as phone', light: 'Light', dark: 'Dark' }, contrast: 'High contrast',
  reading: 'Reading', textSize: 'Text size', sizes: { normal: 'Normal', large: 'Large', larger: 'Extra large' }, bold: 'Bold text', motion: 'Reduce motion',
  reader: 'Screen reader', readerOn: 'A screen reader is on.', readerOff: 'No screen reader is on.',
  readerHelp: 'For blind and low-vision use, Android has TalkBack, which reads the screen aloud. An app cannot turn it on for you. Open the phone settings below, then choose TalkBack. If TalkBack speaks, remember that people nearby can hear it: use earphones.',
  readerOpen: 'Open phone accessibility settings',
  voice: 'Guide voice', autoRead: 'Read answers aloud automatically', autoReadNote: 'People nearby can hear this. Leave it off if you use TalkBack.',
  speed: 'Reading speed', speeds: { slow: 'Slow', normal: 'Normal', fast: 'Fast' }, test: 'Test the voice', sample: 'This is how answers will sound.',
  privacy: 'Privacy and safety', permissions: 'Location and microphone permissions', permissionsNote: 'Opens the phone settings for this app.',
  clearChat: 'Clear the guide chat', cleared: 'The chat is cleared.', record: 'Locked record', recordNote: 'Lock or erase it on its own page.',
  remember: 'Remember my settings', rememberNote: 'Off: settings are forgotten when the app closes. On: language and display choices are saved on this phone.',
  reset: 'Reset to the usual settings', about: 'About',
}
const settingsAm: typeof settingsEn = {
  title: 'ቅንብሮች', row: 'ቋንቋ፣ የፊደል መጠን፣ ማያ አንባቢ፣ ድምጽ እና ግላዊነት', language: 'ቋንቋ',
  appearance: 'ገጽታ', theme: { system: 'እንደ ስልኩ', light: 'ብሩህ', dark: 'ጨለማ' }, contrast: 'ከፍተኛ ንፅፅር',
  reading: 'ማንበብ', textSize: 'የፊደል መጠን', sizes: { normal: 'መደበኛ', large: 'ትልቅ', larger: 'በጣም ትልቅ' }, bold: 'ደማቅ ፊደል', motion: 'እንቅስቃሴ ቀንስ',
  reader: 'ማያ አንባቢ', readerOn: 'ማያ አንባቢ በርቷል።', readerOff: 'ማያ አንባቢ አልበራም።',
  readerHelp: 'ለማየት ለሚቸገሩ፣ አንድሮይድ ማያውን ጮክ ብሎ የሚያነብ TalkBack አለው። መተግበሪያ ሊያበራው አይችልም። ከታች የስልኩን ቅንብር ከፍተው TalkBack ይምረጡ። TalkBack ሲናገር በአቅራቢያ ያሉ ሊሰሙ ይችላሉ፤ ጆሮ ማዳመጫ ይጠቀሙ።',
  readerOpen: 'የስልኩን የተደራሽነት ቅንብር ክፈት',
  voice: 'የመመሪያው ድምጽ', autoRead: 'መልሶችን በራስ-ሰር ጮክ ብሎ አንብብ', autoReadNote: 'በአቅራቢያ ያሉ ሊሰሙ ይችላሉ። TalkBack ከተጠቀሙ አያብሩ።',
  speed: 'የንባብ ፍጥነት', speeds: { slow: 'ቀስ', normal: 'መደበኛ', fast: 'ፈጣን' }, test: 'ድምጹን ሞክር', sample: 'መልሶች እንዲህ ይሰማሉ።',
  privacy: 'ግላዊነት እና ደህንነት', permissions: 'የመገኛና የማይክሮፎን ፈቃዶች', permissionsNote: 'የዚህን መተግበሪያ የስልክ ቅንብር ይከፍታል።',
  clearChat: 'የመመሪያውን ውይይት አጽዳ', cleared: 'ውይይቱ ጸድቷል።', record: 'የተቆለፈ መዝገብ', recordNote: 'በራሱ ገጽ ይቆልፉ ወይም ያጥፉ።',
  remember: 'ቅንብሮቼን አስታውስ', rememberNote: 'ሲጠፋ፦ መተግበሪያው ሲዘጋ ይረሳሉ። ሲበራ፦ የቋንቋና የገጽታ ምርጫ በዚህ ስልክ ይቀመጣል።',
  reset: 'ወደ መደበኛ ቅንብር መልስ', about: 'ስለ',
}
export const settingsText = (lang: Lang) => (lang === 'am' ? settingsAm : settingsEn)

// About page. The English was checked against what the app does; the Amharic is a DRAFT. Oromo, Tigrinya and Arabic use
// the website's draft translations where they fit, and English for the rest.
const aboutEn = {
  can: 'What you can do here', not: 'What KELELA does not do', know: 'Please know',
  near: { title: 'Get help now', text: 'Call police or an ambulance, talk to a person, or find places near you.' },
  online: 'Threats, shared images, blackmail, fake accounts and spying: what you can do.',
  guide: 'Type or speak a short question. Answers can be wrong.',
  notes: [
    'This is a prototype. It is not yet a real service.',
    'Phone numbers and places come from public listings. KELELA has not phone-checked them.',
    'Entries marked as samples in Find services are not real services.',
    'The legal information has not been reviewed by a qualified Ethiopian lawyer.',
    'The guide can make mistakes. It is not a doctor, lawyer or counsellor.',
    'Translations are drafts and have not been checked by native speakers.',
  ],
  settings: 'Text size, screen reader and other settings',
}
const aboutAm: typeof aboutEn = {
  can: 'እዚህ ማድረግ የሚችሉት', not: 'KELELA የማያደርገው', know: 'እባክዎ ይወቁ',
  near: { title: 'አሁን እርዳታ ያግኙ', text: 'ፖሊስ ወይም አምቡላንስ ይደውሉ፣ ከሰው ጋር ይነጋገሩ ወይም በአቅራቢያዎ ያሉ ቦታዎችን ያግኙ።' },
  online: 'ዛቻ፣ የተሰራጩ ምስሎች፣ ማስፈራራት፣ ሐሰተኛ መለያዎችና ስለላ፦ ምን ማድረግ ይችላሉ።',
  guide: 'አጭር ጥያቄ ይጻፉ ወይም ይናገሩ። መልሶች ሊሳሳቱ ይችላሉ።',
  notes: [
    'ይህ የሙከራ ስሪት ነው። ገና እውነተኛ አገልግሎት አይደለም።',
    'ስልክ ቁጥሮቹና ቦታዎቹ ከሕዝብ ዝርዝሮች የተገኙ ናቸው። KELELA በስልክ አላረጋገጣቸውም።',
    'በአገልግሎቶች ፈልግ ውስጥ ናሙና ተብለው የተመለከቱት እውነተኛ አገልግሎቶች አይደሉም።',
    'የሕግ መረጃው ብቁ በሆነ የኢትዮጵያ የሕግ ባለሙያ አልተገመገመም።',
    'መመሪያው ሊሳሳት ይችላል። ሐኪም፣ ጠበቃ ወይም አማካሪ አይደለም።',
    'ትርጉሞቹ ረቂቅ ናቸው፤ በቋንቋው ተወላጆች አልተረጋገጡም።',
  ],
  settings: 'የፊደል መጠን፣ ማያ አንባቢ እና ሌሎች ቅንብሮች',
}
export const aboutText = (lang: Lang) => (lang === 'am' ? aboutAm : aboutEn)

// The website's wording about the browser and "this site" does not fit the app. English and Amharic (DRAFT) are
// replaced here; om/ti/ar keep the website's translations until they are rewritten.
export const requestText = (lang: Lang) =>
  lang === 'en'
    ? {
        intro: 'You see only requests made since you opened the app. If the app is closed, or you use Leave quickly, this list is no longer connected to you and you cannot withdraw from here.',
        notSharedLast: 'What you read or asked in this app',
        refresh: 'Check again',
      }
    : lang === 'am'
      ? {
          intro: 'መተግበሪያውን ከከፈቱ በኋላ የላኳቸውን ጥያቄዎች ብቻ ያያሉ። መተግበሪያው ከተዘጋ ወይም በፍጥነት ከወጡ ይህ ዝርዝር ከእርስዎ ጋር አይገናኝም፤ ከዚህ ማንሳትም አይችሉም።',
          notSharedLast: 'በዚህ መተግበሪያ ያነበቡት ወይም የጠየቁት',
          refresh: 'እንደገና ይመልከቱ',
        }
      : null

// Shake to lock. The Amharic is a DRAFT; om/ti/ar show English until translated.
const lockEn = {
  hide: 'Hide now',
  title: 'Shake to lock',
  on: 'Shake the phone to hide Lumi',
  onNote: 'A firm shake, back and forth twice, shows a plain game screen at once. It works only while the app is open.',
  sensitivity: 'How hard to shake',
  levels: { low: 'Hard shake', medium: 'Medium shake', high: 'Light shake' },
  how: 'To come back: press and hold the picture at the top of the game screen. The eye button at the top of every screen hides the app without shaking.',
  limits: 'Hiding does not erase browser history, notifications, screenshots or other traces on the phone.',
  noPin: 'No PIN yet: anyone who knows to hold the picture can open the app. Set a PIN to stop this.',
  hasPin: 'A PIN is needed to open the app again.',
  pinWarn: 'The PIN is saved on this phone. If you forget it, you must remove the app or clear its data, and the locked record is lost.',
  newPin: 'New 6-digit PIN', repeat: 'Type it again', current: 'Current PIN',
  set: 'Set PIN', remove: 'Remove PIN', saved: 'PIN saved.', removed: 'PIN removed.',
  short: 'Use exactly 6 digits.', weak: 'That PIN is too easy to guess.', mismatch: 'The two PINs are not the same.', wrong: 'Wrong PIN.',
  wait: (sec: number) => `Too many wrong tries. Wait ${sec} seconds.`,
  failed: 'That did not work.',
}
const lockAm: typeof lockEn = {
  hide: 'አሁን ደብቅ',
  title: 'በመነቅነቅ ቆልፍ',
  on: 'Lumiን ለመደበቅ ስልኩን ነቅንቅ',
  onNote: 'ሁለት ጊዜ ወዲያና ወዲህ አጥብቆ መነቅነቅ ወዲያውኑ ተራ የጨዋታ ማያ ያሳያል። መተግበሪያው ክፍት ሲሆን ብቻ ይሠራል።',
  sensitivity: 'የመነቅነቅ ጥንካሬ',
  levels: { low: 'ጠንካራ', medium: 'መካከለኛ', high: 'ቀላል' },
  how: 'ለመመለስ፦ በጨዋታው ማያ ላይኛው ያለውን ሥዕል ተጭነው ይያዙ። በእያንዳንዱ ማያ ላይ ያለው የዓይን አዝራር ሳይነቀንቁ ይደብቃል።',
  limits: 'መደበቅ የአሳሽ ታሪክን፣ ማሳወቂያዎችን፣ ቅጽበታዊ ገጽ እይታዎችን ወይም በስልኩ ላይ ያሉ ሌሎች ምልክቶችን አያጠፋም።',
  noPin: 'ገና የሚስጥር ቁጥር የለም፦ ሥዕሉን መያዝ የሚያውቅ ማንኛውም ሰው መክፈት ይችላል። ይህን ለመከላከል ቁጥር ያስቀምጡ።',
  hasPin: 'መተግበሪያውን እንደገና ለመክፈት የሚስጥር ቁጥር ያስፈልጋል።',
  pinWarn: 'ቁጥሩ በዚህ ስልክ ላይ ይቀመጣል። ከረሱት መተግበሪያውን ማስወገድ ወይም መረጃውን ማጽዳት አለብዎት፤ የተቆለፈው መዝገብም ይጠፋል።',
  newPin: 'አዲስ ባለ 6 አሃዝ ቁጥር', repeat: 'እንደገና ይጻፉ', current: 'የአሁኑ ቁጥር',
  set: 'ቁጥር አስቀምጥ', remove: 'ቁጥር አስወግድ', saved: 'ቁጥሩ ተቀምጧል።', removed: 'ቁጥሩ ተወግዷል።',
  short: 'በትክክል 6 አሃዝ ይጠቀሙ።', weak: 'ይህ ቁጥር ለመገመት በጣም ቀላል ነው።', mismatch: 'ሁለቱ ቁጥሮች አይመሳሰሉም።', wrong: 'የተሳሳተ ቁጥር።',
  wait: (sec: number) => `ብዙ የተሳሳቱ ሙከራዎች። ${sec} ሰከንድ ይጠብቁ።`,
  failed: 'አልተሳካም።',
}
export const lockText = (lang: Lang) => (lang === 'am' ? lockAm : lockEn)

// Taking photos and recording into the locked record. Amharic is a DRAFT; om/ti/ar show English until translated.
// Needs review by a GBV safety practitioner and an Ethiopian lawyer.
const captureEn = {
  photo: 'Take a photo', record: 'Record audio',
  safeHeading: 'Your safety comes first',
  safe: [
    'Do this only if nobody can see or hear you doing it. If you are in danger, use Get help now instead.',
    'Android shows a green dot while the camera or microphone is on. Someone may notice it.',
    'Rules about recording other people can differ. A lawyer has not checked this app: do not assume you may record, or that it can be used as evidence.',
    'Nothing is recorded until you press the button, and nothing is sent anywhere.',
  ],
  safeYes: 'It is safe, continue', notNow: 'Not now',
  recording: 'Recording', stop: 'Stop and save', discard: 'Stop and throw away',
  recordingNote: 'It also stops and saves if you hide or leave the app, or the screen turns off. Longest: 10 minutes.',
  recorded: 'Recording saved in the locked record.', notSaved: 'The recording could not be saved.',
  photoSaved: 'Photo saved in the locked record. Check your gallery: some camera apps keep their own copy, and may add the place to the picture.',
  noCamera: 'Lumi is not allowed to use the camera. You can change this in the phone settings.',
  noMic: 'Lumi is not allowed to use the microphone. You can change this in the phone settings.',
  play: 'Play recording', stopPlay: 'Stop playing', playNote: 'People nearby can hear it. Use earphones if you can.',
}
const captureAm: typeof captureEn = {
  photo: 'ፎቶ አንሳ', record: 'ድምጽ ቅዳ',
  safeHeading: 'ደህንነትዎ ይቀድማል',
  safe: [
    'ይህን ሲያደርጉ ማንም ማየት ወይም መስማት የማይችል ከሆነ ብቻ ያድርጉት። አደጋ ላይ ከሆኑ «አሁን እርዳታ ያግኙ»ን ይጠቀሙ።',
    'ካሜራው ወይም ማይክሮፎኑ ሲበራ Android አረንጓዴ ነጥብ ያሳያል። ሰው ሊያስተውለው ይችላል።',
    'ሌሎችን ስለመቅዳት ያሉ ደንቦች ሊለያዩ ይችላሉ። ጠበቃ ይህን መተግበሪያ አልገመገመም፦ መቅዳት ይፈቀዳል ወይም ማስረጃ ይሆናል ብለው አይገምቱ።',
    'አዝራሩን እስኪጫኑ ምንም አይቀዳም፤ ወደ የትም ምንም አይላክም።',
  ],
  safeYes: 'አስተማማኝ ነው፣ ቀጥል', notNow: 'አሁን አይደለም',
  recording: 'እየተቀዳ ነው', stop: 'አቁምና አስቀምጥ', discard: 'አቁምና ጣለው',
  recordingNote: 'መተግበሪያውን ከደበቁ ወይም ከወጡ፣ ወይም ማያው ከጠፋ ያቆማል፤ ያስቀምጣልም። ረጅሙ 10 ደቂቃ ነው።',
  recorded: 'ቅጂው በተቆለፈው መዝገብ ውስጥ ተቀምጧል።', notSaved: 'ቅጂውን ማስቀመጥ አልተቻለም።',
  photoSaved: 'ፎቶው በተቆለፈው መዝገብ ተቀምጧል። ማዕከለ-ስዕላትዎን ይመልከቱ፦ አንዳንድ የካሜራ መተግበሪያዎች ቅጂ ይይዛሉ፤ ቦታውንም ሊጨምሩ ይችላሉ።',
  noCamera: 'Lumi ካሜራውን እንዲጠቀም አልተፈቀደለትም። በስልኩ ቅንብሮች መቀየር ይችላሉ።',
  noMic: 'Lumi ማይክሮፎኑን እንዲጠቀም አልተፈቀደለትም። በስልኩ ቅንብሮች መቀየር ይችላሉ።',
  play: 'ቅጂውን አጫውት', stopPlay: 'ማጫወት አቁም', playNote: 'በአቅራቢያ ያሉ ሰዎች ሊሰሙት ይችላሉ። ከቻሉ የጆሮ ማዳመጫ ይጠቀሙ።',
}
export const captureText = (lang: Lang) => (lang === 'am' ? captureAm : captureEn)

// The private incident timeline inside the locked record. Amharic is a DRAFT; om/ti/ar show English until translated.
const timelineEn = {
  heading: 'Timeline', newest: 'Newest first', oldest: 'Oldest first', all: 'Everything', noDate: 'No clear date',
  incident: 'Incident name (optional)', incidentHelp: 'Give entries the same name to keep one incident together. Choose a name that is safe if someone sees it.',
  dateHelp: 'Year-month-day in the European (Gregorian) calendar, for example 2026-12-05 14:30. You can also write it in your own words.',
  edit: 'Edit details', edited: (d: string) => `Details changed: ${d}`,
  addedLabel: 'Added to the record', editedLabel: 'Details changed', fileLabel: 'File', incidentLabel: 'Incident name',
  kinds: { note: 'Note', picture: 'Picture', audio: 'Recording' },
}
const timelineAm: typeof timelineEn = {
  heading: 'የጊዜ ቅደም ተከተል', newest: 'አዲሱ መጀመሪያ', oldest: 'የቆየው መጀመሪያ', all: 'ሁሉም', noDate: 'ግልጽ ቀን የለውም',
  incident: 'የክስተቱ ስም (አማራጭ)', incidentHelp: 'አንድን ክስተት አንድ ላይ ለማቆየት ለመዝገቦቹ ተመሳሳይ ስም ይስጡ። ሰው ቢያየው አደጋ የማያመጣ ስም ይምረጡ።',
  dateHelp: 'ዓመት-ወር-ቀን በአውሮፓ (ግሪጎሪያን) አቆጣጠር፣ ለምሳሌ 2026-12-05 14:30። በራስዎ ቃላትም መጻፍ ይችላሉ።',
  edit: 'ዝርዝሩን አስተካክል', edited: (d: string) => `ዝርዝሩ የተቀየረው፦ ${d}`,
  addedLabel: 'ወደ መዝገቡ የተጨመረው', editedLabel: 'ዝርዝሩ የተቀየረው', fileLabel: 'ፋይል', incidentLabel: 'የክስተቱ ስም',
  kinds: { note: 'ማስታወሻ', picture: 'ሥዕል', audio: 'የድምጽ ቅጂ' },
}
export const timelineText = (lang: Lang) => (lang === 'am' ? timelineAm : timelineEn)

// Exporting chosen entries. Amharic is a DRAFT; om/ti/ar show English until translated. Needs safety and legal review.
const exportEn = {
  start: 'Choose items to export', include: 'Include in export', count: (n: number) => `${n} chosen`, next: 'Check before exporting', stop: 'Cancel export',
  heading: 'Check before you export', willWrite: 'These copies will be written to a folder you choose:',
  files: (n: number) => `${n} picture or recording file(s)`, textFile: 'A text file with dates, times and file fingerprints',
  details: 'Also write what I typed (what happened, who, where, incident name)',
  warnings: [
    'The copies are NOT locked or encrypted. Anyone who can open this phone or the folder can read them.',
    'Gallery, backup or cloud apps may pick them up and copy them elsewhere.',
    'Lumi cannot delete or take back the copies. Delete them yourself when that is safe.',
    'Nothing is sent to anyone. Sharing them is a separate step that only you take.',
    'Android will ask you to let Lumi use the folder. It stays allowed until you remove the app or clear its data, and someone checking the phone may see that.',
    'Android may not allow the top of the Downloads folder: make or choose a folder inside it.',
  ],
  go: 'I understand, choose a folder',
  done: 'Copies written to the folder you chose, inside a new folder named “files-” and the time.',
  partial: 'Not everything could be written. Check the folder you chose and delete anything you do not want there.',
  cancelled: 'Nothing was exported.',
  title: 'Copies of saved items', note: 'A fingerprint helps show whether a file changed after it was saved in the app. It does not prove that the file is genuine or when it was made.',
}
const exportAm: typeof exportEn = {
  start: 'ወደ ውጭ የሚወጡትን ይምረጡ', include: 'በውጤቱ ውስጥ አካትት', count: (n: number) => `${n} ተመርጧል`, next: 'ከማውጣትዎ በፊት ያረጋግጡ', stop: 'ማውጣቱን ተው',
  heading: 'ከማውጣትዎ በፊት ያረጋግጡ', willWrite: 'እነዚህ ቅጂዎች በመረጡት አቃፊ ውስጥ ይጻፋሉ፦',
  files: (n: number) => `${n} የሥዕል ወይም የድምጽ ፋይል`, textFile: 'ቀኖች፣ ሰዓቶችና የፋይል አሻራዎች ያሉበት የጽሑፍ ፋይል',
  details: 'የጻፍኩትንም ጨምር (ምን ተፈጠረ፣ ማን፣ የት፣ የክስተቱ ስም)',
  warnings: [
    'ቅጂዎቹ የተቆለፉ ወይም የተመሰጠሩ አይደሉም። ይህን ስልክ ወይም አቃፊውን መክፈት የሚችል ማንኛውም ሰው ሊያነባቸው ይችላል።',
    'የማዕከለ-ስዕላት፣ የምትኬ ወይም የደመና መተግበሪያዎች ወስደው ወደ ሌላ ቦታ ሊቀዷቸው ይችላሉ።',
    'Lumi ቅጂዎቹን ማጥፋት ወይም መመለስ አይችልም። አስተማማኝ ሲሆን እራስዎ ያጥፏቸው።',
    'ለማንም ምንም አይላክም። ማጋራት እርስዎ ብቻ የሚወስዱት የተለየ እርምጃ ነው።',
    'Lumi አቃፊውን እንዲጠቀም እንዲፈቅዱ Android ይጠይቃል። መተግበሪያውን እስኪያስወግዱ ወይም መረጃውን እስኪያጸዱ ድረስ ፈቃዱ ይቆያል፤ ስልኩን የሚፈትሽ ሰው ሊያየው ይችላል።',
    'Android የውርዶች አቃፊውን ላይኛው ክፍል ላይፈቅድ ይችላል፦ በውስጡ አቃፊ ይፍጠሩ ወይም ይምረጡ።',
  ],
  go: 'ተረድቻለሁ፤ አቃፊ ልምረጥ',
  done: 'ቅጂዎቹ በመረጡት አቃፊ ውስጥ «files-» እና ሰዓቱ በሚል አዲስ አቃፊ ተጽፈዋል።',
  partial: 'ሁሉንም መጻፍ አልተቻለም። የመረጡትን አቃፊ ይመልከቱ፤ እዚያ የማይፈልጉትን ያጥፉ።',
  cancelled: 'ምንም አልወጣም።',
  title: 'የተቀመጡ ነገሮች ቅጂዎች', note: 'አሻራ ፋይሉ በመተግበሪያው ከተቀመጠ በኋላ ተቀይሮ እንደሆነ ለማሳየት ይረዳል። ፋይሉ እውነተኛ መሆኑን ወይም መቼ እንደተሠራ አያረጋግጥም።',
}
export const exportText = (lang: Lang) => (lang === 'am' ? exportAm : exportEn)

// Safety check-in timer. Amharic is a DRAFT; om/ti/ar show English until translated. Needs safety review.
const checkinEn = {
  title: 'Safety check-in', row: 'A timer that reminds you to check in, with a message you can send.',
  intro: 'Set a time to check in. If you do not cancel, Lumi reminds you and has a text message ready for someone you trust.',
  limit: 'Lumi cannot send anything by itself. If you cannot reach your phone, nobody will be told. In danger now? Use Get help now.',
  howLong: 'Check in after', minutes: (m: number) => `${m} minutes`, custom: (max: number) => `Or your own minutes (1 to ${max})`,
  who: 'Someone you trust', name: 'Their name (optional)', phone: 'Their phone number', messageLabel: 'Message',
  defaultMessage: 'I have not checked in. Please call me. If you cannot reach me, think about getting help.',
  addPlace: 'Add where I am when I send it', willAddPlace: 'Your location at the moment you send is added as a map link. It is not tracked.',
  autoHeading: 'Send automatically', autoButton: 'Not available yet',
  autoNote: 'Later, this could send the text and email alert for you when time is up. It is not set up, so nothing is sent unless you press send yourself. It would never send your files.',
  filesHeading: 'Evidence to include (optional)', filesIntro: 'None unless you choose it. You send it yourself: one file at a time by picture message to the number, or all of them by email.',
  chooseHelp: 'To choose, enter your locked record PIN.', pin: 'Locked record PIN', openRecord: 'Choose from my locked record',
  noRecord: 'Your locked record has no PIN yet. Add photos or recordings under Record first.', wrongPin: 'That PIN is not right.',
  wait: (s: number) => `Too many wrong tries. Wait ${s} seconds.`, noFiles: 'There are no photos, screenshots or recordings in your record yet.',
  audio: 'Recording', picture: 'Photo or screenshot', useFiles: (n: number) => (n ? `Include ${n} chosen` : 'Include none'), removeFiles: 'Remove these files',
  tooBig: 'These are too large for one email. Choose fewer.', email: 'Their email address (optional, to send all files at once)',
  noEvidence: 'No evidence files are included.', filesFor: (n: number) => `${n} chosen file(s)`,
  filesHow: (phone: string, email: string) => `One at a time by picture message to ${phone}${email ? `, or all by email to ${email}` : ''}.`,
  filesRule: 'You will need your record PIN to send them. The copies are not encrypted, and they stay in your messages or sent mail and with the person who receives them.',
  sendFilesHelp: 'Enter your record PIN to see your chosen files and send them. You press send yourself.',
  showFiles: 'Show my chosen files', textThis: 'Open picture message with this one', emailAll: (email: string) => `Email all to ${email}`,
  mmsNote: 'A picture message may cost money. Mobile networks often refuse large files, especially recordings. Check that the number and the file are there before you press send.',
  noSms: 'This phone cannot open a picture message. Try email, or send the text alert.',
  subject: 'Please check on me',
  noMail: 'No email app is set up on this phone, so the files cannot be sent from here. The text message still works.',
  filesGone: 'The chosen files are no longer in your record. Nothing was attached.', someGone: (n: number) => `${n} chosen file(s) are no longer in your record.`,
  openedMail: 'Your email app was opened. Lumi cannot tell whether you pressed send.',
  check: 'Preview before starting', preview: 'Check before you start', start: 'Start timer', notNow: 'Not now',
  rules: [
    'Nothing is sent automatically. You open the message and press send yourself.',
    'The reminder may arrive a few minutes late, or not at all if the phone is off or battery saving stops it.',
    'The name, number and message are saved on this phone until you end the timer. Anyone who can open Lumi can see them and end the timer. A PIN under Settings, Shake to lock, helps once the app is hidden.',
    'Sending a message does not mean it arrives, is read, or that anyone will help. Phone charges may apply, and the message stays in your messaging app.',
  ],
  reminderHeading: 'Reminder words', reminderHelp: 'Others may see this on your phone. Choose words that only you understand.',
  reminderChoices: ['Your stars are waiting ⭐', 'A new level is open 🎮', 'Your daily puzzle is ready 🧩'], reminderOwn: 'Or your own words',
  reminderSays: (line: string) => `The reminder says: Lumi, “${line}”`,
  running: 'Timer running', soon: 'Time is nearly up', due: 'Time is up. Are you safe?',
  to: (name: string, phone: string) => `Message for ${name ? `${name}, ` : ''}${phone}`,
  safe: 'I am safe: end the timer', more: 'Give me 15 more minutes', send: 'Open my message to send',
  stays: 'Hiding or leaving the app does not end the timer.',
  ended: 'Timer ended. Its details are deleted from Lumi.',
  noReminders: 'The timer started, but notifications are not allowed: Lumi can only show it while you are in the app.',
  noPlace: 'Your location could not be found, so the message has no map link.',
  opened: 'Your messaging app was opened. Lumi cannot tell whether you pressed send.',
  placeLabel: 'Where I am', failed: 'That did not work. Nothing was sent.',
  homeRunning: 'Safety check-in is running', homeDue: 'Safety check-in: time is up',
}
const checkinAm: typeof checkinEn = {
  title: 'የደህንነት ማረጋገጫ', row: 'እንዲያረጋግጡ የሚያስታውስ ሰዓት ቆጣሪ፣ ሊልኩት ከሚችሉት መልእክት ጋር።',
  intro: 'የሚያረጋግጡበትን ጊዜ ይወስኑ። ካልሰረዙ Lumi ያስታውስዎታል፤ ለሚያምኑት ሰው የተዘጋጀ የጽሑፍ መልእክት ይኖረዋል።',
  limit: 'Lumi በራሱ ምንም መላክ አይችልም። ስልክዎን ማግኘት ካልቻሉ ማንም አይነገርም። አሁን አደጋ ላይ ነዎት? «አሁን እርዳታ ያግኙ»ን ይጠቀሙ።',
  howLong: 'ከዚህ በኋላ አረጋግጥ', minutes: (m: number) => `${m} ደቂቃ`, custom: (max: number) => `ወይም የራስዎ ደቂቃ (ከ1 እስከ ${max})`,
  who: 'የሚያምኑት ሰው', name: 'ስማቸው (አማራጭ)', phone: 'ስልክ ቁጥራቸው', messageLabel: 'መልእክት',
  defaultMessage: 'አላረጋገጥኩም። እባክህ ደውልልኝ። ማግኘት ካልቻልክ እርዳታ ስለመጠየቅ አስብ።',
  addPlace: 'በምልክበት ጊዜ ያለሁበትን ጨምር', willAddPlace: 'በሚልኩበት ቅጽበት ያሉበት ቦታ የካርታ አገናኝ ሆኖ ይጨመራል። ክትትል አይደረግም።',
  autoHeading: 'በራስ ሰር መላክ', autoButton: 'ገና አልተዘጋጀም',
  autoNote: 'ወደፊት ጊዜው ሲያልቅ የጽሑፍና የኢሜይል ማስጠንቀቂያውን ሊልክልዎ ይችላል። ገና ስላልተዘጋጀ እርስዎ ላክን ካልተጫኑ ምንም አይላክም። ፋይሎችዎን በፍጹም አይልክም።',
  filesHeading: 'የሚጨመር ማስረጃ (አማራጭ)', filesIntro: 'እርስዎ ካልመረጡ ምንም አይጨመርም። እርስዎ ይልካሉ፦ በአንድ ጊዜ አንድ ፋይል በምስል መልእክት ወደ ቁጥሩ፣ ወይም ሁሉንም በኢሜይል።',
  chooseHelp: 'ለመምረጥ የተቆለፈውን መዝገብ ፒን ያስገቡ።', pin: 'የተቆለፈው መዝገብ ፒን', openRecord: 'ከተቆለፈው መዝገቤ ምረጥ',
  noRecord: 'የተቆለፈው መዝገብዎ ገና ፒን የለውም። መጀመሪያ በመዝገብ ውስጥ ፎቶ ወይም ድምፅ ይጨምሩ።', wrongPin: 'ፒኑ ትክክል አይደለም።',
  wait: (s: number) => `ብዙ የተሳሳቱ ሙከራዎች። ${s} ሰከንድ ይጠብቁ።`, noFiles: 'በመዝገብዎ ውስጥ ገና ፎቶ፣ የስክሪን ምስል ወይም ድምፅ የለም።',
  audio: 'ድምፅ', picture: 'ፎቶ ወይም የስክሪን ምስል', useFiles: (n: number) => (n ? `የተመረጡ ${n} ጨምር` : 'ምንም አትጨምር'), removeFiles: 'እነዚህን ፋይሎች አስወግድ',
  tooBig: 'ለአንድ ኢሜይል በጣም ትልቅ ናቸው። ጥቂት ይምረጡ።', email: 'የኢሜይል አድራሻቸው (አማራጭ፣ ሁሉንም ፋይሎች በአንድ ጊዜ ለመላክ)',
  noEvidence: 'ምንም የማስረጃ ፋይል አልተጨመረም።', filesFor: (n: number) => `${n} የተመረጡ ፋይሎች`,
  filesHow: (phone: string, email: string) => `አንድ በአንድ በምስል መልእክት ወደ ${phone}${email ? `፣ ወይም ሁሉም በኢሜይል ወደ ${email}` : ''}።`,
  filesRule: 'ለመላክ የመዝገብ ፒንዎ ያስፈልጋል። ቅጂዎቹ አልተመሰጠሩም፤ በመልእክቶችዎ ወይም በተላከ ኢሜይልዎና በተቀባዩ ዘንድ ይቀራሉ።',
  sendFilesHelp: 'የመረጡትን ፋይሎች ለማየትና ለመላክ የመዝገብ ፒንዎን ያስገቡ። ላክን እርስዎ ይጫናሉ።',
  showFiles: 'የመረጥኳቸውን ፋይሎች አሳይ', textThis: 'ይህን የያዘ የምስል መልእክት ክፈት', emailAll: (email: string) => `ሁሉንም በኢሜይል ወደ ${email} ላክ`,
  mmsNote: 'የምስል መልእክት ክፍያ ሊኖረው ይችላል። የሞባይል ኔትወርኮች ትላልቅ ፋይሎችን በተለይ ድምፅን ብዙ ጊዜ አይቀበሉም። ላክን ከመጫንዎ በፊት ቁጥሩና ፋይሉ መኖራቸውን ያረጋግጡ።',
  noSms: 'ይህ ስልክ የምስል መልእክት መክፈት አይችልም። ኢሜይል ይሞክሩ፣ ወይም የጽሑፍ ማስጠንቀቂያውን ይላኩ።',
  subject: 'እባክህ ሁኔታዬን አጣራ',
  noMail: 'በዚህ ስልክ የኢሜይል መተግበሪያ ስላልተዘጋጀ ፋይሎቹን ከዚህ መላክ አይቻልም። የጽሑፍ መልእክቱ ይሠራል።',
  filesGone: 'የተመረጡት ፋይሎች በመዝገብዎ ውስጥ የሉም። ምንም አልተያያዘም።', someGone: (n: number) => `${n} የተመረጡ ፋይሎች በመዝገብዎ ውስጥ የሉም።`,
  openedMail: 'የኢሜይል መተግበሪያዎ ተከፍቷል። Lumi መላክዎን ማወቅ አይችልም።',
  check: 'ከመጀመርዎ በፊት ይመልከቱ', preview: 'ከመጀመርዎ በፊት ያረጋግጡ', start: 'ሰዓት ቆጣሪውን አስጀምር', notNow: 'አሁን አይደለም',
  rules: [
    'ምንም በራስ ሰር አይላክም። መልእክቱን ከፍተው እራስዎ ይልካሉ።',
    'ማስታወሻው ጥቂት ደቂቃ ሊዘገይ ይችላል፤ ስልኩ ከጠፋ ወይም ባትሪ ቁጠባ ካቆመው ላይደርስም ይችላል።',
    'ሰዓት ቆጣሪውን እስኪጨርሱ ድረስ ስሙ፣ ቁጥሩና መልእክቱ በዚህ ስልክ ላይ ይቀመጣሉ። Lumiን መክፈት የሚችል ማንኛውም ሰው ሊያያቸውና ሰዓት ቆጣሪውን ሊጨርስ ይችላል። ከቅንብሮች ውስጥ ፒን ማስቀመጥ መተግበሪያው ከተደበቀ በኋላ ይረዳል።',
    'መልእክት መላክ ደርሷል፣ ተነቧል ወይም ሰው ይረዳል ማለት አይደለም። የስልክ ክፍያ ሊኖር ይችላል፤ መልእክቱም በመልእክት መተግበሪያዎ ይቀራል።',
  ],
  reminderHeading: 'የማስታወሻ ቃላት', reminderHelp: 'ሌሎች ይህን በስልክዎ ላይ ሊያዩ ይችላሉ። እርስዎ ብቻ የሚረዱትን ቃላት ይምረጡ።',
  reminderChoices: ['ኮከቦችህ እየጠበቁ ነው ⭐', 'አዲስ ደረጃ ተከፍቷል 🎮', 'የዛሬው እንቆቅልሽ ተዘጋጅቷል 🧩'], reminderOwn: 'ወይም የራስዎ ቃላት',
  reminderSays: (line: string) => `ማስታወሻው የሚለው፦ Lumi፣ «${line}»`,
  running: 'ሰዓት ቆጣሪው እየሠራ ነው', soon: 'ጊዜው ሊያልቅ ነው', due: 'ጊዜው አልቋል። ደህና ነዎት?',
  to: (name: string, phone: string) => `መልእክቱ ለ ${name ? `${name}፣ ` : ''}${phone}`,
  safe: 'ደህና ነኝ፦ ሰዓት ቆጣሪውን ጨርስ', more: '15 ደቂቃ ጨምርልኝ', send: 'ለመላክ መልእክቴን ክፈት',
  stays: 'መተግበሪያውን መደበቅ ወይም መውጣት ሰዓት ቆጣሪውን አያቆምም።',
  ended: 'ሰዓት ቆጣሪው አልቋል። ዝርዝሩ ከLumi ተሰርዟል።',
  noReminders: 'ሰዓት ቆጣሪው ጀምሯል፣ ነገር ግን ማሳወቂያ አልተፈቀደም፦ Lumi የሚያሳየው መተግበሪያው ውስጥ ሲሆኑ ብቻ ነው።',
  noPlace: 'ያሉበትን ቦታ ማግኘት ስላልተቻለ መልእክቱ የካርታ አገናኝ የለውም።',
  opened: 'የመልእክት መተግበሪያዎ ተከፍቷል። Lumi መላክዎን ማወቅ አይችልም።',
  placeLabel: 'ያለሁበት', failed: 'አልተሳካም። ምንም አልተላከም።',
  homeRunning: 'የደህንነት ማረጋገጫው እየሠራ ነው', homeDue: 'የደህንነት ማረጋገጫ፦ ጊዜው አልቋል',
}
export const checkinText = (lang: Lang) => (lang === 'am' ? checkinAm : checkinEn)
