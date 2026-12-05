"""Data minimisation for assistant questions (SRS: minimise before processing).

Strips things the guide never needs: emails, links, phone-like digit runs, and long
numbers. The result is used for retrieval only. It is never stored, logged or echoed.
"""
import re

MAX_LEN = 500
_EMAIL = re.compile(r"\S+@\S+")
_URL = re.compile(r"(https?://\S+|www\.\S+)", re.I)
_DIGITS = re.compile(r"\+?\d[\d\s\-().]{3,}\d")


def minimise(text: str) -> str:
    t = text[:MAX_LEN]
    t = _EMAIL.sub(" ", t)
    t = _URL.sub(" ", t)
    t = _DIGITS.sub(" ", t)
    return re.sub(r"\s+", " ", t).strip()
