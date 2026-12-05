import type { Lang } from '../i18n/messages'

// Online abuse tools and the app page. am/om/ti/ar are DRAFT translations (not reviewed).
export type OnlineText = {
  tabNow: string
  tabReport: string
  tabRecord: string
  tabSecure: string
  done: string
  reportHeading: string
  reportFirst: string
  leaves: string
  open: string
  wMeta: string
  wWhatsapp: string
  wTelegram: string
  wOther: string
  imagesHeading: string
  adult: string
  child: string
  imagesNote: string
  recordHeading: string
  recordNote: string
  recordWarn: string
  when: string
  where: string
  who: string
  what: string
  add: string
  entries: string
  remove: string
  download: string
  copy: string
  copied: string
  clearAll: string
  secureHeading: string
  secureWarn: string
  secure: string[]
  appHeading: string
  appText: string
  appButton: string
  getApp: string
  appSoon: string
  appPlanned: string
  appFeatures: string[]
  appMeanwhile: string
}

export const ONLINE: Record<Lang, OnlineText> = {
  en: {
    tabNow: 'What to do now',
    tabReport: 'Report it',
    tabRecord: 'Keep a record',
    tabSecure: 'Secure my accounts',
    done: 'done',
    reportHeading: 'Report on the platform',
    reportFirst: 'If it is safe, take screenshots before you block or report.',
    leaves: 'These links open another website. It will appear in your browser history.',
    open: 'Open official help',
    wMeta: 'Use “Report” on the message, post or profile. The help centre explains each case.',
    wWhatsapp: 'Open the chat, choose Block, then “Report and block”. WhatsApp receives recent messages from that chat.',
    wTelegram: 'Press and hold the message (right-click on a computer), then choose Report.',
    wOther: 'Use Report on the post, message or profile.',
    imagesHeading: 'Stop intimate images spreading',
    adult: 'I was 18 or older in the picture',
    child: 'I was under 18 in the picture',
    imagesNote: 'Free services run by other organisations. Your picture stays on your device; only a digital fingerprint of it is shared with participating platforms. Not every site or app takes part.',
    recordHeading: 'Write down what happens',
    recordNote: 'A dated record can help when you report. It stays on this screen and is never sent to KELELA.',
    recordWarn: 'Do not paste private pictures or passwords. A downloaded file stays on this device, where others may see it. Your notes are lost if you leave this page.',
    when: 'Date and time',
    where: 'App or website',
    who: 'Their account name or link',
    what: 'What happened',
    add: 'Add to record',
    entries: 'Your record',
    remove: 'Remove',
    download: 'Download',
    copy: 'Copy',
    copied: 'Copied',
    clearAll: 'Clear all',
    secureHeading: 'Make your accounts harder to get into',
    secureWarn: 'Changing settings can alert someone who is watching. Do this only when it is safe, from a device they cannot reach.',
    secure: ['Change the password to a new one you do not use elsewhere', 'Turn on two-step verification', 'Sign out devices and sessions you do not recognise', 'Check the recovery email and phone number are yours', 'Limit who can see your posts, number and location', 'Remove apps you do not recognise or no longer use'],
    appHeading: 'Coming in the mobile app',
    appText: 'Saving screenshots of threats safely is planned for the KELELA app. It is not available yet.',
    appButton: 'About the app',
    getApp: 'Get the App',
    appSoon: 'The KELELA mobile app is not available yet.',
    appPlanned: 'Planned for the app',
    appFeatures: ['Save screenshots of threats and blackmail', 'Keep your record of events in one place', 'Reach Get help now quickly'],
    appMeanwhile: 'Until then, you can use the web tools.',
  },
  am: {
    tabNow: 'አሁን ምን ላድርግ',
    tabReport: 'ሪፖርት አድርግ',
    tabRecord: 'መዝገብ ያዝ',
    tabSecure: 'መለያዎቼን ልጠብቅ',
    done: 'ተከናውኗል',
    reportHeading: 'በመድረኩ ላይ ሪፖርት ያድርጉ',
    reportFirst: 'አስተማማኝ ከሆነ ከማገድዎ ወይም ሪፖርት ከማድረግዎ በፊት ቅጽበታዊ ገጽ እይታ ይውሰዱ።',
    leaves: 'እነዚህ አገናኞች ሌላ ድረ ገጽ ይከፍታሉ። በአሳሽ ታሪክዎ ውስጥ ይታያል።',
    open: 'ኦፊሴላዊ እገዛ ክፈት',
    wMeta: 'በመልእክቱ፣ በልጥፉ ወይም በመገለጫው ላይ «Report» ይጠቀሙ። የእገዛ ማዕከሉ እያንዳንዱን ሁኔታ ያብራራል።',
    wWhatsapp: 'ውይይቱን ከፍተው Block ከዚያም «Report and block» ይምረጡ። WhatsApp ከዚያ ውይይት የቅርብ መልእክቶችን ይቀበላል።',
    wTelegram: 'መልእክቱን ተጭነው ይያዙ (በኮምፒውተር ላይ ቀኝ ጠቅ ያድርጉ)፤ ከዚያ Report ይምረጡ።',
    wOther: 'በልጥፉ፣ በመልእክቱ ወይም በመገለጫው ላይ Report ይጠቀሙ።',
    imagesHeading: 'የግል ምስሎች እንዳይሰራጩ ያድርጉ',
    adult: 'በምስሉ ውስጥ 18 ዓመት ወይም ከዚያ በላይ ነበርኩ',
    child: 'በምስሉ ውስጥ ከ18 ዓመት በታች ነበርኩ',
    imagesNote: 'በሌሎች ድርጅቶች የሚሰጡ ነፃ አገልግሎቶች ናቸው። ምስልዎ በመሣሪያዎ ላይ ይቀራል፤ የምስሉ ዲጂታል አሻራ ብቻ ከተሳታፊ መድረኮች ጋር ይጋራል። ሁሉም ድረ ገጽ ወይም መተግበሪያ አይሳተፍም።',
    recordHeading: 'የሚሆነውን ይጻፉ',
    recordNote: 'ቀን ያለው መዝገብ ሪፖርት ሲያደርጉ ሊረዳ ይችላል። በዚህ ስክሪን ላይ ብቻ ይቆያል፤ ወደ ኬለላ አይላክም።',
    recordWarn: 'የግል ምስሎችን ወይም የይለፍ ቃሎችን አይለጥፉ። የወረደ ፋይል በዚህ መሣሪያ ላይ ይቀራል፤ ሌሎች ሊያዩት ይችላሉ። ከዚህ ገጽ ከወጡ ማስታወሻዎ ይጠፋል።',
    when: 'ቀንና ሰዓት',
    where: 'መተግበሪያ ወይም ድረ ገጽ',
    who: 'የእነሱ መለያ ስም ወይም አገናኝ',
    what: 'ምን ተከሰተ',
    add: 'ወደ መዝገብ ጨምር',
    entries: 'መዝገብዎ',
    remove: 'አስወግድ',
    download: 'አውርድ',
    copy: 'ቅዳ',
    copied: 'ተቀድቷል',
    clearAll: 'ሁሉንም አጽዳ',
    secureHeading: 'ወደ መለያዎችዎ መግባትን ያክብዱ',
    secureWarn: 'ቅንብሮችን መቀየር የሚከታተልዎትን ሰው ሊያስጠነቅቅ ይችላል። አስተማማኝ ሲሆን ብቻ፣ እነሱ በማይደርሱበት መሣሪያ ያድርጉት።',
    secure: ['የይለፍ ቃሉን ሌላ ቦታ በማይጠቀሙበት አዲስ ይቀይሩ', 'ባለሁለት ደረጃ ማረጋገጫ ያብሩ', 'የማያውቋቸውን መሣሪያዎችና ክፍለ ጊዜዎች ያስወጡ', 'የመልሶ ማግኛ ኢሜይልና ስልክ የእርስዎ መሆናቸውን ያረጋግጡ', 'ልጥፎችዎን፣ ቁጥርዎንና አካባቢዎን ማን እንደሚያይ ይገድቡ', 'የማያውቋቸውን ወይም የማይጠቀሙባቸውን መተግበሪያዎች ያስወግዱ'],
    appHeading: 'በሞባይል መተግበሪያው ይመጣል',
    appText: 'የዛቻ ቅጽበታዊ ገጽ እይታዎችን በደህና ማስቀመጥ ለኬለላ መተግበሪያ ታቅዷል። ገና አይገኝም።',
    appButton: 'ስለ መተግበሪያው',
    getApp: 'መተግበሪያውን ያግኙ',
    appSoon: 'የኬለላ ሞባይል መተግበሪያ ገና አይገኝም።',
    appPlanned: 'ለመተግበሪያው የታቀዱ',
    appFeatures: ['የዛቻና የማስፈራሪያ ቅጽበታዊ ገጽ እይታዎችን ማስቀመጥ', 'የክስተቶች መዝገብዎን በአንድ ቦታ መያዝ', '«አሁን እርዳታ ያግኙ»ን በፍጥነት መድረስ'],
    appMeanwhile: 'እስከዚያ ድረስ የድረ ገጹን መሣሪያዎች መጠቀም ይችላሉ።',
  },
  om: {
    tabNow: 'Amma maal gochuu',
    tabReport: 'Gabaasi',
    tabRecord: 'Galmee qabadhu',
    tabSecure: 'Herrega koo eegi',
    done: 'xumurame',
    reportHeading: 'Waltajjii irratti gabaasi',
    reportFirst: 'Yoo nagaa ta\'e, osoo hin ugguriin yookaan hin gabaasiin dura suuraa ekraanaa fudhadhu.',
    leaves: 'Liinkiiwwan kun marsariitii biraa banu. Seenaa biraawzarii kee keessatti ni mulʼata.',
    open: 'Gargaarsa seera qabeessa bani',
    wMeta: 'Ergaa, barreeffama yookaan piroofaayilii irratti “Report” fayyadami. Wiirtuun gargaarsaa haala hunda ibsa.',
    wWhatsapp: 'Haasaa bani, Block filadhu, sana booda “Report and block”. WhatsApp ergaawwan dhihoo haasaa sanaa ni fudhata.',
    wTelegram: 'Ergaa tuqii qabi (kompiitara irratti mirga cuqaasi), sana booda Report filadhu.',
    wOther: 'Barreeffama, ergaa yookaan piroofaayilii irratti Report fayyadami.',
    imagesHeading: 'Suuraan dhuunfaa akka hin faca’ne dhorki',
    adult: 'Suuraa irratti umriin koo 18 fi isaa ol ture',
    child: 'Suuraa irratti umriin koo 18 gadi ture',
    imagesNote: 'Tajaajiloota bilisaa dhaabbilee biraatiin kennaman dha. Suuraan kee meeshaa kee irra tura; ashaaraan dijitaalaa isaa qofti waltajjiiwwan hirmaatan waliin qoodama. Marsariitiin yookaan appiin hundi hin hirmaatu.',
    recordHeading: 'Waan taʼu barreessi',
    recordNote: 'Galmeen guyyaa qabu yeroo gabaaftu gargaaruu dandaʼa. Ekraana kana irra qofa tura; gara KELELA hin ergamu.',
    recordWarn: 'Suuraa dhuunfaa yookaan jecha icciitii itti hin maxxansiin. Faayilli buufame meeshaa kana irra tura, namoonni biraa arguu dandaʼu. Fuula kanaa yoo baate yaadannoon kee ni bada.',
    when: 'Guyyaa fi saʼaatii',
    where: 'Appii yookaan marsariitii',
    who: 'Maqaa herrega yookaan liinkii isaanii',
    what: 'Maaltu taʼe',
    add: 'Galmeetti dabali',
    entries: 'Galmee kee',
    remove: 'Haqi',
    download: 'Buufadhu',
    copy: 'Garagalchi',
    copied: 'Garagalfameera',
    clearAll: 'Hunda haqi',
    secureHeading: 'Herrega kee seenuun akka rakkisu godhi',
    secureWarn: 'Qindaa’ina jijjiiruun nama si hordofu dammaqsuu dandaʼa. Yeroo nagaa ta\'u qofa, meeshaa isaan bira hin geenyeen raawwadhu.',
    secure: ['Jecha icciitii bakka biraatti hin fayyadamne haaraatti jijjiiri', 'Mirkaneessa tarkaanfii lamaa bani', 'Meeshaalee fi seensa hin beekne keessaa baasi', 'Imeelii fi bilbilli deebisanii argachuu kan kee taʼuu mirkaneessi', 'Eenyu barreeffama, lakkoofsa fi bakka kee akka argu daangessi', 'Appiiwwan hin beekne yookaan hin fayyadamne haqi'],
    appHeading: 'Appii mobaayilaa keessatti dhufa',
    appText: 'Suuraa ekraanaa doorsisaa nagaan olkaaʼuun appii KELELAtiif karoorfameera. Ammatti hin jiru.',
    appButton: 'Waaʼee appichaa',
    getApp: 'Appii argadhu',
    appSoon: 'Appiin mobaayilaa KELELA ammatti hin jiru.',
    appPlanned: 'Appiif kan karoorfame',
    appFeatures: ['Suuraa ekraanaa doorsisaa fi black-meelii olkaaʼuu', 'Galmee taateewwan keetii bakka tokkotti qabachuu', '“Amma gargaarsa argadhu” dafanii bira gahuu'],
    appMeanwhile: 'Hanga sanatti meeshaalee marsariitii fayyadamuu dandeessa.',
  },
  ti: {
    tabNow: 'ሕጂ እንታይ ክገብር',
    tabReport: 'ጸብጽብ',
    tabRecord: 'መዝገብ ሓዝ',
    tabSecure: 'ኣካውንተይ ሓልዉ',
    done: 'ተፈጺሙ',
    reportHeading: 'ኣብቲ መድረኽ ጸብጽቡ',
    reportFirst: 'ውሑስ እንተኾይኑ ቅድሚ ምዕጋትኩም ወይ ምጽብጻብኩም ስክሪንሾት ውሰዱ።',
    leaves: 'እዞም መላግቦታት ካልእ መርበብ ሓበሬታ ይኸፍቱ። ኣብ ታሪኽ ብራውዘርኩም ይረአ።',
    open: 'ወግዓዊ ሓገዝ ክፈት',
    wMeta: 'ኣብቲ መልእኽቲ፣ ፖስት ወይ ፕሮፋይል «Report» ተጠቐሙ። ማእከል ሓገዝ ነፍሲ ወከፍ ኩነታት ይገልጽ።',
    wWhatsapp: 'ቻት ከፊትኩም Block ድሕሪኡ «Report and block» ምረጹ። WhatsApp ካብቲ ቻት ናይ ቀረባ መልእኽትታት ይቕበል።',
    wTelegram: 'መልእኽቲ ጠዊቕኩም ሓዙ (ኣብ ኮምፒተር የማን ጠውቑ)፣ ድሕሪኡ Report ምረጹ።',
    wOther: 'ኣብ ፖስት፣ መልእኽቲ ወይ ፕሮፋይል Report ተጠቐሙ።',
    imagesHeading: 'ውልቃዊ ስእልታት ከይዝርግሑ ኣቋርጹ',
    adult: 'ኣብቲ ስእሊ 18 ዓመትን ልዕሊኡን ነይረ',
    child: 'ኣብቲ ስእሊ ትሕቲ 18 ዓመት ነይረ',
    imagesNote: 'ብካልኦት ትካላት ዝወሃቡ ነጻ ኣገልግሎታት እዮም። ስእልኹም ኣብ መሳርሒኹም ይተርፍ፤ ዲጂታላዊ ኣሰር ጥራይ ምስ ዝሳተፉ መድረኻት ይካፈል። ኩሉ መርበብ ወይ ኣፕ ኣይሳተፍን።',
    recordHeading: 'ዘጋጥም ጽሓፉ',
    recordNote: 'ዕለት ዘለዎ መዝገብ ኣብ እዋን ጸብጻብ ክሕግዝ ይኽእል። ኣብዚ ስክሪን ጥራይ ይጸንሕ፤ ናብ KELELA ኣይለኣኽን።',
    recordWarn: 'ውልቃዊ ስእልታት ወይ ናይ ምስጢር ቃላት ኣይትለጥፉ። ዝወረደ ፋይል ኣብዚ መሳርሒ ይተርፍ፣ ካልኦት ክርእይዎ ይኽእሉ። ካብዚ ገጽ እንተወጺእኩም ማስታወሻኹም ይጠፍእ።',
    when: 'ዕለትን ሰዓትን',
    where: 'ኣፕ ወይ መርበብ ሓበሬታ',
    who: 'ስም ኣካውንት ወይ መላግቦኦም',
    what: 'እንታይ ኣጋጠመ',
    add: 'ናብ መዝገብ ወስኽ',
    entries: 'መዝገብኩም',
    remove: 'ኣወግድ',
    download: 'ኣውርድ',
    copy: 'ቅዳሕ',
    copied: 'ተቐዲሑ',
    clearAll: 'ኩሉ ጽረግ',
    secureHeading: 'ናብ ኣካውንትኩም ምእታው ኣኽብዱ',
    secureWarn: 'ቅጥዕታት ምቕያር ንዝከታተለኩም ሰብ ከጠንቅቖ ይኽእል። ውሑስ ምስ ዝኸውን ጥራይ፣ ብዘይበጽሕዎ መሳርሒ ግበርዎ።',
    secure: ['ናይ ምስጢር ቃል ኣብ ካልእ ዘይትጥቀሙሉ ሓድሽ ቀይሩ', 'ናይ ክልተ ደረጃ ምርግጋጽ ኣብርሁ', 'ዘይትፈልጥዎም መሳርሒታትን ክፍለ ግዜታትን ኣውጽኡ', 'ናይ ምምላስ ኢመይልን ስልክን ናትኩም ምዃኑ ኣረጋግጹ', 'ፖስትኩም፣ ቁጽርኩምን ቦታኹምን መን ከም ዝርኢ ደርቱ', 'ዘይትፈልጥዎም ወይ ዘይትጥቀሙሎም ኣፕታት ኣወግዱ'],
    appHeading: 'ኣብ ሞባይል ኣፕ ይመጽእ',
    appText: 'ስክሪንሾት ምፍርራሕ ብውሑስ ምዕቃብ ንKELELA ኣፕ ተመዲቡ ኣሎ። ሕጂ ኣይርከብን።',
    appButton: 'ብዛዕባ እቲ ኣፕ',
    getApp: 'ኣፕ ርኸቡ',
    appSoon: 'ናይ KELELA ሞባይል ኣፕ ገና ኣይርከብን።',
    appPlanned: 'ንኣፕ ዝተመደቡ',
    appFeatures: ['ስክሪንሾት ምፍርራሕን ብላክሜይልን ምዕቃብ', 'መዝገብ ፍጻመታትኩም ኣብ ሓደ ቦታ ምሓዝ', 'ናብ «ሕጂ ሓገዝ ርኸቡ» ቀልጢፍካ ምብጻሕ'],
    appMeanwhile: 'ክሳብ ሽዑ ናይ መርበብ መሳርሒታት ክትጥቀሙ ትኽእሉ።',
  },
  ar: {
    tabNow: 'ماذا أفعل الآن',
    tabReport: 'الإبلاغ',
    tabRecord: 'احتفظي بسجل',
    tabSecure: 'تأمين حساباتي',
    done: 'تم',
    reportHeading: 'أبلغي على المنصة',
    reportFirst: 'إذا كان ذلك آمنًا، التقطي صورًا للشاشة قبل الحظر أو الإبلاغ.',
    leaves: 'تفتح هذه الروابط موقعًا آخر، وسيظهر في سجل متصفحك.',
    open: 'فتح المساعدة الرسمية',
    wMeta: 'استخدمي «Report» على الرسالة أو المنشور أو الحساب. يشرح مركز المساعدة كل حالة.',
    wWhatsapp: 'افتحي المحادثة واختاري Block ثم «Report and block». يتلقى WhatsApp الرسائل الأخيرة من تلك المحادثة.',
    wTelegram: 'اضغطي مطولًا على الرسالة (أو زر الفأرة الأيمن على الحاسوب) ثم اختاري Report.',
    wOther: 'استخدمي Report على المنشور أو الرسالة أو الحساب.',
    imagesHeading: 'أوقفي انتشار الصور الحميمة',
    adult: 'كان عمري 18 عامًا أو أكثر في الصورة',
    child: 'كان عمري أقل من 18 عامًا في الصورة',
    imagesNote: 'خدمات مجانية تديرها منظمات أخرى. تبقى صورتك على جهازك، ولا تُشارك مع المنصات المشاركة إلا بصمتها الرقمية. لا تشارك كل المواقع والتطبيقات.',
    recordHeading: 'دوّني ما يحدث',
    recordNote: 'السجل المؤرخ قد يساعدك عند الإبلاغ. يبقى على هذه الشاشة ولا يُرسل أبدًا إلى KELELA.',
    recordWarn: 'لا تلصقي صورًا خاصة أو كلمات مرور. الملف الذي تنزلينه يبقى على هذا الجهاز وقد يراه آخرون. تضيع ملاحظاتك إذا غادرت هذه الصفحة.',
    when: 'التاريخ والوقت',
    where: 'التطبيق أو الموقع',
    who: 'اسم حسابهم أو رابطه',
    what: 'ماذا حدث',
    add: 'أضيفي إلى السجل',
    entries: 'سجلك',
    remove: 'حذف',
    download: 'تنزيل',
    copy: 'نسخ',
    copied: 'تم النسخ',
    clearAll: 'مسح الكل',
    secureHeading: 'صعّبي الدخول إلى حساباتك',
    secureWarn: 'تغيير الإعدادات قد ينبه من يراقبك. افعلي ذلك فقط عندما يكون آمنًا ومن جهاز لا يصل إليه.',
    secure: ['غيّري كلمة المرور إلى كلمة جديدة لا تستخدمينها في مكان آخر', 'فعّلي التحقق بخطوتين', 'سجّلي الخروج من الأجهزة والجلسات التي لا تعرفينها', 'تأكدي أن بريد الاسترداد ورقم الهاتف يخصانك', 'حددي من يرى منشوراتك ورقمك وموقعك', 'احذفي التطبيقات التي لا تعرفينها أو لم تعودي تستخدمينها'],
    appHeading: 'قريبًا في تطبيق الهاتف',
    appText: 'حفظ صور شاشة التهديدات بأمان مخطط له في تطبيق KELELA. وهو غير متاح بعد.',
    appButton: 'عن التطبيق',
    getApp: 'احصلي على التطبيق',
    appSoon: 'تطبيق KELELA للهاتف غير متاح بعد.',
    appPlanned: 'المخطط للتطبيق',
    appFeatures: ['حفظ صور شاشة التهديدات والابتزاز', 'الاحتفاظ بسجل الأحداث في مكان واحد', 'الوصول السريع إلى «احصلي على المساعدة الآن»'],
    appMeanwhile: 'حتى ذلك الحين يمكنك استخدام أدوات الموقع.',
  },
}
