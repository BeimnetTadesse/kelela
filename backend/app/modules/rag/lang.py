"""Language detection for the two release languages: Amharic (Ethiopic script) and English.
Oromo is Latin script and cannot be told apart from English by script, so it is NOT guessed:
the user's language choice decides, and anything else defaults to English."""
import re

_ETHIOPIC = re.compile(r"[ሀ-፿ᎀ-᎟ⶀ-⷟꬀-꬯]")
_LATIN = re.compile(r"[A-Za-z]")


def script_counts(text: str) -> tuple[int, int]:
    return len(_ETHIOPIC.findall(text)), len(_LATIN.findall(text))


def detect(text: str) -> str:
    """'am' when Ethiopic letters outnumber a quarter of all letters, else 'en'. Mixed messages are
    answered in the script that dominates; the model is told to keep the meaning of both parts."""
    e, l = script_counts(text)
    if e == 0:
        return "en"
    return "am" if e >= 0.25 * (e + l) else "en"


def is_mixed(text: str) -> bool:
    e, l = script_counts(text)
    return e >= 3 and l >= 3


def normalise_amharic(text: str) -> str:
    """Search-side normalisation only (never applied to what the user sees): removes the Ethiopic
    punctuation marks, unifies the few fully interchangeable letter forms in common spelling variation
    (ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, ጸ/ፀ) so spelling variants still match. Meaning is unchanged."""
    table = str.maketrans({"ሐ": "ሀ", "ኀ": "ሀ", "ሠ": "ሰ", "ዐ": "አ", "ፀ": "ጸ"})
    t = text.translate(table)
    return re.sub(r"[፡-፨]", " ", t)
