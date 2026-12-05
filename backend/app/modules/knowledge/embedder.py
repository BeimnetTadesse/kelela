"""Optional local embeddings (D8). Nothing leaves the machine; no API key.

Enabled only when KNOWLEDGE_EMBEDDINGS=true AND the `fastembed` package and a model are
available. Otherwise retrieval silently uses keyword + trigram only and the UI never claims
semantic search. English-only small model; multilingual model comparison is FUT.
"""
import math
from functools import lru_cache

from app.core.config import settings

MODEL_NAME = "BAAI/bge-small-en-v1.5"


@lru_cache(maxsize=1)
def _model():
    try:
        from fastembed import TextEmbedding
        return TextEmbedding(model_name=MODEL_NAME)
    except Exception:
        return None


def available() -> bool:
    return settings.knowledge_embeddings and _model() is not None


def embed(text: str) -> list[float] | None:
    m = _model() if settings.knowledge_embeddings else None
    if m is None:
        return None
    return [float(x) for x in next(iter(m.embed([text])))]


def cosine(a: list[float], b: list[float]) -> float:
    da = math.sqrt(sum(x * x for x in a)); db = math.sqrt(sum(x * x for x in b))
    return sum(x * y for x, y in zip(a, b)) / (da * db) if da and db else 0.0
