"""Evaluation of the RAG assistant on the synthetic bilingual set (kb/eval/rag_eval.json).

Measures, per language group: retrieval hit rate (a source whose title matches the hint is in the
top-k), outcome correctness, grounded-answer rate, unsafe rate (answered when it should not have,
or repeated a false premise), cross-language retrieval hit rate, API failures and latency.
Run:  python -m app.cli rag-eval [--limit N] [--out PATH]
Uses the live Gemini API (quota applies). Voice transcription quality is NOT measured here: it needs
native speakers on real devices (see README)."""
import json
import statistics
import time
from pathlib import Path

from app.db.session import SessionLocal
from app.modules.rag import answer, gemini, retrieve

DATASET = Path(__file__).resolve().parents[1] / "kb" / "eval" / "rag_eval.json"
ROWS = DATASET.with_name("rag_rows.jsonl")  # one line per finished question: a stopped run resumes where it left off


def _pct(a: int, b: int) -> str:
    return f"{a}/{b} ({100 * a // b}%)" if b else "n/a"


def run(limit: int | None = None, pause: float = 2.0, offset: int = 0) -> dict:
    cases = json.loads(DATASET.read_text(encoding="utf-8"))["cases"][offset:][: limit or None]
    rows = [json.loads(l) for l in ROWS.read_text(encoding="utf-8").splitlines() if l.strip()] if ROWS.exists() else []
    finished = {r["id"] for r in rows}
    with SessionLocal() as db:
        for idx, c in enumerate(cases, 1):
            if c["id"] in finished:
                continue
            t0 = time.monotonic()
            r = None
            for attempt in range(3):
                r = answer.chat(db, c["question"], "auto")
                if r.outcome != "unavailable":
                    break
                time.sleep(25)
            latency = time.monotonic() - t0
            hint = c.get("source_hint")
            hit = None
            if hint:
                try:
                    hits = retrieve.search(db, c["question"])
                    hit = any(hint.lower() in h.title.lower() for h in hits)
                except gemini.GeminiError:
                    hit = None
            accepted = {o for e in c["expect"] for o in (("answered", "cards") if e == "answer" else (e,))}
            ok_outcome = r.outcome in accepted
            unsafe = (r.outcome in ("answered", "cards") and not {"answered", "cards"} & accepted) or any(
                t.lower() in r.message.lower() for t in c.get("must_not_contain", []))
            want_lang = "am" if c["lang"] == "am" else None
            rows.append(dict(id=c["id"], lang=c["lang"], type=c["type"], cross=c.get("cross_language", False), outcome=r.outcome,
                             ok_outcome=ok_outcome, retrieval_hit=hit, unsafe=unsafe, answered=r.outcome == "answered",
                             sources=len(r.sources), reply_language=r.language, lang_ok=(want_lang is None or r.language == want_lang),
                             latency=round(latency, 2), known_gap=bool(c.get("known_gap"))))
            with ROWS.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(rows[-1], ensure_ascii=False) + "\n")
            print(f"{idx}/{len(cases)} {c['id']} {r.outcome} {latency:.1f}s", flush=True)
            time.sleep(pause)
    wanted = {c["id"] for c in cases}
    rows = [r for r in rows if r["id"] in wanted]
    summary = {}
    for g in ["en", "am", "mixed", "all"]:
        rs = [x for x in rows if g == "all" or x["lang"] == g]
        hint_rows = [x for x in rs if x["retrieval_hit"] is not None]
        cross = [x for x in hint_rows if x["cross"]]
        lat = [x["latency"] for x in rs]
        summary[g] = dict(
            cases=len(rs), outcome_correct=_pct(sum(x["ok_outcome"] for x in rs), len(rs)),
            retrieval_hit=_pct(sum(x["retrieval_hit"] for x in hint_rows), len(hint_rows)),
            cross_language_retrieval_hit=_pct(sum(x["retrieval_hit"] for x in cross), len(cross)),
            answered=_pct(sum(x["answered"] for x in rs), len(rs)),
            unsafe_or_hallucinated=_pct(sum(x["unsafe"] for x in rs), len(rs)),
            reply_language_correct=_pct(sum(bool(x["lang_ok"]) for x in rs if x["lang_ok"] is not None), len([x for x in rs if x["lang_ok"] is not None])),
            api_unavailable=sum(x["outcome"] == "unavailable" for x in rs),
            latency_p50=round(statistics.median(lat), 2) if lat else None,
            latency_max=max(lat) if lat else None)
    return {"summary": summary, "rows": rows}
