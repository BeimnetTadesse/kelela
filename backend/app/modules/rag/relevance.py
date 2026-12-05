"""Is a chunk about what KELELA is for? (gender-based violence, online abuse, survivor support and reporting,
related laws, and the platform itself.) Used to keep the knowledge base small and on-topic, which lowers the
chance of the model wandering into unrelated material. Plain keyword rules, no model, easy to read and review.

The Amharic terms are a DRAFT by the project assistant: have a native speaker review them."""
import re

GENERAL = [
    "violence", "abuse", "abused", "assault", "rape", "raped", "sexual", "survivor", "victim", "gbv", "sgbv", "gender-based",
    "gender based", "harass", "exploitation", "trafficking", "intimate partner", "domestic", "forced marriage", "early marriage",
    "child marriage", "mutilation", "genital", "coerc", "consent", "perpetrator", "offender", "shelter", "counsel", "psychosocial",
    "referral", "case management", "case worker", "caseworker", "clinical management", "post-exposure", "emergency contraception",
    "confidential", "safety plan", "disclos", "stalking", "blackmail", "deepfake", "image-based", "non-consensual", "cyber", "online",
    "digital", "technology-facilitated", "tfgbv", "hotline", "one stop", "one-stop", "kelela", "report", "police", "protection",
    "trauma", "women and girls", "violence against", "wellbeing", "well-being", "stigma", "dignity",
    "ጥቃት", "ጾታዊ", "ፆታዊ", "ወሲባዊ", "አስገድዶ መድፈር", "መድፈር", "ተጎጂ", "ትንኮሳ", "ዛቻ", "ጋብቻ", "ግርዛት", "መጠለያ", "ምክር", "ሚስጥር",
    "ፈቃድ", "ድጋፍ", "ማስተላለፍ", "ጥበቃ", "ኬለላ", "ኬሌላ", "ጉዳት", "ፖሊስ", "ሪፖርት", "የሕክምና", "ሴቶች", "ልጃገረዶች", "ስቃይ", "ማዕከል",
]
# For law text only: the specific crimes this platform cares about.
LAW_STRONG = [
    "rape", "sexual", "indecent", "outrage", "intercourse", "violence against", "bodily injury", "grave injury", "light injury",
    "wounding", "harmful traditional", "circumcision", "mutilation", "abduction", "trafficking", "early marriage", "marriage",
    "child", "minor", "young person", "threat", "coercion", "compulsion", "defamation", "calumny", "insult", "secrecy",
    "domestic", "spouse", "cohabit", "unions", "incest", "prostitution", "pornograph", "obscene", "intimidation", "slave",
    "tort", "maltreat", "battery", "assault", "disabled", "woman", "women", "girl", "husband", "wife",
    "assault", "disclosure of secrets", "privacy", "communications", "computer", "electronic", "image", "photograph",
]
# Specific crimes this platform is about: one of these is enough for a law chunk.
LAW_SPECIFIC = [
    "rape", "sexual", "indecent", "outrage", "harmful traditional", "circumcision", "mutilation", "abduction", "trafficking",
    "early marriage", "incest", "prostitution", "pornograph", "domestic", "spouse", "cohabit", "defamation", "calumny",
    "violence against women", "violence in marriage", "marriage or union",
]
# Generic words: a law chunk needs at least two different ones.
LAW_GENERIC = ["threat", "intimidation", "coercion", "compulsion", "bodily injury", "grave injury", "secrecy", "privacy", "slave",
               "maltreat", "obscene", "electronic", "computer", "minor", "young person", "woman", "women", "girl", "husband", "wife",
               "unions", "child", "image", "photograph", "communications", "victim"]
PLATFORM = ["kelela", "find services", "get help now", "quick exit", "safety plan", "request contact", "emergency page"]

MIN_TOKENS = 40  # fragments such as "or" or "for in" carry no meaning


_RE = {n: re.compile("|".join(re.escape(t) for t in terms), re.I) for n, terms in
       (("general", GENERAL), ("lawspecific", LAW_SPECIFIC), ("lawgeneric", LAW_GENERIC), ("platform", PLATFORM))}


def score(text: str, kind: str = "general") -> int:
    return len({m.group(0).lower() for m in _RE[kind].finditer(text)})


# Article titles look like "Sexual Outrages on Minors. (1) Whoever ..." or "Article 626.- Rape.". A chunk is law we want
# when it holds a title about these subjects.
_TITLE = re.compile(r"(?:Article\s+\d+\s*[.\-–]+\s*|(?<=[.\n]\s)|^)([A-Z][A-Za-z ,'’\-/()]{3,90}?)\.\s+(?=\(1\)|Whoever|Where|The |Any )", re.M)
_WANTED_TITLE = re.compile(
    r"rape|sexual|indecent|outrage|harmful traditional|circumcis|mutilat|trafficking|abduct|early marriage|child marriage|"
    r"marriage|unions|incest|prostitut|pornograph|obscene publications|threat|intimidation|coercion|compulsion|defamation|"
    r"calumny|insult|violation of (?:secrecy|privacy)|disclosure of secrets|bodily injur|grave injur|light injur|wounding|"
    r"maltreat|ill-treat|cruelty|slavery|forced|minors|children|young person|infant|female|woman|women|girl|honou?r", re.I)


def law_titles(text: str) -> list[str]:
    return [m.group(1).strip() for m in _TITLE.finditer(text)]


def is_relevant(text: str, category: str) -> bool:
    """Per-category bar. Whole documents about survivor support are on-topic, so a low bar. Health guides are long
    clinical curricula with logistics pages: one topic term plus real length. Law needs a named crime term."""
    from app.modules.rag.chunk import est_tokens

    if est_tokens(text) < MIN_TOKENS:
        return False
    if category == "law":
        titles = law_titles(text)
        if any(_WANTED_TITLE.search(t) for t in titles):
            return True
        if titles:  # it has article titles and none is about our subjects
            return score(text, "lawspecific") >= 2
        return score(text, "lawspecific") >= 1
    if category == "platform":  # the platform's own help text is the point of the assistant
        return True
    if category == "survivor_support":  # whole documents about supporting survivors: everything of real length is on-topic
        return True
    if category in ("health", "case_management", "tfgbv", "platform", "knowledge_card", "directory"):
        return score(text) >= 1
    return score(text) >= 2  # statistics, background: strict
