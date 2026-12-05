"""Hybrid retrieval: pgvector cosine search + PostgreSQL full-text search, fused with reciprocal rank
fusion, then deduplicated. Only chunks of APPROVED documents are searched (unless the dev-only flag is on)."""
import re
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.modules.rag import gemini
from app.modules.rag.lang import detect, normalise_amharic

K_RRF = 60
POOL = 30
CLOSEST = 3
_WORD = re.compile(r"[\wሀ-፿]{3,}", re.UNICODE)


@dataclass
class Hit:
    chunk_id: str
    document_id: str
    content: str
    page: int | None
    section: str | None
    language: str
    category: str
    title: str
    issuer: str
    source_url: str | None
    publication_date: object
    last_verified_at: object
    review_status: str
    score: float
    similarity: float | None


def _tsquery(question: str) -> str | None:
    words = list(dict.fromkeys(w.lower() for w in _WORD.findall(normalise_amharic(question))))[:24]
    return " | ".join(f"{w}:*" if len(w) >= 4 else w for w in words) or None


_BASE = """FROM knowledge_chunk c JOIN knowledge_document d ON d.id = c.document_id
WHERE (:allow_unreviewed OR d.review_status = 'approved') AND d.review_status <> 'rejected'
  AND (CAST(:lang AS text) IS NULL OR c.language = :lang)
  AND (CAST(:category AS text) IS NULL OR c.category = :category)
  AND d.country = :country"""
_COLS = """c.id::text AS id, c.document_id::text AS doc_id, c.content, c.page_number, c.section, c.language, c.category,
 d.title, d.issuer, d.source_url, d.publication_date, d.last_verified_at, d.review_status"""


def search(db: Session, question: str, top_k: int | None = None, language: str | None = None,
           category: str | None = None, country: str = "ET", embed=None) -> list[Hit]:
    embed = embed or gemini.embed
    top_k = top_k or settings.rag_top_k
    params = dict(allow_unreviewed=settings.rag_allow_unreviewed, lang=language, category=category, country=country)
    qvec = embed([question], "RETRIEVAL_QUERY")[0]
    vec_rows = db.execute(text(f"SELECT {_COLS}, 1 - (c.embedding <=> CAST(:q AS vector)) AS sim {_BASE} AND c.embedding IS NOT NULL "
                               "ORDER BY c.embedding <=> CAST(:q AS vector) LIMIT :n"),
                          {**params, "q": "[" + ",".join(f"{x:.6f}" for x in qvec) + "]", "n": POOL}).mappings().all()
    # Cross-language: same-language chunks always sit closer to the question, which can bury the English WHO and
    # Criminal Code text for an Amharic question (and the reverse). Search the other language separately with the
    # SAME query vector (no extra API call) and fuse it in.
    other = None
    if language is None:
        other = "en" if detect(question) == "am" else "am"
    other_rows = []
    if other:
        other_rows = db.execute(text(f"SELECT {_COLS}, 1 - (c.embedding <=> CAST(:q AS vector)) AS sim {_BASE} AND c.embedding IS NOT NULL "
                                     "ORDER BY c.embedding <=> CAST(:q AS vector) LIMIT :n"),
                                {**params, "lang": other, "q": "[" + ",".join(f"{x:.6f}" for x in qvec) + "]", "n": POOL // 2}).mappings().all()
    tsq = _tsquery(question)
    fts_rows = []
    if tsq:
        fts_rows = db.execute(
            text(f"SELECT {_COLS}, ts_rank_cd(c.tsv, to_tsquery('simple', :tsq)) AS rank {_BASE} "
                 "AND c.tsv @@ to_tsquery('simple', :tsq) ORDER BY rank DESC LIMIT :n"),
            {**params, "n": POOL, "tsq": tsq}).mappings().all()
    fts_ids = {r["id"] for r in fts_rows}
    fused: dict[str, float] = {}
    rows: dict[str, dict] = {}
    sims: dict[str, float] = {}
    for rank, r in enumerate(vec_rows):
        fused[r["id"]] = fused.get(r["id"], 0) + 1 / (K_RRF + rank + 1)
        rows[r["id"]] = r
        sims[r["id"]] = float(r["sim"])
    for rank, r in enumerate(other_rows):
        fused[r["id"]] = fused.get(r["id"], 0) + 1 / (K_RRF + rank + 1)
        rows.setdefault(r["id"], r)
        sims.setdefault(r["id"], float(r["sim"]))
    for rank, r in enumerate(fts_rows):
        fused[r["id"]] = fused.get(r["id"], 0) + 1 / (K_RRF + rank + 1)
        rows.setdefault(r["id"], r)
    hits: list[Hit] = []
    seen_text: set[str] = set()
    per_page: dict[tuple, int] = {}
    # The two closest passages always go first. Without this the cross-language boost (a passage counted in two
    # lists) can push the best match out, e.g. the English help page for an English question about the website.
    closest = [r["id"] for r in vec_rows[:CLOSEST]]
    for cid, score in sorted(fused.items(), key=lambda kv: (kv[0] not in closest, -kv[1])):
        r = rows[cid]
        sim = sims.get(cid)
        if sim is not None and sim < settings.rag_min_semantic_similarity and cid not in fts_ids:
            continue  # weak semantic-only match with no keyword support: not evidence
        key = re.sub(r"\W+", "", r["content"].lower())[:160]
        page_key = (r["doc_id"], r["page_number"])
        if key in seen_text or per_page.get(page_key, 0) >= 2:
            continue
        seen_text.add(key)
        per_page[page_key] = per_page.get(page_key, 0) + 1
        hits.append(Hit(cid, r["doc_id"], r["content"], r["page_number"], r["section"], r["language"], r["category"], r["title"],
                        r["issuer"], r["source_url"], r["publication_date"], r["last_verified_at"], r["review_status"], score, sim))
        if len(hits) >= top_k:
            break
    return hits
