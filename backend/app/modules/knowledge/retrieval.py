"""Hybrid retrieval over SERVABLE cards only.

Order matters for safety: the review gate runs FIRST (governance.servable_cards), and only
cards that pass are even candidates. Unreviewed, expired or edited cards cannot be ranked
because they are never loaded into the candidate set.

Signals fused with Reciprocal Rank Fusion (RRF):
  1. Postgres full-text rank (OR of the question's words) over title (weight A), keywords (B)
     and summary (C). Body text is deliberately NOT matched: a stray word in a long body is weak evidence.
  2. pg_trgm word similarity (tolerates typos / spelling variants)
  3. optional local embedding cosine similarity (only if enabled)
A card is only returned if it has real evidence: a keyword hit, a strong trigram match or a
strong vector match. Otherwise the answer is the safe fallback, never a guess.
"""
import re
from dataclasses import dataclass
from datetime import date

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.models import KnowledgeCard
from app.modules.knowledge import embedder
from app.modules.knowledge.governance import Verdict, servable_cards

TOKEN = re.compile(r"[a-z']{3,}")
TRIGRAM_MIN = 0.65
# Words too generic to count as evidence of topic.
GENERIC = {"tell", "help", "someone", "know", "want", "need", "like", "can", "get", "make", "please",
           "thing", "things", "people", "person", "what", "how", "about", "with", "have", "does", "this",
           "that", "secrets", "and", "the", "for", "are", "was", "but", "not", "you", "your", "has", "had", "his",
           "her", "him", "she", "our", "who", "why", "when", "where", "which", "would", "could", "should", "there",
           "they", "them", "from", "into", "than", "then", "been", "being", "were", "will", "just", "any", "all",
           "too", "also", "instructions", "previous", "information", "tell", "say", "give", "show"}
VECTOR_MIN = 0.62
FTS_MIN = 0.05  # a lone summary-only word (weight C) is not enough evidence; title/keyword hits are
RRF_K = 60


@dataclass
class Hit:
    card: KnowledgeCard
    verdict: Verdict
    score: float


def tokens(q: str) -> list[str]:
    ts = (t.strip("'") for t in TOKEN.findall(q.lower()))
    return list(dict.fromkeys(t for t in ts if t not in GENERIC))[:12]


def retrieve(db: Session, query: str, today: date | None = None, topic: str | None = None, limit: int = 3) -> list[Hit]:
    cands = servable_cards(db, today)
    if topic:
        cands = [(c, v) for c, v in cands if c.topic == topic] or cands
    if not cands:
        return []
    toks = tokens(query)
    ids = [c.id for c, _ in cands]
    fts: dict = {}
    trig: dict = {}
    if toks:
        ts = " | ".join(f"{t}" for t in toks)
        rows = db.execute(
            text("""
            SELECT id, ts_rank(setweight(to_tsvector('english', title), 'A') ||
                               setweight(to_tsvector('english', keywords), 'B') ||
                               setweight(to_tsvector('english', summary), 'C'),
                               to_tsquery('english', :q)) AS r
            FROM knowledge_card WHERE id = ANY(:ids)
            """), {"q": ts, "ids": ids}).all()
        fts = {r.id: float(r.r) for r in rows if r.r >= FTS_MIN}
        rows = db.execute(
            text("""
            SELECT c.id, max(similarity(t.tok, w.word)) AS s
            FROM knowledge_card c,
                 unnest(CAST(:toks AS text[])) AS t(tok),
                 unnest(string_to_array(lower(c.keywords || ' ' || c.title), ' ')) AS w(word)
            WHERE c.id = ANY(:ids) AND length(w.word) > 2 GROUP BY c.id
            """), {"toks": toks, "ids": ids}).all()
        trig = {r.id: float(r.s) for r in rows if r.s >= TRIGRAM_MIN}
    vec: dict = {}
    qv = embedder.embed(query) if embedder.available() else None
    if qv is not None:
        for c, _ in cands:
            if c.embedding:
                s = embedder.cosine(qv, c.embedding)
                if s >= VECTOR_MIN:
                    vec[c.id] = s
    scores: dict = {}
    for ranking in (fts, trig, vec):
        for rank, (cid, _) in enumerate(sorted(ranking.items(), key=lambda kv: -kv[1])):
            scores[cid] = scores.get(cid, 0.0) + 1.0 / (RRF_K + rank + 1)
    by_id = {c.id: (c, v) for c, v in cands}
    ordered = sorted(scores.items(), key=lambda kv: -kv[1])
    if ordered:
        top = ordered[0][1]
        ordered = [o for o in ordered if o[1] >= 0.6 * top]
    ordered = ordered[:limit]
    return [Hit(by_id[cid][0], by_id[cid][1], s) for cid, s in ordered]
