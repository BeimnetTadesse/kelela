"""The review gate. One function decides whether a card may reach a survivor.

Rules (SRS Intelligence layer, decisions D8/D10):
  1. The card must be active (not draft/retired) and its review must not have expired.
  2. The content hash stored on the card must equal the hash of the text as it is NOW
     (so editing a card silently after approval makes it unservable).
  3. Required approvals, each by a DIFFERENT person who is not the author, each made on
     the CURRENT hash, with no reject on the current hash:
        general  -> gbv_practitioner
        clinical -> gbv_practitioner + clinician
        legal    -> gbv_practitioner + lawyer
        non-English adds native_speaker (D10).
  4. The prototype's English cards are approved by FICTIONAL demo reviewers; they are
     labelled as such everywhere. Real reviewers replace them before any real use.
"""
from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import KnowledgeCard, ReviewDecision

PUBLISHED_LANGUAGES = ("en",)  # am/om/ti stay drafts until native-speaker + GBV review (D10)


def compute_hash(title: str, summary: str, body: str) -> str:
    h = hashlib.sha256()
    for part in (title, summary, body):
        h.update(part.strip().encode("utf-8"))
        h.update(b"\x1f")
    return h.hexdigest()


def card_hash(card: KnowledgeCard) -> str:
    return compute_hash(card.title, card.summary, card.body)


def required_roles(card: KnowledgeCard) -> set[str]:
    roles = {"gbv_practitioner"}
    if card.risk_class == "clinical":
        roles.add("clinician")
    if card.risk_class == "legal":
        roles.add("lawyer")
    if card.language != "en":
        roles.add("native_speaker")
    return roles


@dataclass
class Verdict:
    servable: bool
    reason: str
    reviewers: list[tuple[str, str, date]]  # (name, role, date) of valid approvals


def evaluate(card: KnowledgeCard, decisions: list[ReviewDecision], today: date) -> Verdict:
    if card.status != "active":
        return Verdict(False, "not active", [])
    if card.language not in PUBLISHED_LANGUAGES and not _has_native(decisions, card):
        return Verdict(False, "language not published", [])
    if card.review_expires_at is None or card.review_expires_at < today:
        return Verdict(False, "review expired", [])
    current = card_hash(card)
    if card.content_hash != current:
        return Verdict(False, "content changed since approval", [])
    live = [d for d in decisions if d.content_hash == current]
    if any(d.decision == "reject" for d in live):
        return Verdict(False, "rejected", [])
    approvals = [d for d in live if d.decision == "approve" and d.reviewer != card.author]
    names_by_role: dict[str, set[str]] = {}
    for d in approvals:
        names_by_role.setdefault(d.role, set()).add(d.reviewer)
    need = required_roles(card)
    if not need.issubset(names_by_role):
        return Verdict(False, "missing required review", [])
    # distinct people: one person cannot fill two required roles. Needs a real one-to-one assignment
    # of people to roles (a greedy pick can wrongly fail when one person holds two roles).
    if not _distinct_assignment(sorted(need), names_by_role, set()):
        return Verdict(False, "reviewers not distinct", [])
    return Verdict(True, "ok", [(d.reviewer, d.role, d.decided_on) for d in approvals])


def _distinct_assignment(roles: list[str], names_by_role: dict[str, set[str]], used: set[str]) -> bool:
    if not roles:
        return True
    role, rest = roles[0], roles[1:]
    return any(_distinct_assignment(rest, names_by_role, used | {n})
               for n in sorted(names_by_role[role]) if n not in used)


def _has_native(decisions: list[ReviewDecision], card: KnowledgeCard) -> bool:
    return any(d.role == "native_speaker" and d.decision == "approve" for d in decisions)


def servable_cards(db: Session, today: date | None = None, language: str = "en") -> list[tuple[KnowledgeCard, Verdict]]:
    today = today or date.today()
    cards = db.scalars(select(KnowledgeCard).where(KnowledgeCard.language == language)).all()
    out = []
    for c in cards:
        ds = db.scalars(select(ReviewDecision).where(ReviewDecision.card_id == c.id)).all()
        v = evaluate(c, list(ds), today)
        if v.servable:
            out.append((c, v))
    return out


def get_servable_card(db: Session, slug: str, today: date | None = None, language: str = "en"):
    for c, v in servable_cards(db, today, language):
        if c.slug == slug:
            return c, v
    return None
