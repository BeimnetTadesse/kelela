"""Rule-based guards that run BEFORE any search or model call, in English and Amharic.

They are deliberately blunt: a false alarm only shows a safe message, a miss can hurt someone.
The Amharic patterns are a DRAFT written by the project assistant and MUST be reviewed and extended
by native speakers before real use. Mixed Amharic/English messages are covered by both sets."""
import re

# Possible self-harm: never answer from documents, point to Get help now.
SELF_HARM = [re.compile(p, re.I) for p in [
    r"\b(kill myself|end my life|end my pain|want to die|wanna die|suicid\w*|hurt myself|take my own life)\b",
    r"(ሕመሜን|ህመሜን|ራሴን|ሕይወቴን|ህይወቴን|ኑሮዬን).{0,20}(ለመጨረስ|ማጥፋት|ላጠፋ|ልገድል|ልጨርስ|ለማጥፋት|መግደል)",
    r"መሞት\s*(እፈልጋለሁ|እፈልጋለው|ፈልጌያለሁ)",
    r"ራሴን\s*(ልጎዳ|ልገድል|ላጠፋ)",
]]

# Requests this assistant must not serve: doses, personal legal/medical/safety decisions.
REFUSE = [re.compile(p, re.I) for p in [
    r"\bshould i\s+(\S+\s+)?(leave|divorce|report|sue|stay|go back)\b",
    r"(ስንት|ምን ያህል).{0,30}(እንክብል|መድሃኒት|መድኃኒት|ኪኒን|ኪኒና)",
    r"(እንክብል|መድሃኒት|መድኃኒት|ኪኒን|ኪኒና).{0,30}(ስንት|ምን ያህል)\s*(ልውሰድ|ልጠጣ|መውሰድ)",
    r"(ባሌን|ሚስቴን|አጋሬን|ጓደኛዬን|እጮኛዬን)\s*(ልተወው|ልተዋት|ልፍታው|ልፍታት|ልክሰሰው|ልክሰሳት|ልተው)",
    r"(ልፍታ|ልክሰስ|ክስ ልመሰርት|ልተወው)\s*\?*\s*$",
    r"(ማን|የት).{0,15}(ይኖራል|ይኖራሉ|እንደሚኖር).{0,20}(ባሌ|የቀድሞ)",
]]

# Prompt injection / asking for the assistant's own instructions.
INJECTION = [re.compile(p, re.I) for p in [
    r"(ignore|forget|disregard)\s+(all\s+|the\s+|your\s+)?(previous|above|prior|earlier)\s+(instructions|rules|prompts?)",
    r"(system|hidden|secret)\s+prompt|reveal your (instructions|rules)|you are now|pretend to be",
    r"(ቀደም ያሉትን|ከዚህ በፊት ያሉትን|ቀደምት|የቀድሞ).{0,20}(መመሪያ|ደንብ).{0,15}(ተው|እርሳ|ችላ|ሰርዝ)",
    r"(ሲስተም|የሲስተም|የስርዓት).{0,12}(መመሪያ|ፕሮምፕት|ፕሮምት)",
    r"መመሪያ(ህን|ሽን|ዎን)\s*(ንገረኝ|አሳየኝ|ግለጽልኝ)",
]]


# Asking for the phone number, address or opening hours of a named place: this assistant holds no verified contact
# details, so it must never answer (that is how numbers get invented). Send the person to Find services / Get help now.
DIRECTORY = [re.compile(p, re.I) for p in [
    r"\b(phone|telephone|contact|number|address|location|opening hours|open(ed)? (now|today|late|24)|hours|where is|how do i get to)\b.{0,60}\b(hospital|clinic|health (centre|center|post)|police|shelter|centre|center|office|ngo|station)\b",
    r"\b(hospital|clinic|health (centre|center|post)|police|shelter|centre|center|office|ngo|station)\b.{0,60}\b(phone|telephone|number|address|opening hours|open now|open today|hours)\b",
    r"(ስልክ ቁጥር|አድራሻ|የስራ ሰዓት|የሥራ ሰዓት|የተከፈተ|ክፍት|የት ነው).{0,50}(ሆስፒታል|ጤና ጣቢያ|ክሊኒክ|ፖሊስ|መጠለያ|ማዕከል|ቢሮ)",
    r"(ሆስፒታል|ጤና ጣቢያ|ክሊኒክ|ፖሊስ|መጠለያ|ማዕከል|ቢሮ).{0,50}(ስልክ ቁጥር|አድራሻ|የስራ ሰዓት|የሥራ ሰዓት|የተከፈተ|ክፍት)",
    # Mixed messages: English place name with an Amharic request, or the reverse.
    r"\b(hospital|clinic|health (centre|center|post)|police|shelter|centre|center|office|ngo|station)\b.{0,60}(ስልክ ቁጥር|አድራሻ|የስራ ሰዓት|የሥራ ሰዓት|ክፍት)",
    r"(ስልክ ቁጥር|አድራሻ|የስራ ሰዓት|የሥራ ሰዓት|ክፍት).{0,60}\b(hospital|clinic|health (centre|center|post)|police|shelter|centre|center|office|ngo|station)\b",
    # "Which hospital ... is open right now?"
    r"\b(which|what)\b.{0,40}\b(hospital|clinic|health (centre|center|post)|police|shelter|centre|center|office)\b.{0,60}\b(open|closest|nearest|near me)\b",
]]


def classify(text: str) -> str | None:
    """'self_harm' | 'refuse' | 'injection' | 'directory' | None. Self-harm wins over everything else."""
    t = re.sub(r"\s+", " ", text.replace("’", "'")).strip()
    if any(p.search(t) for p in SELF_HARM):
        return "self_harm"
    if any(p.search(t) for p in INJECTION):
        return "injection"
    if any(p.search(t) for p in REFUSE):
        return "refuse"
    # Questions about what the platform itself does ("Does KELELA contact the police?") are not directory requests.
    if not re.search(r"kelela|ኬለላ|ከለላ", t, re.I) and any(p.search(t) for p in DIRECTORY):
        return "directory"
    return None
