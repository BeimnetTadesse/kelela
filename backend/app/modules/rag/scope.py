"""What the KELELA assistant is for, and how it recognises a question outside that.

In scope: the KELELA platform itself (what it is and does, how to use it, privacy, quick exit), gender-based
violence, online abuse, survivor support, reporting, and related laws in Ethiopia.
A message is OFF TOPIC only when it has none of the scope words AND the sources hold nothing close to it. A real
person may describe things in plain words ("he hit me"), so a missing keyword alone never blocks her.
The Amharic words are a DRAFT written by the project assistant: have a native speaker review them."""
import re

from app.modules.rag.relevance import score

PLAIN = [
    "health", "medical", "medicine", "worker", "counsellor", "counselor", "survivor", "case ", "examination", "treatment",
    "hit me", "hits me", "beat", "beaten", "force", "forced", "forces", "scared", "afraid", "unsafe", "hurt", "hurts", "touch",
    "touched", "threaten", "husband", "wife", "boyfriend", "girlfriend", "partner", "ex-", "abuser", "pregnan", "hospital", "doctor",
    "clinic", "nurse", "lawyer", "court", "law", "legal", "rights", "help", "support", "service", "home", "blackmail", "photos",
    "pictures", "nude", "hacked", "account", "stalk", "follow", "insult", "shout", "scream", "control", "marriage", "married",
    "child", "daughter", "girl", "woman", "women", "mother", "safe", "safety", "privacy", "private", "account", "language", "website",
    "site", "page", "button", "app", "kelela", "assistant", "guide", "exit", "leave",
    "ደበደበ", "መታኝ", "ደበደበኝ", "ፈራሁ", "ፈርቻለሁ", "አስፈራራ", "ባል", "ሚስት", "ፍቅረኛ", "ጤና", "ሕክምና", "ህክምና", "አማካሪ", "ሆስፒታል", "ሐኪም", "ሀኪም", "ክሊኒክ", "ጠበቃ", "ፍርድ ቤት", "ሕግ", "ህግ",
    "መብት", "እርዳታ", "ድጋፍ", "አገልግሎት", "ቤት", "ምስል", "ፎቶ", "ሕጻን", "ልጅ", "ሴት", "እናት", "ደህንነት", "ግላዊነት", "ቋንቋ", "ድር ጣቢያ", "ገጽ", "አዝራር", "ኬለላ", "ኬሌላ", "መመሪያ",
]
_PLAIN = re.compile("|".join(re.escape(t) for t in PLAIN), re.I)
GREETING = re.compile(
    r"^\s*(hi|hello|hey|hiya|good\s+(morning|afternoon|evening)|selam|salam|ሰላም|ሄሎ|እንደምን\s*\S*|ጤና ይስጥልኝ|who are you|what can you do|what are you|what is this|"
    r"ማን ነህ|ማን ነሽ|ምን ትችላለህ|ምን ትችላለች|ምን ማድረግ ትችላለህ)\W*$", re.I)


def has_scope_words(text: str) -> bool:
    return score(text) >= 1 or bool(_PLAIN.search(text))


def is_greeting(text: str) -> bool:
    return bool(GREETING.match(text))
