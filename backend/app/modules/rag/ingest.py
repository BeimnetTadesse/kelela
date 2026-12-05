"""Document ingestion: extract -> clean -> chunk -> embed -> store. Original files are never stored in the
database (only their sha256). Every run writes an ingestion_job row (status + error)."""
import hashlib
import time
from dataclasses import dataclass
from datetime import date, datetime, timezone
from pathlib import Path

from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import IngestionJob, KnowledgeChunk, KnowledgeDocument
from app.modules.rag import gemini
from app.modules.rag.chunk import chunk_pages
from app.modules.rag.extract import extract
from app.modules.rag.lang import detect
from app.modules.rag.relevance import is_relevant

CATEGORIES = {"platform", "survivor_support", "case_management", "law", "health", "tfgbv", "statistics", "background", "directory", "knowledge_card"}
BATCH = 8
_spent: list[tuple[float, int]] = []


def _pace(tokens: int) -> None:
    """Stay under the embedding tokens-per-minute quota by sleeping before a batch when needed."""
    limit = settings.rag_embed_tokens_per_minute
    while True:
        now = time.monotonic()
        _spent[:] = [(t, n) for t, n in _spent if now - t < 60]
        if sum(n for _, n in _spent) + tokens <= limit or not _spent:
            _spent.append((now, tokens))
            return
        time.sleep(max(1.0, 60 - (now - _spent[0][0])))


@dataclass
class DocMeta:
    title: str
    issuer: str
    category: str
    language: str | None = None  # None: detected from the text
    country: str = "ET"
    source_url: str | None = None
    licence: str = "unknown: check before use"
    publication_date: date | None = None
    is_synthetic: bool = False


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _embed_with_retry(texts: list[str], embed) -> list[list[float]]:
    delay = 4.0
    for attempt in range(12):
        try:
            return embed(texts, "RETRIEVAL_DOCUMENT")
        except gemini.GeminiError as e:
            if e.code not in ("rate_limited", "timeout", "unavailable") or attempt == 11:
                raise
            time.sleep(delay)
            delay = min(delay * 2, 60)
    raise gemini.GeminiError("unavailable")


def ingest_file(db: Session, path: Path, meta: DocMeta, embed=None, progress=None) -> IngestionJob:
    embed = embed or gemini.embed_for_ingest
    if meta.category not in CATEGORIES:
        raise ValueError(f"category must be one of {sorted(CATEGORIES)}")
    job = IngestionJob(file_name=path.name, status="running")
    db.add(job)
    db.commit()
    digest = sha256(path)
    existing = db.scalar(select(KnowledgeDocument).where(KnowledgeDocument.file_sha256 == digest))
    if existing:
        job.status, job.document_id, job.finished_at = "duplicate", existing.id, datetime.now(timezone.utc)
        job.error = "Same file already ingested; nothing changed."
        db.commit()
        return job
    doc = None
    try:
        pages = extract(path)
        chunks = [c for c in chunk_pages(pages) if is_relevant(c.content, meta.category)]  # keep the knowledge base on-topic
        if not chunks:
            raise ValueError("nothing in this file is about GBV, online abuse, survivor support, reporting, related laws or the platform")
        sample = " ".join(p.text for p in pages[:3])[:4000]
        doc = KnowledgeDocument(
            title=meta.title, issuer=meta.issuer, language=meta.language or detect(sample), country=meta.country,
            category=meta.category, source_url=meta.source_url, licence=meta.licence,
            publication_date=meta.publication_date, file_name=path.name, file_sha256=digest, page_count=pages[-1].number,
            is_synthetic=meta.is_synthetic, review_status="pending")
        db.add(doc)
        db.flush()
        job.document_id, job.chunks_total = doc.id, len(chunks)
        db.commit()
        for start in range(0, len(chunks), BATCH):
            part = chunks[start:start + BATCH]
            _pace(sum(c.tokens for c in part) * 2)  # x2: the estimate undercounts Ethiopic text
            vecs = _embed_with_retry([c.content for c in part], embed)
            for i, (c, v) in enumerate(zip(part, vecs)):
                db.add(KnowledgeChunk(
                    document_id=doc.id, chunk_index=start + i, content=c.content, language=detect(c.content) if meta.language is None else meta.language,
                    page_number=c.page, section=c.section, category=meta.category, token_estimate=c.tokens, meta={}, embedding=v))
            job.chunks_embedded = start + len(part)
            db.commit()
            if progress:
                progress(job.chunks_embedded, job.chunks_total)
        # Update: a newer file with the same title and issuer replaces the older version.
        db.execute(delete(KnowledgeDocument).where(
            KnowledgeDocument.title == meta.title, KnowledgeDocument.issuer == meta.issuer, KnowledgeDocument.id != doc.id))
        job.status, job.finished_at = "done", datetime.now(timezone.utc)
        db.commit()
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        if doc is not None:  # never leave a half-ingested document that could be searched
            db.execute(delete(KnowledgeDocument).where(KnowledgeDocument.id == doc.id))
            db.commit()
        job = db.get(IngestionJob, job.id)
        job.status, job.document_id, job.finished_at = "failed", None, datetime.now(timezone.utc)
        job.error = (exc.code if isinstance(exc, gemini.GeminiError) else f"{type(exc).__name__}: {str(exc)[:300]}")
        db.commit()
    return job


def approve(db: Session, document_id, reviewer: str, status: str = "approved") -> KnowledgeDocument:
    """Record who approved (or rejected) a document. The database refuses 'approved' without a named reviewer."""
    doc = db.get(KnowledgeDocument, document_id)
    if doc is None:
        raise ValueError("document not found")
    if not reviewer.strip():
        raise ValueError("a reviewer name is required")
    doc.review_status = status
    doc.reviewed_by, doc.reviewed_on = reviewer.strip(), date.today()
    doc.last_verified_at = date.today()
    db.commit()
    return doc
