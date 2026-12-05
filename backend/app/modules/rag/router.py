from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import require_client_header
from app.db.models import RetrievalFeedback
from app.db.session import get_db
from app.modules.knowledge import ratelimit
from app.modules.rag import answer, gemini

router = APIRouter(prefix="/api/v1/assistant", tags=["assistant"], dependencies=[Depends(require_client_header)])


def _limit(request: Request, bucket: str, limit: int) -> None:
    addr = (request.client.host if request.client else "unknown") + bucket
    if not ratelimit.allow(addr, limit=limit):
        raise HTTPException(status_code=429, detail={"code": "rate_limited", "message": "Please wait a moment and try again."})


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="auto", pattern="^(auto|en|am)$")


@router.post("/chat", response_model=answer.ChatResponse)
def chat(body: ChatRequest, request: Request, db: Session = Depends(get_db)):
    """POST so the question is never in a URL. The question and answer are not stored or logged."""
    _limit(request, "chat", settings.assistant_rate_limit_per_minute)
    return answer.chat(db, body.question, body.language)


class FeedbackRequest(BaseModel):
    kind: str = Field(pattern="^(helpful|not_helpful|wrong_language|wrong_answer)$")
    language: str = Field(default="en", pattern="^(en|am)$")
    chunk_ids: list[str] = Field(default=[], max_length=10)


@router.post("/feedback", status_code=204)
def feedback(body: FeedbackRequest, request: Request, db: Session = Depends(get_db)):
    """Content-free: which kind of problem, in which language, for which source chunks. No question text."""
    _limit(request, "fb", 30)
    db.add(RetrievalFeedback(language=body.language, kind=body.kind, chunk_ids=[c[:40] for c in body.chunk_ids] or None))
    db.commit()


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=3000)


@router.post("/speech")
def speech(body: SpeechRequest, request: Request):
    """Read an answer aloud for devices without an Amharic voice. POST, so the text is never in a URL;
    the text and the audio are not stored."""
    _limit(request, "tts", 6)
    try:
        audio = gemini.speak(body.text)
    except gemini.GeminiError as e:
        raise HTTPException(status_code=503, detail={"code": e.code, "message": "Reading aloud is not available right now."}) from e
    return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})


MAX_AUDIO = 4 * 1024 * 1024
_AUDIO_TYPES = {"audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav", "audio/aac"}


@router.post("/transcribe")
async def transcribe(request: Request, language: str = "auto"):
    """Optional voice input. The recording is held in memory for this one request and never saved.
    The transcript is returned to the person to check and edit before anything is asked."""
    _limit(request, "tr", 10)
    ctype = (request.headers.get("content-type") or "").split(";")[0].strip().lower()
    if ctype not in _AUDIO_TYPES:
        raise HTTPException(status_code=415, detail={"code": "bad_audio", "message": "Unsupported audio type."})
    data = await request.body()
    if not data or len(data) > MAX_AUDIO:
        raise HTTPException(status_code=413, detail={"code": "bad_audio", "message": "Recording is empty or too long."})
    try:
        text = gemini.transcribe(data, ctype, language if language in ("en", "am") else "auto")
    except gemini.GeminiError as e:
        raise HTTPException(status_code=503, detail={"code": e.code, "message": "Voice input is not available right now. Please type instead."}) from e
    return {"transcript": text}
