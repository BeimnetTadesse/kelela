"""Deterministic emergency-language detection (backend copy of the browser rule).

The phrase list is ONE shared JSON file, loaded here and imported by the TypeScript code,
so the two can never drift apart. No model is involved: this is a fixed list on purpose,
so behaviour is predictable and testable. A match means the assistant stops, retrieves
nothing and tells the person to use Get help now.
"""
import json
import re
from functools import lru_cache
from pathlib import Path

RULES_PATH = Path(__file__).resolve().parents[4] / "apps" / "access" / "src" / "guide" / "emergencyRules.json"


def normalise(text: str) -> str:
    t = text.lower().replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", t).strip()


@lru_cache(maxsize=1)
def _patterns() -> list[re.Pattern]:
    data = json.loads(RULES_PATH.read_text(encoding="utf-8"))
    phrases = [p for lang in data["phrases"].values() for p in lang]
    return [re.compile(r"(?<!\w)" + re.escape(p.lower()) + r"(?!\w)") for p in phrases]


def is_emergency(text: str) -> bool:
    t = normalise(text)
    return any(p.search(t) for p in _patterns())
