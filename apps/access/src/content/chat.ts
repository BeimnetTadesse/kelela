// Text for the Talk to KELELA chat panel. English and Amharic only (release languages).
// The Amharic is a machine-assisted DRAFT and must be reviewed by a native speaker before real use.
export type ChatText = {
  langLabel: string; auto: string; english: string; amharic: string
  sources: string; page: string; section: string; verified: string; published: string; undated: string
  helpful: string; notHelpful: string; wrongLanguage: string; wrongAnswer: string; thanks: string
  mic: string; micStop: string; micWorking: string; micReview: string; micUnavailable: string; micFailed: string
  listen: string; stopListening: string; noVoice: string
  preparing: string; playReady: string; readFailed: string; readNote: string
  suggestedHeading: string; suggested: string[]
  unavailable: string; thinking: string
  scopeHeading: string; scopeBody: string
}

export const chatEn: ChatText = {
  langLabel: 'Answer language', auto: 'Match my message', english: 'English', amharic: 'አማርኛ (Amharic)',
  sources: 'Sources', page: 'page', section: 'section', verified: 'last verified', published: 'published', undated: 'undated',
  helpful: 'Helpful', notHelpful: 'Not helpful', wrongLanguage: 'Wrong language', wrongAnswer: 'Wrong answer', thanks: 'Thank you. This only records the kind of problem, not your question.',
  mic: 'Speak your question', micStop: 'Stop recording', micWorking: 'Turning speech into text…',
  micReview: 'Check the words below and fix any mistakes before you ask. Nothing was sent as a question yet, and the recording was not saved.',
  micUnavailable: 'Voice input is not available on this device or browser. You can type instead.',
  micFailed: 'Voice input did not work. Please type your question.',
  listen: 'Read this answer aloud', stopListening: 'Stop reading', noVoice: 'Reading aloud is not available in this language on this device.',
  preparing: 'Preparing the audio…', playReady: 'Press to play', readFailed: 'Reading aloud did not work. Please try again.', readNote: 'The answer text is sent to Google to make the audio.',
  suggestedHeading: 'Questions you can ask (no personal details needed)',
  suggested: ['What can a health worker do for a survivor of sexual violence?', 'What is online abuse and what can a person do about it?', 'What does a counsellor do in a one stop centre?'],
  unavailable: 'The assistant cannot answer right now. Please try again in a moment.', thinking: 'Looking at the sources…',
  scopeHeading: 'What this assistant is for',
  scopeBody: 'Questions about KELELA and how to use it, and about gender-based violence, online abuse, supporting survivors, reporting, and related laws in Ethiopia. It cannot help with other topics.',
}

export const chatAm: ChatText = {
  langLabel: 'የመልስ ቋንቋ', auto: 'ከመልእክቴ ጋር ተመሳሳይ', english: 'English', amharic: 'አማርኛ',
  sources: 'ምንጮች', page: 'ገጽ', section: 'ክፍል', verified: 'መጨረሻ የተረጋገጠው', published: 'የታተመው', undated: 'ቀን የለውም',
  helpful: 'ጠቃሚ ነበር', notHelpful: 'ጠቃሚ አልነበረም', wrongLanguage: 'የተሳሳተ ቋንቋ', wrongAnswer: 'የተሳሳተ መልስ', thanks: 'አመሰግናለሁ። ይህ የችግሩን ዓይነት ብቻ ይመዘግባል፤ ጥያቄዎን አይመዘግብም።',
  mic: 'ጥያቄዎን ይናገሩ', micStop: 'ቀረጻውን አቁም', micWorking: 'ንግግርን ወደ ጽሑፍ በመቀየር ላይ…',
  micReview: 'ከመጠየቅዎ በፊት ከታች ያሉትን ቃላት ይመልከቱ፤ ስህተት ካለ ያስተካክሉ። እስካሁን እንደ ጥያቄ አልተላከም፤ ቀረጻውም አልተቀመጠም።',
  micUnavailable: 'የድምጽ ግብዓት በዚህ መሣሪያ ወይም ማሰሻ ላይ አይሰራም። መጻፍ ይችላሉ።',
  micFailed: 'የድምጽ ግብዓት አልሰራም። እባክዎ ጥያቄዎን ይጻፉ።',
  listen: 'መልሱን ጮክ ብሎ አንብብ', stopListening: 'ማንበብ አቁም', noVoice: 'በዚህ ቋንቋ ጮክ ብሎ ማንበብ በዚህ መሣሪያ ላይ አይገኝም።',
  preparing: 'ድምጹን በማዘጋጀት ላይ…', playReady: 'ለማጫወት ይጫኑ', readFailed: 'ጮክ ብሎ ማንበብ አልሰራም። እባክዎ እንደገና ይሞክሩ።', readNote: 'ድምጹን ለመሥራት የመልሱ ጽሑፍ ወደ Google ይላካል።',
  suggestedHeading: 'መጠየቅ የሚችሏቸው ጥያቄዎች (የግል መረጃ አያስፈልግም)',
  suggested: ['ወሲባዊ ጥቃት ለደረሰበት ሰው የጤና ባለሙያ ምን ማድረግ ይችላል?', 'በመስመር ላይ የሚደርስ ጥቃት ምንድን ነው፤ ሰውስ ምን ማድረግ ይችላል?', 'በአንድ ማዕከል ውስጥ አማካሪ ምን ይሠራል?'],
  unavailable: 'ረዳቱ አሁን መልስ መስጠት አልቻለም። እባክዎ ትንሽ ቆይተው ይሞክሩ።', thinking: 'ምንጮቹን በመመልከት ላይ…',
  scopeHeading: 'ይህ ረዳት ለምን ነው',
  scopeBody: 'ስለ ኬለላና አጠቃቀሙ፣ እንዲሁም በጾታ ላይ የተመሠረተ ጥቃት፣ የመስመር ላይ ጥቃት፣ ተጎጂዎችን ስለመደገፍ፣ ስለ ማሳወቅና በኢትዮጵያ ስላሉ ተዛማጅ ሕጎች ለሚነሱ ጥያቄዎች። በሌሎች ርዕሶች መርዳት አይችልም።',
}
