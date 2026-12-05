"""Command-line helpers.  Run from backend/ with the venv active:

    python -m app.cli seed
    python -m app.cli export-emergency [--out PATH]
    python -m app.cli totp provider|platform [--email ADDRESS]   (development only)
    python -m app.cli rag-ingest --dir FOLDER [--manifest kb/sources.json] [--only FILE]
    python -m app.cli rag-docs | rag-jobs
    python -m app.cli rag-approve DOC_ID --reviewer "Full Name"   (records who approved it)
"""
import argparse
import json
from pathlib import Path

from app.db.session import SessionLocal
from app.modules.emergency.service import build_payload
from app.seeds.emergency import seed_emergency
from app.seeds.knowledge import seed_knowledge
from app.seeds.services import seed_services
from app.seeds.platform import seed_owner_platform, seed_platform
from app.seeds.staff import CRED_FILE, seed_owner_staff, seed_staff

DEFAULT_OUT = Path(__file__).resolve().parents[2] / "apps" / "access" / "public" / "emergency-data.json"


def export_emergency(out: Path) -> dict:
    with SessionLocal() as db:
        payload = build_payload(db)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return payload


def print_totp(realm: str, email: str | None) -> int:
    """Development convenience: prints ONLY the current code, never the secret. It does not skip or
    weaken the second sign-in step (you still enter email, password and this code). Refused in
    production and for any account that is not a FICTIONAL demo account."""
    import time

    import pyotp
    from sqlalchemy import select

    from app.core.config import settings
    from app.db.models import PlatformUser, StaffUser
    from app.modules.referrals import crypto

    if settings.environment == "production":
        print("refused: not available in production")
        return 1
    model = StaffUser if realm == "provider" else PlatformUser
    with SessionLocal() as db:
        q = select(model).where(model.display_name.ilike("%FICTIONAL%"))
        q = q.where(model.email == email.strip().lower()) if email else q.where(model.display_name.ilike("%owner demo%"))
        users = list(db.scalars(q))
        if len(users) != 1:
            print("no single matching FICTIONAL demo account; pass --email" if not users else "several matches; pass --email")
            return 1
        secret = crypto.decrypt_text(users[0].totp_secret_enc)
        who = users[0].email
    left = 30 - int(time.time()) % 30
    print(f"{who}: {pyotp.TOTP(secret).now()}  (valid for about {left} seconds; use it once)")
    return 0


def main() -> None:
    ap = argparse.ArgumentParser(prog="app.cli")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sd = sub.add_parser("seed", help="load synthetic seed data (idempotent)")
    sd.add_argument("--owner-email", help="also create a legal-aid provider and a platform admin demo account with this email")
    sub.add_parser("purge", help="delete expired synthetic sessions/requests (retention)")
    tp = sub.add_parser("totp", help="print the current 6-digit sign-in code for a FICTIONAL demo account (development only)")
    tp.add_argument("realm", choices=["provider", "platform"])
    tp.add_argument("--email", help="default: the owner demo account of that realm")
    ex = sub.add_parser("export-emergency", help="write the static emergency JSON")
    ex.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ri = sub.add_parser("rag-ingest", help="ingest documents listed in the manifest (extract, chunk, embed with Gemini)")
    ri.add_argument("--dir", type=Path, required=True, help="folder holding the original files")
    ri.add_argument("--manifest", type=Path, default=Path(__file__).resolve().parents[1] / "kb" / "sources.json")
    ri.add_argument("--only", help="ingest just this file name")
    sub.add_parser("rag-docs", help="list ingested documents and their review status")
    sub.add_parser("rag-jobs", help="list ingestion jobs (status and errors)")
    rc = sub.add_parser("rag-clean", help="remove chunks that are not about GBV, online abuse, survivor support or related laws (preview unless --apply)")
    rc.add_argument("--apply", action="store_true")
    re_ = sub.add_parser("rag-eval", help="run the synthetic bilingual evaluation against live Gemini")
    re_.add_argument("--limit", type=int)
    re_.add_argument("--offset", type=int, default=0, help="skip the first N cases")
    re_.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "kb" / "eval" / "rag_results.json")
    ra = sub.add_parser("rag-approve", help="record that a named person approved a document for answering")
    ra.add_argument("doc_id")
    ra.add_argument("--reviewer", required=True)
    ra.add_argument("--reject", action="store_true")
    args = ap.parse_args()

    if args.cmd == "seed":
        with SessionLocal() as db:
            seed_emergency(db)
            seed_services(db)
            seed_knowledge(db)
            created = seed_staff(db)
            created += [None] * seed_platform(db)
            if args.owner_email:
                created += [None] * (int(seed_owner_staff(db, args.owner_email)) + int(seed_owner_platform(db, args.owner_email)))
        if created:
            print(f"created {len(created)} synthetic staff/platform accounts; credentials are in {CRED_FILE}")
        print("seeded regions, emergency entries, directory (all fictional)")
    elif args.cmd == "purge":
        from app.modules.referrals.service import purge_expired
        with SessionLocal() as db:
            print(purge_expired(db))
    elif args.cmd == "totp":
        raise SystemExit(print_totp(args.realm, args.email))
    elif args.cmd == "export-emergency":
        p = export_emergency(args.out)
        print(f"wrote {args.out}: {len(p['numbers'])} numbers, {len(p['facilities'])} facilities (synthetic={p['includes_synthetic']})")

    elif args.cmd.startswith("rag-"):
        rag_command(args)


def rag_command(args) -> None:
    from datetime import date as _date

    from sqlalchemy import select

    from app.db.models import IngestionJob, KnowledgeDocument
    from app.modules.rag import ingest

    with SessionLocal() as db:
        if args.cmd == "rag-ingest":
            manifest = json.loads(args.manifest.read_text(encoding="utf-8"))["documents"]
            for d in manifest:
                if args.only and d["file"] != args.only:
                    continue
                if d.get("ingest") is False:
                    print(f"skip   {d['file']}: {d.get('skip_reason', 'marked not to ingest')}")
                    continue
                path = (Path(__file__).resolve().parents[1] / d["_dir"] if d.get("_dir") else args.dir) / d["file"]
                if not path.exists():
                    print(f"MISSING {path}")
                    continue
                meta = ingest.DocMeta(
                    title=d["title"], issuer=d["issuer"], category=d["category"], language=d.get("language"),
                    source_url=d.get("source_url"), licence=d.get("licence", "unknown: check before use"),
                    publication_date=_date.fromisoformat(d["publication_date"]) if d.get("publication_date") else None)
                job = ingest.ingest_file(db, path, meta, progress=lambda a, b, n=d["file"]: print(f"  {n}: {a}/{b} chunks", end="\r"))
                print(f"{job.status:9} {d['file']}  chunks={job.chunks_embedded}/{job.chunks_total}  {job.error or ''}")
        elif args.cmd == "rag-docs":
            for d in db.scalars(select(KnowledgeDocument).order_by(KnowledgeDocument.title)):
                print(f"{d.id}  {d.review_status:8} {d.language} {d.category:16} {d.title[:70]}  (reviewer: {d.reviewed_by or '-'})")
        elif args.cmd == "rag-jobs":
            for j in db.scalars(select(IngestionJob).order_by(IngestionJob.started_at.desc()).limit(40)):
                print(f"{j.started_at:%Y-%m-%d %H:%M} {j.status:9} {j.chunks_embedded}/{j.chunks_total} {j.file_name}  {j.error or ''}")
        elif args.cmd == "rag-clean":
            from collections import defaultdict

            from app.db.models import KnowledgeChunk
            from app.modules.rag.relevance import is_relevant

            docs = {d.id: d for d in db.scalars(select(KnowledgeDocument))}
            stats, gone = defaultdict(lambda: [0, 0]), []
            for c in db.scalars(select(KnowledgeChunk).order_by(KnowledgeChunk.document_id, KnowledgeChunk.chunk_index)):
                d = docs[c.document_id]
                ok = is_relevant(c.content, d.category)
                stats[d.title[:60]][0 if ok else 1] += 1
                if not ok:
                    gone.append((c, d))
            audit = Path(__file__).resolve().parents[1] / "kb" / "eval" / "removed_chunks.tsv"
            audit.write_text("document\tpage\ttokens\tstart_of_text\n" + "".join(
                f"{d.title[:50]}\t{c.page_number}\t{c.token_estimate}\t{c.content[:120].replace(chr(9), ' ').replace(chr(10), ' ')}\n" for c, d in gone), encoding="utf-8")
            for k, (keep, drop) in stats.items():
                print(f"{k:62} keep {keep:4}  remove {drop:4}")
            print(f"audit list of removed text: {audit}")
            if args.apply:
                from sqlalchemy import delete as _del
                db.execute(_del(KnowledgeChunk).where(KnowledgeChunk.id.in_([c.id for c, _ in gone])))
                db.commit()
                print(f"removed {len(gone)} chunks")
            else:
                print("preview only: nothing deleted. Add --apply to remove.")
        elif args.cmd == "rag-eval":
            from app.core.config import settings
            from app.rag_eval import run

            res = run(args.limit, offset=args.offset)
            res["note"] = ("Run with RAG_ALLOW_UNREVIEWED=true: sources were NOT yet approved by a named reviewer." if settings.rag_allow_unreviewed
                           else "Approved sources only.")
            args.out.write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
            for g, v in res["summary"].items():
                print(g, v)
        elif args.cmd == "rag-approve":
            import uuid

            doc = ingest.approve(db, uuid.UUID(args.doc_id), args.reviewer, "rejected" if args.reject else "approved")
            print(f"{doc.title}: {doc.review_status} by {doc.reviewed_by} on {doc.reviewed_on}")


if __name__ == "__main__":
    main()
