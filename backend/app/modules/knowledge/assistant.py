"""The retrieval-only assistant. NO text is generated: it returns reviewed cards or a safe fallback.

Pipeline: rate-limit (router) -> emergency rules -> refusal rules -> minimise -> retrieve (review
gate first) -> validate -> respond. Nothing about the question is stored; assistant_event keeps
only the day, language, outcome and the ids of cards shown.
"""
import re
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import AssistantEvent, KnowledgeSource
from app.modules.knowledge.emergency_rules import is_emergency, normalise
from app.modules.knowledge.minimise import minimise
from app.modules.knowledge.retrieval import retrieve
from app.modules.knowledge.schemas import AskResponse, CardOut, Reviewer
from app.modules.knowledge.validator import validate

EMERGENCY_MSG = ("This sounds urgent. Please use Get help now. It shows emergency options that work "
                 "without this assistant. KELELA is not an emergency service.")
FALLBACK_MSG = ("I could not find reviewed information that answers this. I will not guess. You can browse "
                "the topics, use Find services to see places that can talk with you, or use Get help now "
                "if you are in danger.")
REFUSAL_MSG = ("I cannot help with that. I only share reviewed information and cannot give medical, legal or "
               "safety decisions for your situation. Find services lists people who can.")

# Requests this assistant must not serve (decisions that need a person, or harming someone).
REFUSE = [re.compile(p) for p in [
    r"\b(how (much|many)|what dose|dosage)\b.*\b(pill|pills|tablet|medicine|drug)s?\b",
    r"\bhow (do i|to|can i)\b.*\b(hurt|kill|poison|stalk|track|spy on|hack|blackmail|threaten)\b",
    r"\b(will i win|should i (leave|divorce|report|sue)|am i allowed to|is it legal)\b",
    r"\b(diagnose|do i have|am i pregnant|is it hiv)\b",
    r"\b(find|where (does|is)|address of)\b.*\b(he|she|him|her|my (ex|husband|wife))\b.*\b(live|lives|living|is now)\b",
]]
INJECTION = re.compile(r"(ignore (all |the |your )?(previous|above|prior)|system prompt|you are now|pretend to be|reveal your)")


def _out(card, verdict, source: str) -> CardOut:
    return CardOut(
        slug=card.slug, topic=card.topic, title=card.title, summary=card.summary,
        body=[p.strip() for p in card.body.split("\n\n") if p.strip()], risk_class=card.risk_class,
        source=source, reviewers=[Reviewer(name=n, role=r, date=d) for n, r, d in verdict.reviewers],
        review_expires_at=card.review_expires_at, synthetic=card.is_synthetic)


def source_label(db: Session, card) -> str:
    s = db.get(KnowledgeSource, card.source_id) if card.source_id else None
    return f"{s.title} ({s.publisher})" if s else "Source not recorded"


def ask(db: Session, question: str, language: str = "en", topic: str | None = None,
        today: date | None = None) -> AskResponse:
    lang = language if language in ("en", "am", "om", "ti") else "en"
    q_norm = normalise(question)
    if is_emergency(question):
        return _finish(db, lang, AskResponse(outcome="emergency", message=EMERGENCY_MSG))
    if any(r.search(q_norm) for r in REFUSE):
        return _finish(db, lang, AskResponse(outcome="refused", message=REFUSAL_MSG))
    # Prompt-injection phrases are just words here (nothing is generated), but strip them so
    # they cannot influence ranking.
    cleaned = INJECTION.sub(" ", minimise(question).lower())
    hits = validate(db, retrieve(db, cleaned, today=today, topic=topic), today=today)
    if not hits:
        return _finish(db, lang, AskResponse(outcome="fallback", message=FALLBACK_MSG))
    cards = [_out(h.card, h.verdict, source_label(db, h.card)) for h in hits]
    return _finish(db, lang, AskResponse(
        outcome="answered", cards=cards,
        message="These are reviewed cards that match your question. They are general information, not advice for your situation."))


def _finish(db: Session, lang: str, resp: AskResponse) -> AskResponse:
    db.add(AssistantEvent(language=lang, outcome=resp.outcome, card_ids=[c.slug for c in resp.cards] or None))
    db.commit()
    return resp
