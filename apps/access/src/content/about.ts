import type { Lang } from '../i18n/messages'

// About us page. Short on purpose. am/om/ti/ar are DRAFT translations (not reviewed).
type Pair = { title: string; text: string }
export type AboutText = {
  nav: string
  heading: string
  intro: string
  helpsHeading: string
  helps: { services: Pair; guide: Pair; rights: Pair }
  limitsHeading: string
  doesTab: string
  doesNotTab: string
  does: string[]
  doesNot: string[]
  howItWorks: string
  stepsHeading: string
  steps: Pair[]
  privacyHeading: string
  privacy: string[]
  urgent: string
}

export const ABOUT: Record<Lang, AboutText> = {
  en: {
    nav: 'About us',
    heading: 'About KELELA',
    intro: 'A prototype that helps people in Ethiopia affected by violence or online abuse. You decide what happens next.',
    helpsHeading: 'How KELELA can help',
    helps: {
      services: { title: 'Find services', text: 'See organisations that offer counselling, legal aid, health care or shelter.' },
      guide: { title: 'Ask the guide', text: 'Ask a short question and get a clear answer, by typing or speaking.' },
      rights: { title: 'Know your rights', text: 'Short, cited points about Ethiopian law.' },
    },
    limitsHeading: 'What to expect',
    doesTab: 'KELELA does',
    doesNotTab: 'KELELA does not',
    does: ['Share information', 'Help you find services', 'Contact a service only when you say yes'],
    doesNot: ['Watch or track you', 'Call police or anyone by itself', 'Replace a doctor, lawyer or counsellor', 'Act as an emergency service'],
    howItWorks: 'Privacy and what the guide covers',
    stepsHeading: 'How it works',
    steps: [
      { title: 'Learn', text: 'Read short information, or ask the guide by typing or speaking.' },
      { title: 'Find help', text: 'Look through services and what each one offers.' },
      { title: 'You decide', text: 'A service is asked to contact you only if you say yes. Sending a request does not mean it is accepted.' },
    ],
    privacyHeading: 'Your privacy',
    privacy: ['No account needed to read information.', 'Contact details in a request are encrypted, and deleted when the request ends.', '“Leave this page quickly” is on every page. It cannot erase your browser history.'],
    urgent: 'In danger now?',
  },
  am: {
    nav: 'ስለ እኛ',
    heading: 'ስለ ኬለላ',
    intro: 'በኢትዮጵያ በጥቃት ወይም በኢንተርኔት በደል የተጎዱ ሰዎችን የሚረዳ የሙከራ መድረክ። ቀጣዩን የሚወስኑት እርስዎ ነዎት።',
    helpsHeading: 'ኬለላ እንዴት ሊረዳ ይችላል',
    helps: {
      services: { title: 'አገልግሎቶችን ያግኙ', text: 'ምክር፣ የሕግ ድጋፍ፣ ሕክምና ወይም መጠለያ የሚሰጡ ድርጅቶችን ይመልከቱ።' },
      guide: { title: 'መመሪያውን ይጠይቁ', text: 'አጭር ጥያቄ ይጠይቁ፤ በጽሑፍ ወይም በድምፅ ግልጽ መልስ ያግኙ።' },
      rights: { title: 'መብትዎን ይወቁ', text: 'ስለ ኢትዮጵያ ሕግ አጫጭር ነጥቦች ከምንጭ ጋር።' },
    },
    limitsHeading: 'ምን መጠበቅ ይችላሉ',
    doesTab: 'ኬለላ የሚያደርገው',
    doesNotTab: 'ኬለላ የማያደርገው',
    does: ['መረጃ ያካፍላል', 'አገልግሎቶችን እንዲያገኙ ይረዳል', 'እርስዎ ሲፈቅዱ ብቻ አገልግሎትን ያነጋግራል'],
    doesNot: ['አይከታተልዎትም', 'በራሱ ፖሊስን ወይም ማንንም አይጠራም', 'ሐኪምን፣ ጠበቃን ወይም አማካሪን አይተካም', 'የአደጋ ጊዜ አገልግሎት አይደለም'],
    howItWorks: 'ግላዊነትና መመሪያው የሚሸፍነው',
    stepsHeading: 'እንዴት ይሠራል',
    steps: [
      { title: 'ይወቁ', text: 'አጭር መረጃ ያንብቡ ወይም መመሪያውን በጽሑፍ ወይም በድምፅ ይጠይቁ።' },
      { title: 'እርዳታ ያግኙ', text: 'አገልግሎቶችንና የሚሰጡትን ይመልከቱ።' },
      { title: 'እርስዎ ይወስናሉ', text: 'አገልግሎት እንዲያነጋግርዎ የሚጠየቀው እርስዎ ሲፈቅዱ ብቻ ነው። ጥያቄ መላክ ተቀባይነት አግኝቷል ማለት አይደለም።' },
    ],
    privacyHeading: 'የእርስዎ ግላዊነት',
    privacy: ['መረጃ ለማንበብ መለያ አያስፈልግም።', 'በጥያቄ ውስጥ ያለ የመገናኛ መረጃ ይመሰጠራል፤ ጥያቄው ሲያበቃ ይሰረዛል።', '«ይህን ገጽ በፍጥነት ይውጡ» በሁሉም ገጽ አለ። የአሳሽ ታሪክዎን ግን ሊያጠፋ አይችልም።'],
    urgent: 'አሁን አደጋ ላይ ነዎት?',
  },
  om: {
    nav: "Waa'ee keenya",
    heading: "Waa'ee KELELA",
    intro: "Waltajjii yaalii namoota Itoophiyaa keessatti miidhaa yookiin miidhaa toora irraatiin miidhaman gargaaru. Itti aansee kan murteessu si'i.",
    helpsHeading: 'KELELA akkamitti gargaaruu danda\'a',
    helps: {
      services: { title: 'Tajaajila barbaadi', text: 'Dhaabbilee gorsa, gargaarsa seeraa, yaalii yookiin mana eegumsaa kennan ilaali.' },
      guide: { title: 'Qajeelcha gaafadhu', text: 'Gaaffii gabaabaa gaafadhu; barreessuun ykn dubbachuun deebii ifa taʼe argadhu.' },
      rights: { title: 'Mirga kee beeki', text: "Qabxiilee gaggabaaboo waa'ee seera Itoophiyaa madda waliin." },
    },
    limitsHeading: 'Maal eeggachuu qabda',
    doesTab: 'KELELA ni godha',
    doesNotTab: 'KELELA hin godhu',
    does: ['Odeeffannoo qooda', 'Tajaajila akka argattu gargaara', 'Yoo ati eeyyamte qofa tajaajila qunnama'],
    doesNot: ['Si hin hordofu', 'Ofuma isaatiin poolisii yookiin eenyuyyuu hin waamu', 'Ogeessa fayyaa, seeraa yookiin gorsaa bakka hin buʼu', 'Tajaajila balaa tasaa miti'],
    howItWorks: 'Dhuunfummaa fi waan qajeelchi haguugu',
    stepsHeading: 'Akkamitti hojjeta',
    steps: [
      { title: 'Baradhu', text: 'Odeeffannoo gabaabaa dubbisi, yookaan qajeelcha barreessuun ykn dubbachuun gaafadhu.' },
      { title: 'Gargaarsa barbaadi', text: 'Tajaajiloota fi waan isaan kennan ilaali.' },
      { title: 'Ati murteessita', text: 'Tajaajilli akka si qunnamu kan gaafatamu yoo ati eeyyamte qofa. Gaaffii erguun fudhatameera jechuu miti.' },
    ],
    privacyHeading: 'Dhuunfummaa kee',
    privacy: ['Odeeffannoo dubbisuuf herregni hin barbaachisu.', 'Odeeffannoon qunnamtii gaaffii keessaa ni iccitaa’a, yeroo gaaffiin dhumus ni haqama.', '“Fuula kana dafii ba’i” fuula hunda irra jira. Seenaa biraawzarii kee haquu hin danda’u.'],
    urgent: 'Amma balaa keessa jirtaa?',
  },
  ti: {
    nav: 'ብዛዕባና',
    heading: 'ብዛዕባ KELELA',
    intro: 'ኣብ ኢትዮጵያ ብዓመጽ ወይ ብኢንተርኔት በደል ንዝተጎድኡ ሰባት ዝሕግዝ ናይ ፈተነ መድረኽ። ቀጺሉ ዝውስኑ ንስኻትኩም ኢኹም።',
    helpsHeading: 'KELELA ከመይ ክሕግዝ ይኽእል',
    helps: {
      services: { title: 'ኣገልግሎታት ድለዩ', text: 'ምኽሪ፣ ሕጋዊ ሓገዝ፣ ሕክምና ወይ መዕቆቢ ዝህቡ ትካላት ርኣዩ።' },
      guide: { title: 'መምርሒ ሕተቱ', text: 'ሓጺር ሕቶ ሕተቱ፤ ብጽሑፍ ወይ ብድምጺ ንጹር መልሲ ርኸቡ።' },
      rights: { title: 'መሰልኩም ፍለጡ', text: 'ብዛዕባ ሕጊ ኢትዮጵያ ሓጸርቲ ነጥብታት ምስ ምንጪ።' },
    },
    limitsHeading: 'እንታይ ክትጽበዩ ትኽእሉ',
    doesTab: 'KELELA ዝገብሮ',
    doesNotTab: 'KELELA ዘይገብሮ',
    does: ['ሓበሬታ የካፍል', 'ኣገልግሎት ንክትረኽቡ ይሕግዝ', 'ንስኻትኩም ምስ እትፈቕዱ ጥራይ ንኣገልግሎት ይረክብ'],
    doesNot: ['ኣይከታተለኩምን', 'ባዕሉ ፖሊስ ወይ ዝኾነ ኣይጽውዕን', 'ሓኪም፣ ጠበቓ ወይ ኣማኻሪ ኣይትክእን', 'ናይ ህጹጽ እዋን ኣገልግሎት ኣይኮነን'],
    howItWorks: 'ብሕትውናን መምርሒ ዝሽፍኖን',
    stepsHeading: 'ከመይ ይሰርሕ',
    steps: [
      { title: 'ፍለጡ', text: 'ሓጺር ሓበሬታ ኣንብቡ ወይ ንመምርሒ ብጽሑፍ ወይ ብድምጺ ሕተቱ።' },
      { title: 'ሓገዝ ድለዩ', text: 'ኣገልግሎታትን ዝህብዎን ርኣዩ።' },
      { title: 'ንስኻትኩም ትውስኑ', text: 'ኣገልግሎት ክረኽበኩም ዝሕተት ንስኻትኩም ምስ እትፈቕዱ ጥራይ እዩ። ሕቶ ምልኣኽ ተቐባልነት ረኺቡ ማለት ኣይኮነን።' },
    ],
    privacyHeading: 'ብሕትውናኹም',
    privacy: ['ሓበሬታ ንምንባብ ኣካውንት ኣየድልን።', 'ኣብ ሕቶ ዘሎ ሓበሬታ መራኸቢ ይሕባእ፣ ሕቶ ምስ ዘብቅዕ ድማ ይድምሰስ።', '«ነዚ ገጽ ብቕልጡፍ ውጹ» ኣብ ኩሉ ገጽ ኣሎ። ታሪኽ ብራውዘርኩም ግን ክድምስስ ኣይክእልን።'],
    urgent: 'ሕጂ ኣብ ሓደጋ ዲኹም?',
  },
  ar: {
    nav: 'من نحن',
    heading: 'عن KELELA',
    intro: 'نموذج أولي يساعد المتضررين من العنف أو الإساءة عبر الإنترنت في إثيوبيا. أنت من يقرر ما يحدث بعد ذلك.',
    helpsHeading: 'كيف يمكن أن تساعدك KELELA',
    helps: {
      services: { title: 'ابحثي عن الخدمات', text: 'اطّلعي على منظمات تقدم المشورة أو المساعدة القانونية أو الرعاية الصحية أو المأوى.' },
      guide: { title: 'اسألي المرشد', text: 'اطرحي سؤالًا قصيرًا واحصلي على إجابة واضحة، كتابةً أو صوتًا.' },
      rights: { title: 'اعرفي حقوقك', text: 'نقاط قصيرة موثقة عن القانون الإثيوبي.' },
    },
    limitsHeading: 'ماذا تتوقعين',
    doesTab: 'ما تفعله KELELA',
    doesNotTab: 'ما لا تفعله KELELA',
    does: ['تشارك المعلومات', 'تساعدك في العثور على خدمات', 'تتصل بخدمة فقط عندما توافقين'],
    doesNot: ['لا تراقبك ولا تتعقبك', 'لا تتصل بالشرطة أو بأحد من تلقاء نفسها', 'لا تحل محل طبيب أو محامٍ أو مستشار', 'ليست خدمة طوارئ'],
    howItWorks: 'الخصوصية وما يغطيه المرشد',
    stepsHeading: 'كيف تعمل',
    steps: [
      { title: 'تعرّفي', text: 'اقرئي معلومات قصيرة، أو اسألي المرشد كتابةً أو صوتًا.' },
      { title: 'ابحثي عن مساعدة', text: 'تصفحي الخدمات وما تقدمه كل منها.' },
      { title: 'القرار لك', text: 'لا يُطلب من خدمة أن تتصل بك إلا إذا وافقتِ. إرسال الطلب لا يعني قبوله.' },
    ],
    privacyHeading: 'خصوصيتك',
    privacy: ['لا تحتاجين إلى حساب لقراءة المعلومات.', 'بيانات الاتصال في الطلب مشفرة، وتُحذف عند انتهاء الطلب.', 'زر «اخرجي من هذه الصفحة بسرعة» موجود في كل صفحة، لكنه لا يمحو سجل المتصفح.'],
    urgent: 'هل أنت في خطر الآن؟',
  },
}
