"""Answer validator (FR-50). Runs on every answer, after retrieval, before sending.

Because the assistant only ever returns stored card text (no text generation), the validator
re-checks the things that could still go wrong:
  - the card is STILL servable right now (re-verifies the content hash and review),
  - the card text contains none of the forbidden claims,
  - no digits other than the allowed phrase "under 18" (no invented numbers/phone numbers).
A failing card is dropped; if nothing survives, the safe fallback is used.
"""
import re
from datetime import date

from sqlalchemy.orm import Session

from app.modules.knowledge.governance import evaluate
from app.modules.knowledge.retrieval import Hit
from sqlalchemy import select
from app.db.models import ReviewDecision

FORBIDDEN = re.compile(
    r"anonymous|guarantee(?!d? that we cannot)|you are completely safe|100%|you must (leave|report)|"
    r"confront|call this number|dial \d", re.I)


def card_text(c) -> str:
    return f"{c.title}\n{c.summary}\n{c.body}"


def is_valid_text(t: str) -> bool:
    t2 = t.replace("under 18", "")
    return not FORBIDDEN.search(t2) and not re.search(r"\d", t2)


def validate(db: Session, hits: list[Hit], today: date | None = None) -> list[Hit]:
    today = today or date.today()
    ok = []
    for h in hits:
        ds = list(db.scalars(select(ReviewDecision).where(ReviewDecision.card_id == h.card.id)))
        if evaluate(h.card, ds, today).servable and is_valid_text(card_text(h.card)):
            ok.append(h)
    return ok
