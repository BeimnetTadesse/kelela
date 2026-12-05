import type { Lang } from '../i18n/messages'

// The longer parts of About us. Every line must match what the prototype really does: say "not yet" where it does not.
// English and an Amharic DRAFT (not reviewed). Afaan Oromoo, Tigrinya and Arabic show the English until translated.
type Item = { title: string; text: string }
export type AboutMore = {
  purposeHeading: string; purpose: string; prototype: string
  layersHeading: string; layers: (Item & { points: string[] })[]
  urgentHeading: string; urgentItems: Item[]
  trustHeading: string; trust: Item[]
  accessHeading: string; access: Item[]
  controlHeading: string; control: Item[]
  exitHeading: string; exit: string; exitLimit: string
}

const en: AboutMore = {
  purposeHeading: 'Why KELELA exists',
  purpose: 'KELELA helps survivors of gender-based violence and online abuse in Ethiopia understand their options and find support, without having to tell their story first. You choose what to read, what to share and when.',
  prototype: 'This is a prototype. The service organisations and requests are examples: no real provider is connected yet.',
  layersHeading: 'One system, three parts',
  layers: [
    { title: 'KELELA Access', text: 'For survivors.', points: ['Plain-language information and your rights', 'Find services and get help now', 'Ask a service to contact you, only with your consent'] },
    { title: 'KELELA Connect', text: 'For service providers.', points: ['Built for hospitals, legal aid, shelters, counselling and others', 'Staff sign in with a password and a one-time code', 'A provider sees only what you agreed to share'] },
    { title: 'KELELA Intelligence', text: 'For platform administrators.', points: ['Manage organisations, services and emergency numbers', 'Documents are used only after a named person approves them', 'Counts without names; very small counts are hidden'] },
  ],
  urgentHeading: 'When it is urgent',
  urgentItems: [
    { title: 'Emergency page', text: 'Get help now is one tap from every page and needs no account or form.' },
    { title: 'Police and hospitals', text: 'Addis Ababa places from OpenStreetMap, with a map and directions. KELELA has not checked them yet.' },
    { title: 'Support numbers', text: 'Numbers from public listings, marked as not yet checked by KELELA.' },
    { title: 'Quick reports (planned)', text: 'Not built yet. KELELA does not report anything to police or anyone else.' },
  ],
  trustHeading: 'Answers you can check',
  trust: [
    { title: 'The guide', text: 'An AI chat that answers from documents a named reviewer approved. When it has nothing approved to go on, it says so. It can still be wrong.' },
    { title: 'Ethiopian law', text: 'Short points with their sources. They are general information, still waiting for review by a qualified Ethiopian legal professional.' },
  ],
  accessHeading: 'Languages and accessibility',
  access: [
    { title: 'Five languages', text: 'English, Amharic, Afaan Oromoo, Tigrinya and Arabic. Translations are not yet reviewed, and some newer text is still in English.' },
    { title: 'Screen readers', text: 'Headings, labels and keyboard access are built for screen readers. It has not yet been tested by blind users.' },
    { title: 'Voice', text: 'Ask by speaking and have answers read aloud, in a woman’s voice where your device has one.' },
    { title: 'Gentle colours', text: 'Soft mint and teal, chosen on purpose to feel calm and feminine, not official or alarming. Red is kept for emergencies.' },
  ],
  controlHeading: 'Your control and safety',
  control: [
    { title: 'No account to read', text: 'You can read information and find services without giving your name.' },
    { title: 'You say yes first', text: 'A service is asked to contact you only after you see what will be shared and agree.' },
    { title: 'Take it back', text: 'You can withdraw a request. If it was already opened, what was read cannot be recalled.' },
    { title: 'Safety first', text: 'Do something only if it is safe. Someone who controls your phone or network may still see what you do.' },
  ],
  exitHeading: 'Leave this page quickly',
  exit: 'The button, or pressing Esc twice, swaps KELELA for an ordinary website, so someone nearby is less likely to notice you were looking for help.',
  exitLimit: 'It cannot erase your browser history, screenshots, or records kept by your network or phone company.',
}

const am: AboutMore = {
  purposeHeading: 'ኬለላ ለምን አለ',
  purpose: 'ኬለላ በኢትዮጵያ በፆታ ላይ የተመሠረተ ጥቃትና የኢንተርኔት በደል የደረሰባቸው ሰዎች ታሪካቸውን መጀመሪያ ሳይናገሩ አማራጮቻቸውን እንዲረዱና ድጋፍ እንዲያገኙ ይረዳል። ምን እንደሚያነቡ፣ ምን እንደሚያጋሩና መቼ እንደሚወስኑ እርስዎ ነዎት።',
  prototype: 'ይህ የሙከራ ስሪት ነው። ድርጅቶቹና ጥያቄዎቹ ምሳሌዎች ናቸው፤ እውነተኛ አገልግሎት ሰጪ ገና አልተገናኘም።',
  layersHeading: 'አንድ ሥርዓት፣ ሦስት ክፍሎች',
  layers: [
    { title: 'KELELA Access', text: 'ለተጎጂዎች።', points: ['በቀላል ቋንቋ መረጃና መብትዎ', 'አገልግሎት ማግኘትና አሁን እርዳታ ማግኘት', 'በእርስዎ ፈቃድ ብቻ አገልግሎት እንዲያገኝዎት መጠየቅ'] },
    { title: 'KELELA Connect', text: 'ለአገልግሎት ሰጪዎች።', points: ['ለሆስፒታሎች፣ ለሕግ ድጋፍ፣ ለመጠለያ፣ ለምክርና ለሌሎች የተሠራ', 'ሠራተኞች በይለፍ ቃልና በአንድ ጊዜ ኮድ ይገባሉ', 'አገልግሎት ሰጪ የሚያየው እርስዎ የተስማሙበትን ብቻ ነው'] },
    { title: 'KELELA Intelligence', text: 'ለመድረኩ አስተዳዳሪዎች።', points: ['ድርጅቶችን፣ አገልግሎቶችንና የአደጋ ቁጥሮችን ማስተዳደር', 'ሰነዶች በስም የተጠቀሰ ሰው ካጸደቃቸው በኋላ ብቻ ይጠቀማሉ', 'ስም የሌለባቸው ቆጠራዎች፤ በጣም ትንሽ ቁጥሮች ይደበቃሉ'] },
  ],
  urgentHeading: 'አስቸኳይ ሲሆን',
  urgentItems: [
    { title: 'የአደጋ ገጽ', text: '«አሁን እርዳታ ያግኙ» ከሁሉም ገጽ በአንድ ንክኪ ይደርሳል፤ መለያም ቅጽም አያስፈልግም።' },
    { title: 'ፖሊስና ሆስፒታል', text: 'ከOpenStreetMap የተወሰዱ የአዲስ አበባ ቦታዎች ከካርታና አቅጣጫ ጋር። ኬለላ ገና አላረጋገጣቸውም።' },
    { title: 'የድጋፍ ቁጥሮች', text: 'ከሕዝብ ዝርዝሮች የተወሰዱ፤ ኬለላ ገና እንዳላረጋገጣቸው ተጠቅሷል።' },
    { title: 'ፈጣን ሪፖርት (የታቀደ)', text: 'ገና አልተሠራም። ኬለላ ለፖሊስም ሆነ ለማንም ምንም ሪፖርት አያደርግም።' },
  ],
  trustHeading: 'ሊያረጋግጧቸው የሚችሉ መልሶች',
  trust: [
    { title: 'መመሪያው', text: 'በስም የተጠቀሰ ገምጋሚ ካጸደቃቸው ሰነዶች የሚመልስ የAI ውይይት። የጸደቀ መረጃ ከሌለው ይናገራል። አሁንም ሊሳሳት ይችላል።' },
    { title: 'የኢትዮጵያ ሕግ', text: 'ከምንጫቸው ጋር አጫጭር ነጥቦች። አጠቃላይ መረጃ ሲሆኑ ብቃት ባለው የኢትዮጵያ የሕግ ባለሙያ ግምገማ እየጠበቁ ነው።' },
  ],
  accessHeading: 'ቋንቋዎችና ተደራሽነት',
  access: [
    { title: 'አምስት ቋንቋዎች', text: 'እንግሊዝኛ፣ አማርኛ፣ አፋን ኦሮሞ፣ ትግርኛና ዓረብኛ። ትርጉሞቹ ገና አልተገመገሙም፤ አንዳንድ አዲስ ጽሑፍ በእንግሊዝኛ ነው።' },
    { title: 'ማያ አንባቢ', text: 'ርዕሶች፣ መለያዎችና የቁልፍ ሰሌዳ አጠቃቀም ለማያ አንባቢ ተሠርተዋል። ዓይነ ስውራን ተጠቃሚዎች ገና አልሞከሩትም።' },
    { title: 'ድምፅ', text: 'በመናገር መጠየቅና መልስ ጮክ ብሎ እንዲነበብ ማድረግ፤ መሣሪያዎ ካለው በሴት ድምፅ።' },
    { title: 'ለስላሳ ቀለሞች', text: 'ኦፊሴላዊ ወይም አስደንጋጭ ሳይሆን የተረጋጋና አንስታይ ስሜት እንዲሰጥ ሆን ተብሎ የተመረጡ። ቀይ ለአደጋ ብቻ ነው።' },
  ],
  controlHeading: 'የእርስዎ ቁጥጥርና ደህንነት',
  control: [
    { title: 'ለማንበብ መለያ አያስፈልግም', text: 'ስምዎን ሳይሰጡ መረጃ ማንበብና አገልግሎት ማግኘት ይችላሉ።' },
    { title: 'መጀመሪያ እርስዎ እሺ ይላሉ', text: 'የሚጋራውን አይተው ከተስማሙ በኋላ ብቻ አገልግሎት እንዲያገኝዎት ይጠየቃል።' },
    { title: 'መልሰው መውሰድ', text: 'ጥያቄን መሰረዝ ይችላሉ። ቀድሞ ከተከፈተ የተነበበውን መመለስ አይቻልም።' },
    { title: 'ደህንነት ይቅደም', text: 'ደህና ከሆነ ብቻ ያድርጉ። ስልክዎን ወይም ኔትወርክዎን የሚቆጣጠር ሰው አሁንም ሊያይ ይችላል።' },
  ],
  exitHeading: 'ገጹን በፍጥነት መተው',
  exit: 'ቁልፉ ወይም Esc ሁለት ጊዜ መጫን ኬለላን በተለመደ ድረ ገጽ ይተካል፤ በአቅራቢያ ያለ ሰው እርዳታ እየፈለጉ እንደነበር የማስተዋል ዕድሉ ይቀንሳል።',
  exitLimit: 'የአሳሽ ታሪክን፣ የማያ ገጽ ምስሎችን፣ ወይም ኔትወርክዎና የስልክ ኩባንያዎ የሚይዙትን መዝገብ መሰረዝ አይችልም።',
}

export const aboutMore = (lang: Lang): { text: AboutMore; lang: Lang } => (lang === 'am' ? { text: am, lang } : { text: en, lang: 'en' })
