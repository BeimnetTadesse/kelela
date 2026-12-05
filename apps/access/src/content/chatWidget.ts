import type { Lang } from '../i18n/messages'

// Floating chat button and panel. am/om/ti/ar are DRAFT translations (not reviewed).
export type ChatWidgetText = { open: string; close: string; greeting: string; privacy: string }

export const CHAT_WIDGET: Record<Lang, ChatWidgetText> = {
  en: {
    open: 'Ask the guide', close: 'Close chat', greeting: 'Hello. Type or speak a question.',
    privacy: 'Messages stay on this screen until you press clear, or reload or leave the site. They are not saved or put in the address bar. The guide is not an emergency service.',
  },
  am: {
    open: 'መመሪያውን ይጠይቁ', close: 'ውይይቱን ዝጋ', greeting: 'ሰላም። ጥያቄዎን ይጻፉ ወይም ይናገሩ።',
    privacy: 'መልእክቶቹ እስኪያጸዱ ወይም ገጹን ዳግም እስኪጭኑ ወይም ከድረ ገጹ እስኪወጡ ድረስ በስክሪኑ ላይ ይቆያሉ። አይቀመጡም፤ በአድራሻ መስመሩም አይታዩም። መመሪያው የአስቸኳይ አገልግሎት አይደለም።',
  },
  om: {
    open: 'Qajeelcha gaafadhu', close: 'Haasaa cufi', greeting: "Akkam. Gaaffii keessan barreessaa yookaan dubbadhaa.",
    privacy: "Ergaawwan hanga haqxanitti, fuula haaromsitanitti yookaan marsariitii irraa baatanitti ekraana irra turu. Hin olkaa'aman, teessoo marsariitii keessattis hin mul'atan. Qajeelchichi tajaajila hatattamaa miti.",
  },
  ti: {
    open: 'መምርሒ ሕተቱ', close: 'ዕላል ዕጸው', greeting: 'ሰላም። ሕቶኹም ጽሓፉ ወይ ተዛረቡ።',
    privacy: 'መልእኽታት ክሳብ እትጸርግዎም፣ ገጽ እንደገና እትጽዕኑ ወይ ካብ መርበብ ሓበሬታ እትወጹ ኣብ ስክሪን ይጸንሑ። ኣይዕቀቡን፣ ኣብ መስመር ኣድራሻ’ውን ኣይረኣዩን። እቲ መምርሒ ናይ ህጹጽ ኣገልግሎት ኣይኮነን።',
  },
  ar: {
    open: 'اسألي المرشد', close: 'إغلاق المحادثة', greeting: 'مرحبًا. اكتبي سؤالك أو انطقيه.',
    privacy: 'تبقى الرسائل على الشاشة حتى تمسحيها أو تعيدي تحميل الصفحة أو تغادري الموقع. لا تُحفظ ولا تظهر في شريط العنوان. المرشد ليس خدمة طوارئ.',
  },
}
