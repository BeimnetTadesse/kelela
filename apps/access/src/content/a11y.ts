import type { Lang } from '../i18n/messages'

// Words used only for keyboard and screen-reader support. am/om/ti/ar are DRAFT translations (not reviewed).
export type A11yText = {
  help: string; intro: string; keys: string; action: string
  tab: string; shiftTab: string; enter: string; space: string; arrows: string; esc: string; escTwice: string
  readerHeading: string; headings: string; landmarks: string; buttons: string; fields: string; list: string
  newTab: string; chatLog: string; chatKeys: string; required: string
}

export const A11Y: Record<Lang, A11yText> = {
  en: {
    help: 'Keyboard and screen reader help', intro: 'Every page works with a keyboard and with screen readers such as NVDA and JAWS, using their usual keys.', keys: 'Key', action: 'What it does',
    tab: 'Move to the next link, button or field', shiftTab: 'Move back', enter: 'Open a link or press a button', space: 'Press a button or tick a box', arrows: 'Move between options in a group or list', esc: 'Close the chat or menu', escTwice: 'Leave this page quickly',
    readerHeading: 'In NVDA and JAWS (reading mode)', headings: 'Next heading', landmarks: 'Next landmark: D in NVDA, R (region) in JAWS', buttons: 'Next button', fields: 'Next form field', list: 'List of links, headings and more: NVDA+F7. In JAWS, Insert+F6 lists headings and Insert+F7 links',
    newTab: '(opens in a new tab)', chatLog: 'Conversation', chatKeys: 'Press Enter to send, Shift and Enter for a new line.', required: 'Fill in the needed choices to continue. A phone number uses digits only.',
  },
  am: {
    help: 'የቁልፍ ሰሌዳና የስክሪን አንባቢ እገዛ', intro: 'እያንዳንዱ ገጽ በቁልፍ ሰሌዳና እንደ NVDA እና JAWS ባሉ የስክሪን አንባቢዎች በተለመዱ ቁልፎቻቸው ይሠራል።', keys: 'ቁልፍ', action: 'የሚያደርገው',
    tab: 'ወደ ቀጣዩ አገናኝ፣ አዝራር ወይም መስክ ይሂዱ', shiftTab: 'ወደ ኋላ ይመለሱ', enter: 'አገናኝ ይክፈቱ ወይም አዝራር ይጫኑ', space: 'አዝራር ይጫኑ ወይም ሳጥን ምልክት ያድርጉ', arrows: 'በቡድን ወይም ዝርዝር ውስጥ ባሉ አማራጮች መካከል ይንቀሳቀሱ', esc: 'ውይይቱን ወይም ምናሌውን ይዝጉ', escTwice: 'ይህን ገጽ በፍጥነት ይውጡ',
    readerHeading: 'በNVDA እና JAWS (የንባብ ሁነታ)', headings: 'ቀጣዩ ርዕስ', landmarks: 'ቀጣዩ ክፍል፦ በNVDA D፣ በJAWS R', buttons: 'ቀጣዩ አዝራር', fields: 'ቀጣዩ የቅጽ መስክ', list: 'የአገናኞችና ርዕሶች ዝርዝር፦ NVDA+F7። በJAWS፣ Insert+F6 ርዕሶችን፣ Insert+F7 አገናኞችን ያሳያል',
    newTab: '(በአዲስ ትር ይከፈታል)', chatLog: 'ውይይት', chatKeys: 'ለመላክ Enter፣ አዲስ መስመር ለመጀመር Shift እና Enter ይጫኑ።', required: 'ለመቀጠል አስፈላጊ ምርጫዎችን ይሙሉ። ስልክ ቁጥር ቁጥሮችን ብቻ ይይዛል።',
  },
  om: {
    help: 'Gargaarsa kiiboordii fi dubbistuu ekraanaa', intro: "Fuulli hundi kiiboordii fi dubbistoota ekraanaa kanneen akka NVDA fi JAWS tiin, furtuu isaanii isa baratameen ni hojjeta.", keys: 'Furtuu', action: 'Waan inni godhu',
    tab: 'Gara liinkii, qabduu yookaan dirree itti aanuutti darbi', shiftTab: 'Duubatti deebiʼi', enter: 'Liinkii bani yookaan qabduu cuqaasi', space: 'Qabduu cuqaasi yookaan saanduqa mallatteessi', arrows: 'Filannoowwan garee yookaan tarree keessa socho’i', esc: 'Haasaa yookaan menuu cufi', escTwice: 'Fuula kana dafii baʼi',
    readerHeading: 'NVDA fi JAWS keessatti (haala dubbisaa)', headings: 'Mataduree itti aanu', landmarks: 'Kutaa itti aanu: NVDA keessatti D, JAWS keessatti R', buttons: 'Qabduu itti aanu', fields: 'Dirree unkaa itti aanu', list: 'Tarree liinkii fi matadureewwanii: NVDA+F7. JAWS keessatti Insert+F6 matadureewwan, Insert+F7 liinkiiwwan',
    newTab: '(taabii haaraatti banama)', chatLog: 'Haasaa', chatKeys: 'Erguuf Enter, sarara haaraaf Shift fi Enter cuqaasi.', required: 'Itti fufuuf filannoowwan barbaachisan guuti. Lakkoofsi bilbilaa lakkoofsa qofa qaba.',
  },
  ti: {
    help: 'ሓገዝ ኪቦርድን ኣንባቢ ስክሪንን', intro: 'ነፍሲ ወከፍ ገጽ ብኪቦርድን ከም NVDA ን JAWS ን ብዝኣመሰሉ ኣንበብቲ ስክሪን በቲ ልሙድ መፍትሖም ይሰርሕ።', keys: 'መፍትሕ', action: 'ዝገብሮ',
    tab: 'ናብ ዝቕጽል መላግቦ፣ መጠወቒ ወይ ሳጹን ኪዱ', shiftTab: 'ንድሕሪት ተመለሱ', enter: 'መላግቦ ክፈቱ ወይ መጠወቒ ጠውቑ', space: 'መጠወቒ ጠውቑ ወይ ሳጹን ምልክት ግበሩ', arrows: 'ኣብ ጉጅለ ወይ ዝርዝር ኣብ መንጎ ኣማራጺታት ተንቀሳቐሱ', esc: 'ዕላል ወይ መኑ ዕጸዉ', escTwice: 'ነዚ ገጽ ብቕልጡፍ ውጹ',
    readerHeading: 'ኣብ NVDA ን JAWS ን (ኩነታት ንባብ)', headings: 'ዝቕጽል ኣርእስቲ', landmarks: 'ዝቕጽል ክፍሊ፦ ኣብ NVDA D፣ ኣብ JAWS R', buttons: 'ዝቕጽል መጠወቒ', fields: 'ዝቕጽል ናይ ቅጥዒ ሳጹን', list: 'ዝርዝር መላግቦታትን ኣርእስትታትን፦ NVDA+F7። ኣብ JAWS፣ Insert+F6 ኣርእስትታት፣ Insert+F7 መላግቦታት',
    newTab: '(ኣብ ሓድሽ ታብ ይኽፈት)', chatLog: 'ዕላል', chatKeys: 'ንምልኣኽ Enter፣ ንሓድሽ መስመር Shift ን Enter ን ጠውቑ።', required: 'ንምቕጻል ዘድልዩ ምርጫታት ምልኡ። ቁጽሪ ተለፎን ቁጽሪታት ጥራይ ይሕዝ።',
  },
  ar: {
    help: 'مساعدة لوحة المفاتيح وقارئ الشاشة', intro: 'تعمل كل صفحة بلوحة المفاتيح ومع قارئات الشاشة مثل NVDA وJAWS باستخدام مفاتيحها المعتادة.', keys: 'المفتاح', action: 'ما يفعله',
    tab: 'الانتقال إلى الرابط أو الزر أو الحقل التالي', shiftTab: 'الرجوع', enter: 'فتح رابط أو الضغط على زر', space: 'الضغط على زر أو تحديد مربع', arrows: 'التنقل بين الخيارات في مجموعة أو قائمة', esc: 'إغلاق المحادثة أو القائمة', escTwice: 'مغادرة الصفحة بسرعة',
    readerHeading: 'في NVDA وJAWS (وضع القراءة)', headings: 'العنوان التالي', landmarks: 'المنطقة التالية: D في NVDA وR في JAWS', buttons: 'الزر التالي', fields: 'حقل النموذج التالي', list: 'قائمة الروابط والعناوين: NVDA+F7. في JAWS يعرض Insert+F6 العناوين وInsert+F7 الروابط',
    newTab: '(يفتح في تبويب جديد)', chatLog: 'المحادثة', chatKeys: 'اضغطي Enter للإرسال، وShift مع Enter لسطر جديد.', required: 'أكملي الاختيارات المطلوبة للمتابعة. رقم الهاتف يتكون من أرقام فقط.',
  },
}
