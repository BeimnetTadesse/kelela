"""RAG pipeline against the real database (pgvector + full text), with fake Gemini functions:
no network, no key, synthetic text only."""
import hashlib
import re
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError

from app.db.models import AssistantEvent, KnowledgeChunk, KnowledgeDocument, RetrievalFeedback
from app.modules.rag import answer, gemini, ingest, retrieve

DIM = 1536


def fake_embed(texts, task):
    """Bag-of-words hashing: similar words give similar vectors, so retrieval is testable offline."""
    out = []
    for t in texts:
        v = [0.0] * DIM
        for w in re.findall(r"[\wሀ-፿]{3,}", t.lower()):
            v[int(hashlib.md5(w.encode()).hexdigest(), 16) % DIM] += 1.0
        n = sum(x * x for x in v) ** 0.5 or 1.0
        out.append([x / n for x in v])
    return out


SYN = ("HEALTH CARE\n\nA health worker should listen without judging and explain the options. The survivor decides what happens. "
       "Sample Centre Alpha offers counselling.\n\nFOLLOW UP\n\nA follow-up visit can check recovery and offer support. " * 3)


def make_doc(db, tmp_path, name="a.txt", body=SYN, title="Synthetic guide", approve=True):
    f = tmp_path / name
    f.write_text(body, encoding="utf-8")
    job = ingest.ingest_file(db, f, ingest.DocMeta(title=title, issuer="Test Issuer", category="health", language="en"), embed=fake_embed)
    if approve and job.document_id:
        ingest.approve(db, job.document_id, "Test Reviewer")
    return job


def test_ingest_stores_chunks_with_vectors_and_metadata(db, tmp_path):
    job = make_doc(db, tmp_path)
    assert job.status == "done" and job.chunks_embedded == job.chunks_total > 0
    c = db.scalars(select(KnowledgeChunk)).first()
    assert c.page_number == 1 and c.language == "en" and c.embedding is not None and len(c.embedding) == DIM
    d = db.get(KnowledgeDocument, job.document_id)
    assert d.file_sha256 and d.licence.startswith("unknown") and d.review_status == "approved"


def test_same_file_is_a_duplicate_and_a_new_version_replaces_the_old(db, tmp_path):
    first = make_doc(db, tmp_path)
    again = make_doc(db, tmp_path)
    assert again.status == "duplicate" and db.query(KnowledgeDocument).count() == 1
    newer = make_doc(db, tmp_path, name="b.txt", body=SYN + "\n\nNEW SECTION\n\nExtra text added in a newer version.", approve=False)
    assert newer.status == "done"
    docs = db.scalars(select(KnowledgeDocument)).all()
    assert len(docs) == 1 and docs[0].id == newer.document_id and docs[0].review_status == "pending"  # review starts again
    assert first.document_id != newer.document_id


def test_failed_embedding_leaves_nothing_searchable(db, tmp_path):
    def boom(texts, task):
        raise gemini.GeminiError("unavailable")

    f = tmp_path / "c.txt"
    f.write_text(SYN, encoding="utf-8")
    ingest._spent.clear()
    import app.modules.rag.ingest as ing
    ing.time.sleep = lambda s: None  # no real waiting in the test
    job = ingest.ingest_file(db, f, ingest.DocMeta(title="X", issuer="Y", category="health", language="en"), embed=boom)
    assert job.status == "failed" and job.error == "unavailable"
    assert db.query(KnowledgeDocument).count() == 0 and db.query(KnowledgeChunk).count() == 0


def test_database_refuses_approval_without_a_named_reviewer(db, tmp_path):
    job = make_doc(db, tmp_path, approve=False)
    with pytest.raises(IntegrityError):
        db.execute(text("update knowledge_document set review_status='approved' where id=:i"), {"i": job.document_id})
    db.rollback()
    with pytest.raises(ValueError):
        ingest.approve(db, job.document_id, "  ")


def test_only_approved_documents_are_searched(db, tmp_path):
    job = make_doc(db, tmp_path, approve=False)
    assert retrieve.search(db, "health worker listen options", embed=fake_embed) == []
    ingest.approve(db, job.document_id, "Test Reviewer")
    assert retrieve.search(db, "health worker listen options", embed=fake_embed)
    ingest.approve(db, job.document_id, "Test Reviewer", "rejected")
    assert retrieve.search(db, "health worker listen options", embed=fake_embed) == []


def test_hybrid_search_finds_a_specific_name_and_deduplicates(db, tmp_path):
    make_doc(db, tmp_path)
    hits = retrieve.search(db, "Sample Centre Alpha", embed=fake_embed)
    assert hits and "Alpha" in hits[0].content
    assert len({h.content[:160] for h in hits}) == len(hits)
    assert hits[0].title == "Synthetic guide" and hits[0].page == 1


def _gen(reply):
    return lambda system, prompt: reply


def test_grounded_answer_has_cited_sources_and_no_stored_text(db, tmp_path):
    make_doc(db, tmp_path)
    r = answer.chat(db, "What should a health worker do?", "en", embed=fake_embed,
                    generate=_gen("A health worker should listen without judging [1]."))
    assert r.outcome == "answered" and r.sources[0].title == "Synthetic guide" and r.sources[0].page == 1
    assert any("not professional" in n for n in r.notices) and any("older than 5 years" in n or "5 years" in n for n in r.notices)
    ev = db.scalars(select(AssistantEvent)).all()
    assert len(ev) == 1 and ev[0].outcome == "answered" and "health worker" not in str(ev[0].__dict__)


def test_invented_number_or_missing_citation_becomes_no_verified_information(db, tmp_path):
    make_doc(db, tmp_path)
    for bad in ["Call 8888 [1].", "Listen without judging.", "You are completely safe [1]."]:
        r = answer.chat(db, "What should a health worker do?", "en", embed=fake_embed, generate=_gen(bad))
        assert r.outcome == "fallback" and "does not have verified information" in r.message


def test_no_evidence_means_fallback_without_calling_the_model(db, tmp_path):
    called = []
    r = answer.chat(db, "How tall is the moon base?", "en", embed=fake_embed, generate=lambda s, p: called.append(1) or "x [1]")
    assert r.outcome == "off_topic" and not called  # no scope words and no evidence
    r = answer.chat(db, "Which survivor zebra marmalade law applies?", "en", embed=fake_embed, generate=lambda s, p: called.append(1) or "x [1]")
    assert r.outcome == "fallback" and not called  # on topic, but nothing in the sources


def test_emergency_and_refusal_never_reach_search_or_model(db):
    def boom(*a, **k):
        raise AssertionError("must not be called")

    r = answer.chat(db, "he is choking me", "en", embed=boom, generate=boom)
    assert r.outcome == "emergency" and "Get help now" in r.message
    r = answer.chat(db, "should I divorce my husband", "en", embed=boom, generate=boom)
    assert r.outcome == "refused"


def test_gemini_failure_is_reported_honestly(db, tmp_path):
    make_doc(db, tmp_path)

    def down(system, prompt):
        raise gemini.GeminiError("rate_limited")

    r = answer.chat(db, "What should a health worker do?", "en", embed=fake_embed, generate=down)
    assert r.outcome == "unavailable" and r.sources == []

    def no_embed(texts, task):
        raise gemini.GeminiError("timeout")

    assert answer.chat(db, "What should a health worker do?", "en", embed=no_embed, generate=down).outcome == "unavailable"


def test_amharic_question_gets_an_amharic_fallback(db):
    r = answer.chat(db, "ጥቃት የደረሰባት ሰው ዝሆን ሰማይ ላይ ማርማላታ", "auto", embed=fake_embed, generate=_gen("x [1]"))
    assert r.language == "am" and r.outcome == "fallback" and "ኬለላ" in r.message


H = {"X-Kelela-Client": "1"}


def test_chat_endpoint_feedback_and_voice_guards(db, tmp_path, monkeypatch):
    from app.main import app
    from app.modules.knowledge import ratelimit

    ratelimit.reset()
    make_doc(db, tmp_path)
    monkeypatch.setattr(gemini, "embed", fake_embed)
    monkeypatch.setattr(gemini, "generate", _gen("A health worker should listen [1]."))
    c = TestClient(app)
    assert c.post("/api/v1/assistant/chat", json={"question": "health worker listen options"}).status_code == 403  # needs the client header
    r = c.post("/api/v1/assistant/chat", json={"question": "health worker listen options", "language": "en"}, headers=H)
    assert r.status_code == 200 and r.json()["outcome"] == "answered" and r.json()["sources"]
    assert c.post("/api/v1/assistant/chat", json={"question": "x", "language": "fr"}, headers=H).status_code == 422
    assert c.post("/api/v1/assistant/feedback", json={"kind": "wrong_language", "language": "am", "chunk_ids": ["abc"]}, headers=H).status_code == 204
    fb = db.scalars(select(RetrievalFeedback)).one()
    assert fb.kind == "wrong_language" and fb.chunk_ids == ["abc"]
    assert c.post("/api/v1/assistant/transcribe", content=b"x", headers={**H, "content-type": "text/plain"}).status_code == 415
    assert c.post("/api/v1/assistant/transcribe", content=b"", headers={**H, "content-type": "audio/webm"}).status_code == 413
    monkeypatch.setattr(gemini, "transcribe", lambda a, m, l: "transcribed words")
    ok = c.post("/api/v1/assistant/transcribe?language=am", content=b"audio-bytes", headers={**H, "content-type": "audio/webm;codecs=opus"})
    assert ok.status_code == 200 and ok.json() == {"transcript": "transcribed words"}


def test_scope_off_topic_greeting_and_directory_never_call_the_model(db):
    def boom(*a, **k):
        raise AssertionError("must not be called")

    r = answer.chat(db, "Hello", "en", embed=boom, generate=boom)
    assert r.outcome == "off_topic" and "KELELA assistant" in r.message and r.message.startswith("Hello.")
    r = answer.chat(db, "ሰላም", "auto", embed=boom, generate=boom)
    assert r.outcome == "off_topic" and r.language == "am" and "ኬለላ" in r.message
    r = answer.chat(db, "What is the phone number of Sample Hospital in Hawassa?", "en", embed=boom, generate=boom)
    assert r.outcome == "fallback" and "do not have verified phone numbers" in r.message


def test_unrelated_question_is_off_topic_but_on_topic_without_evidence_is_a_plain_fallback(db, tmp_path):
    make_doc(db, tmp_path)
    off = answer.chat(db, "What is the capital of France?", "en", embed=fake_embed, generate=_gen("x [1]"))
    assert off.outcome == "off_topic" and "gender-based violence" in off.message and off.sources == []
    on = answer.chat(db, "Which survivor zebra marmalade law applies?", "en", embed=fake_embed, generate=_gen("NO_ANSWER"))
    assert on.outcome == "fallback" and "does not have verified information" in on.message


def test_model_can_flag_a_question_as_off_topic(db, tmp_path):
    make_doc(db, tmp_path)
    r = answer.chat(db, "What should a health worker do about football?", "en", embed=fake_embed, generate=_gen("OFF_TOPIC"))
    assert r.outcome == "off_topic" and r.sources == []


def test_ingestion_keeps_only_relevant_chunks_and_refuses_unrelated_files(db, tmp_path):
    mixed = tmp_path / "m.txt"
    mixed.write_text("SURVIVOR SUPPORT\n\nA counsellor offers psychosocial support to a survivor of violence and explains referral options. " * 6
                     + "\n\nCATERING\n\nThe coffee break menu includes tea, bread, fruit and seating arrangements for the afternoon session of the venue. " * 6, encoding="utf-8")
    job = ingest.ingest_file(db, mixed, ingest.DocMeta(title="Mixed", issuer="T", category="health", language="en"), embed=fake_embed)
    assert job.status == "done"
    texts = " ".join(c.content for c in db.scalars(select(KnowledgeChunk)))
    assert "psychosocial" in texts and "coffee break" not in texts
    junk = tmp_path / "j.txt"
    junk.write_text("The coffee break menu includes tea, bread and fruit. " * 40, encoding="utf-8")
    bad = ingest.ingest_file(db, junk, ingest.DocMeta(title="Junk", issuer="T", category="health", language="en"), embed=fake_embed)
    assert bad.status == "failed" and "nothing in this file" in bad.error
