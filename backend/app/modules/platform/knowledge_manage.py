"""Platform knowledge management (M4): sources, and authoring/editing of guide cards.

Authoring never bypasses the review gate (modules/knowledge/governance.py):
  * a new card is always a DRAFT; the creator becomes its author and cannot review it;
  * changing the text (title/summary/body) or the risk class recomputes the content hash, so every
    earlier approval stops counting, the card goes back to DRAFT (unpublished at once) and the
    editor becomes the author of the new text (so a reviewer who edits cannot approve their own edit);
  * publishing still goes through POST /knowledge/cards/{id}/activate, which re-runs the gate;
  * review decisions are never edited or deleted (the platform role has no DELETE on them).
Card text is held to the same rules the answer validator enforces at serve time (no digits, no
claims of anonymity or guaranteed safety, no commands to leave/report/confront), so a card that
could never be served is refused at authoring time with a clear message.
"""
import re
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.deps import require_client_header
from app.db.models import KnowledgeCard, KnowledgeSource, PlatformUser, ReviewDecision
from app.db.platform_session import get_platform_db
from app.modules.knowledge.governance import compute_hash
from app.modules.knowledge.validator import is_valid_text
from app.modules.platform import auth
from app.modules.platform.manage import _get, bad

router = APIRouter(prefix="/api/v1/platform/knowledge", tags=["platform-knowledge"])

Risk = Literal["general", "clinical", "legal"]
Lang = Literal["en", "am", "om", "ti"]
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
TOPICS = ("understanding", "partner", "safety", "sexual_violence", "online", "children", "work", "rights",
          "support", "wellbeing", "kelela")


def _ensure_text(*parts: str) -> None:
    for p in parts:
        if not is_valid_text(p):
            raise bad("text_not_allowed",
                      "Card text may not contain digits, claims of anonymity or guaranteed safety, or orders to leave, "
                      "report or confront. Contact numbers belong in the verified directory, not in guide text.")


def _paragraphs(body: str) -> list[str]:
    return [p for p in body.split("\n\n") if p.strip()]


# ---- sources ---------------------------------------------------------------------------
class SourceIn(BaseModel):
    key: str = Field(min_length=3, max_length=60, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")
    title: str = Field(min_length=5, max_length=200)
    publisher: str = Field(min_length=3, max_length=200)
    note: str | None = Field(default=None, max_length=1000)


class SourcePatch(BaseModel):
    title: str | None = Field(default=None, min_length=5, max_length=200)
    publisher: str | None = Field(default=None, min_length=3, max_length=200)
    note: str | None = Field(default=None, max_length=1000)


def _source_view(db: Session, s: KnowledgeSource) -> dict:
    n = db.scalar(select(func.count()).select_from(KnowledgeCard).where(KnowledgeCard.source_id == s.id))
    return dict(id=s.id, key=s.key, title=s.title, publisher=s.publisher, note=s.note, card_count=n)


@router.get("/sources")
def list_sources(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    return [_source_view(db, s) for s in db.scalars(select(KnowledgeSource).order_by(KnowledgeSource.title))]


@router.post("/sources", status_code=201, dependencies=[Depends(require_client_header)])
def create_source(body: SourceIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    s = KnowledgeSource(key=body.key, title=body.title.strip(), publisher=body.publisher.strip(), note=body.note)
    db.add(s)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise bad("duplicate_key", "A source with this key already exists.", 409)
    auth.audit(db, "create_source", u, "knowledge_source", s.id)
    out = _source_view(db, s)
    db.commit()
    return out


@router.patch("/sources/{sid}", dependencies=[Depends(require_client_header)])
def edit_source(sid: uuid.UUID, body: SourcePatch, u: PlatformUser = Depends(auth.require_verifier),
                db: Session = Depends(get_platform_db)):
    s = _get(db, KnowledgeSource, sid)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(s, k, v.strip() if isinstance(v, str) else v)
    auth.audit(db, "edit_source", u, "knowledge_source", s.id)
    out = _source_view(db, s)
    db.commit()
    return out


# ---- cards -----------------------------------------------------------------------------
class CardIn(BaseModel):
    slug: str = Field(min_length=3, max_length=80)
    language: Lang = "en"
    topic: str = Field(min_length=3, max_length=40)
    title: str = Field(min_length=5, max_length=200)
    summary: str = Field(min_length=10, max_length=600)
    body: str = Field(min_length=30, max_length=6000)
    keywords: str = Field(default="", max_length=600)
    risk_class: Risk = "general"
    source_id: uuid.UUID | None = None


class CardPatch(BaseModel):
    topic: str | None = Field(default=None, min_length=3, max_length=40)
    title: str | None = Field(default=None, min_length=5, max_length=200)
    summary: str | None = Field(default=None, min_length=10, max_length=600)
    body: str | None = Field(default=None, min_length=30, max_length=6000)
    keywords: str | None = Field(default=None, max_length=600)
    risk_class: Risk | None = None
    source_id: uuid.UUID | None = None


def _check_source(db: Session, sid: uuid.UUID | None) -> None:
    if sid is not None and db.get(KnowledgeSource, sid) is None:
        raise bad("unknown_source", "That source does not exist.")


def _editable_view(db: Session, c: KnowledgeCard) -> dict:
    src = db.get(KnowledgeSource, c.source_id) if c.source_id else None
    return dict(id=c.id, slug=c.slug, language=c.language, topic=c.topic, title=c.title, summary=c.summary,
                body=c.body, paragraphs=_paragraphs(c.body), keywords=c.keywords, risk_class=c.risk_class,
                status=c.status, author=c.author, source_id=c.source_id,
                source=dict(key=src.key, title=src.title, publisher=src.publisher) if src else None,
                review_expires_at=c.review_expires_at, is_synthetic=c.is_synthetic)


@router.get("/cards/{cid}/edit")
def card_for_edit(cid: uuid.UUID, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    """The full editable record (keywords and source included), for the authoring form."""
    return _editable_view(db, _get(db, KnowledgeCard, cid))


@router.post("/cards", status_code=201, dependencies=[Depends(require_client_header)])
def create_card(body: CardIn, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    if not SLUG.match(body.slug):
        raise bad("bad_slug", "Use lowercase letters, numbers and single hyphens only.")
    _ensure_text(body.title, body.summary, body.body)
    _check_source(db, body.source_id)
    c = KnowledgeCard(slug=body.slug, language=body.language, topic=body.topic, title=body.title.strip(),
                      summary=body.summary.strip(), body=body.body.strip(), keywords=body.keywords.strip(),
                      risk_class=body.risk_class, status="draft", author=u.display_name, source_id=body.source_id,
                      content_hash="", is_synthetic=True)
    c.content_hash = compute_hash(c.title, c.summary, c.body)
    db.add(c)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise bad("duplicate_card", "A card with this slug and language already exists.", 409)
    auth.audit(db, "create_card", u, "knowledge_card", c.id)
    out = _editable_view(db, c)
    db.commit()
    return out


TEXT_FIELDS = ("title", "summary", "body")


@router.patch("/cards/{cid}", dependencies=[Depends(require_client_header)])
def edit_card(cid: uuid.UUID, body: CardPatch, u: PlatformUser = Depends(auth.current_admin),
              db: Session = Depends(get_platform_db)):
    c = _get(db, KnowledgeCard, cid)
    data = {k: (v.strip() if isinstance(v, str) else v) for k, v in body.model_dump(exclude_unset=True).items()}
    _ensure_text(*(data[k] for k in TEXT_FIELDS if k in data))
    if "source_id" in data:
        _check_source(db, data["source_id"])
    material = [k for k in (*TEXT_FIELDS, "risk_class") if k in data and data[k] != getattr(c, k)]
    other = [k for k in data if k not in material and data[k] != getattr(c, k)]
    for k in (*material, *other):
        setattr(c, k, data[k])
    was_active = c.status == "active"
    if material:
        # The text (or the review requirements) changed: earlier approvals no longer apply, the card is
        # unpublished immediately, and the editor is the author of this text so cannot approve it.
        c.content_hash = compute_hash(c.title, c.summary, c.body)
        c.status, c.review_expires_at, c.author = "draft", None, u.display_name
        auth.audit(db, "edit_card_needs_review", u, "knowledge_card", c.id)
    elif other:
        auth.audit(db, "edit_card_meta", u, "knowledge_card", c.id)
    db.flush()
    out = _editable_view(db, c)
    out.update(changed=[*material, *other], unpublished=bool(material) and was_active)
    db.commit()
    return out


@router.get("/cards/{cid}/history")
def card_history(cid: uuid.UUID, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    """Every review decision ever recorded for this card, marking which ones apply to the current text."""
    c = _get(db, KnowledgeCard, cid)
    ds = db.scalars(select(ReviewDecision).where(ReviewDecision.card_id == c.id).order_by(ReviewDecision.decided_on))
    return [dict(reviewer=d.reviewer, role=d.role, decision=d.decision, on=d.decided_on,
                 applies_to_current_text=d.content_hash == c.content_hash) for d in ds]
