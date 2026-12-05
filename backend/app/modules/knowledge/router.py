from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import require_client_header
from app.db.session import get_db
from app.modules.knowledge import assistant, ratelimit
from app.modules.knowledge.governance import get_servable_card, servable_cards
from app.modules.knowledge.schemas import AskRequest, AskResponse, CardListItem, CardOut

router = APIRouter(prefix="/api/v1", tags=["knowledge"])


@router.get("/knowledge/cards", response_model=list[CardListItem])
def list_cards(db: Session = Depends(get_db)):
    """Only cards that pass the review gate right now."""
    return [CardListItem(slug=c.slug, topic=c.topic, title=c.title, summary=c.summary)
            for c, _ in sorted(servable_cards(db), key=lambda cv: cv[0].title)]


@router.get("/knowledge/cards/{slug}", response_model=CardOut)
def get_card(slug: str, db: Session = Depends(get_db)):
    found = get_servable_card(db, slug)
    if not found:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Card not found."})
    c, v = found
    return assistant._out(c, v, assistant.source_label(db, c))


@router.post("/assistant/ask", response_model=AskResponse, dependencies=[Depends(require_client_header)])
def ask(body: AskRequest, request: Request, db: Session = Depends(get_db)):
    """POST so the question is never in a URL. The question is not stored or logged."""
    addr = request.client.host if request.client else "unknown"
    if not ratelimit.allow(addr, limit=settings.assistant_rate_limit_per_minute):
        raise HTTPException(status_code=429, detail={"code": "rate_limited", "message": "Please wait a moment and try again."})
    return assistant.ask(db, body.question, body.language, body.topic)
