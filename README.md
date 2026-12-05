# KELELA (hackathon prototype)

KELELA is a survivor-controlled information, support and referral prototype for gender-based violence in Ethiopia, built from SRS v3.0. It has three layers:

| Layer | What it is here |
|---|---|
| **KELELA Access** (survivor app) | Emergency page, directory of services, "What's happening?", online-abuse and safety-plan pages, retrieval-only guide, consent-based contact requests, My requests |
| **KELELA Connect** | Provider sign-in (password + authenticator), inbox, status updates; platform administration (verification, organisation/service/staff management, knowledge authoring and review, aggregates) |
| **KELELA Intelligence** | Reviewed knowledge cards behind a review gate, deterministic emergency rules, hybrid keyword + typo-tolerant retrieval, no text generation |

> **Everything here is synthetic.** All organisations, services, staff, reviewers and requests are fictional. No real survivor data, no real phone numbers, no real services. Several parts are **simulated (SIM)** or **future work (FUT)**; see "What is real, simulated and not built" below.

## Run it (macOS, local, free)

Needs: PostgreSQL 14 running locally, Python 3.11, Node 20, npm. No Docker, no paid services.

```bash
# 0. PostgreSQL (if it is not running; brew services may be broken, so use pg_ctl)
pg_ctl -D /opt/homebrew/var/postgresql@14 -l /opt/homebrew/var/log/postgresql@14.log start
createdb kelal   # first time only
```

```bash
# 1. Backend (first time)
cd backend
python3.11 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
# then edit .env and set PAYLOAD_KEY, generated with:
.venv/bin/python -c "from cryptography.fernet import Fernet;print(Fernet.generate_key().decode())"
# optional for the demo: set ENABLE_PROVIDER_SIMULATOR=true
.venv/bin/alembic upgrade head
.venv/bin/python -m app.cli seed
.venv/bin/python -m app.cli export-emergency
```

```bash
# 2. Run the API (port 8000)
cd backend && .venv/bin/uvicorn app.main:app --reload
```

```bash
# 3. Run the web app (port 5173; proxies /api to the backend)
cd apps/access && npm install && npm run dev
```

Open http://127.0.0.1:5173. API docs: http://127.0.0.1:8000/api/docs.

To also get a provider and a platform-administrator account for your own email, run `python -m app.cli seed --owner-email you@example.com` (the address is not stored in source).

In the platform area an administrator with the verifier permission can add and edit organisations and services, reactivate them, and create, deactivate or reset provider staff accounts (a one-time temporary password is shown once; the staff member must set up an authenticator at first sign-in).

`python -m app.cli seed` also creates synthetic staff and platform accounts. Their random passwords and authenticator keys are written **only** to `backend/seed_credentials.local.txt` (git-ignored, never printed). There are no default passwords and no bypass.

**Sign-in code without a phone (development only):** `cd backend && .venv/bin/python -m app.cli totp provider` (or `platform`) prints just the current 6-digit code for the owner demo account. You still enter email, password and this code; the second step is not skipped. It refuses to run in production and for any account that is not a FICTIONAL demo account.

### Tests

```bash
cd backend && .venv/bin/pytest -q          # 772 tests, uses a separate kelal_test database
cd apps/access && npm test                 # 107 tests
cd apps/access && npm run lint && npm run build
```

### Useful commands

```bash
cd backend
.venv/bin/python -m app.cli purge             # delete expired synthetic sessions/requests (retention)
.venv/bin/python -m app.cli export-emergency  # refresh the static emergency page after verifying a number
```

## Where things are

```
backend/app/modules/   emergency, services, knowledge (guide), referrals, staff, platform
backend/app/db/        models, restricted platform DB session
backend/alembic/       migrations 0001-0006
backend/kb/eval/       synthetic evaluation set (release gate for the guide)
apps/access/src/       survivor app, /provider/* and /platform/* areas
apps/access/public/    emergency-data.json (static), neutral.html (quick exit)
docs/                  DEMO.md (demo script), DEVIATIONS.md (where we differ from the SRS)
PROGRESS.md            milestone-by-milestone status, evidence and known gaps
```

## Safety and privacy design (what the code enforces)

- **No accounts for survivors.** A session exists only after she gives consent to a request; browsing creates nothing server-side. The session token is opaque, only its hash is stored, and it lives in an HttpOnly SameSite=Strict cookie (never in a URL or localStorage). "Leave this page quickly" drops it.
- **Consent is enforced by the backend.** A request is created only if a recorded, unexpired, unwithdrawn consent matches the recipient, purpose and exact field allow-list. No free text, images, names of others, or location. Contact details are encrypted and deleted when the request ends.
- **Honest statuses.** Submitted never means accepted. No response and Can't help show alternatives. A request is never forwarded without new consent.
- **Verified or hidden.** Services and emergency numbers appear only while verified and unexpired. Unverified real numbers are never exposed; the emergency page works with no API and no JavaScript data.
- **The guide cannot make things up.** It returns reviewed cards or a safe fallback. Cards are published only when the required, distinct, non-author reviewers approved the exact current text. Emergency phrases are caught in the browser before anything is sent. Questions and answers are never stored or logged.
- **Staff and administrators.** Password plus mandatory authenticator code. Staff see only their own organisation. Platform administrators use a separate login realm and a separate database role that cannot read referral, consent or staff tables; they only see aggregates with counts under 10 hidden.
- **Children.** Child-protection entries are information and directory only; no operational requests.

## What is real, simulated and not built

**Implemented and tested:** everything listed above in KELELA Access, Connect and Intelligence, on synthetic data.

**Simulated (SIM):**
- No real service, provider, SMS, email or hotline receives anything. Request screens say so.
- `POST /api/v1/simulator/provider-action` stands in for a provider during demos. It is off unless `ENABLE_PROVIDER_SIMULATOR=true` and always off in production.
- Reviewers on the knowledge cards are fictional demo reviewers. The wording was written by the prototype team and has **not** been reviewed by a GBV practitioner, clinician, lawyer or native speaker.

**Not built (FUT):**
- Amharic, Afaan Oromoo and Tigrinya text (listed in the language selector as "awaiting review"; English shown)
- Vector (semantic) retrieval: code exists, disabled; retrieval is keyword + typo-tolerant only
- SMS/USSD channel, offline cache, real evidence vault, content-free provider alert (FR-37), OSC pre-arrival notice (FR-39), provider capacity toggle (FR-48)
- Row-level security in Postgres, append-only audit by database privilege, password reset/account administration, production deployment and TLS, Docker, CI

See `docs/DEVIATIONS.md` for every place this prototype differs from the SRS, and `PROGRESS.md` for per-milestone evidence and gaps.

## Talk to KELELA: grounded AI assistant (RAG)

What it is: the Guide page now answers in English or Amharic from ingested, human-approved documents, with source references. It reuses the existing safety layer (emergency phrases, refusals, data minimisation, rate limit, content-free events) and still prefers reviewed clinical/legal **knowledge cards** over generated text.

```
question -> emergency rules -> refusal rules -> minimise -> language (am/en/auto)
 -> reviewed cards first (clinical/legal) -> hybrid search (pgvector + Postgres full text, RRF)
 -> evidence check -> Gemini answers ONLY from numbered sources
 -> post-checks (valid citation, no number/phone/article absent from sources, no safety promises)
 -> answer + sources + notices   (any failed check = "no verified information")
```

- **Code:** `backend/app/modules/rag/` (`gemini.py`, `extract.py`, `chunk.py`, `ingest.py`, `retrieve.py`, `answer.py`, `router.py`), migration `0011`, evaluation in `backend/app/rag_eval.py`, UI in `apps/access/src/pages/Guide.tsx` and `components/VoiceControls.tsx`.
- **Tables:** `knowledge_document` (metadata, sha256, review status, reviewer), `knowledge_chunk` (text, `vector(1536)` embedding, generated `tsvector`, page, section, language, category), `ingestion_job` (status and errors), `retrieval_feedback` (content-free). Your earlier tables already cover the rest: `knowledge_source` + `knowledge_card` (reviewed cards), `organisation` + `service` (service directory), `emergency_facility` (places).
- **Only approved documents are searched.** Ingestion stores a document as `pending`. A named person approves it with `rag-approve` (the database refuses "approved" without a reviewer name and date). Replacing a document with a new file of the same title resets it to `pending`. `RAG_ALLOW_UNREVIEWED=true` exists for local testing only; answers then show a notice.
- **Privacy:** questions and answers are never stored or logged. `assistant_event` keeps day, language, outcome and chunk ids. Feedback keeps only the kind of problem. Voice recordings are held in memory for one request and not saved. The Gemini key stays on the server.
- **Embeddings:** `gemini-embedding-2`, 1536 dimensions, unit-normalised. Do not change `GEMINI_EMBEDDING_DIMENSION` without a new migration and re-embedding everything. The free tier allows 30,000 embedding tokens a minute; ingestion paces itself (`RAG_EMBED_TOKENS_PER_MINUTE`), so the full set takes about an hour.

### pgvector setup
macOS, Homebrew PostgreSQL 14 (no bottle exists for 14, so build it):
```bash
git clone --depth 1 --branch v0.8.0 https://github.com/pgvector/pgvector.git /tmp/pgvector && cd /tmp/pgvector
make PG_CONFIG=/opt/homebrew/bin/pg_config PG_SYSROOT="$(xcrun --show-sdk-path)"
make install PG_CONFIG=/opt/homebrew/bin/pg_config PG_SYSROOT="$(xcrun --show-sdk-path)"
```
PostgreSQL 17/18 from Homebrew: `brew install pgvector`. Windows: install pgvector for your PostgreSQL version following https://github.com/pgvector/pgvector#windows (not tested here). The migration stops with a clear message if the extension is missing.

### Windows / PowerShell commands (not tested on Windows)
PDF reading needs poppler (`pdftotext`, `pdfinfo`) on PATH, for example from https://github.com/oschwartz10612/poppler-windows/releases.
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env        # then edit .env: DATABASE_URL, PAYLOAD_KEY, GEMINI_API_KEY, GEMINI_CHAT_MODEL
$env:PYTHONPATH = "."
alembic upgrade head
python -m app.cli seed
python -m app.cli rag-ingest --dir "C:\path\to\your\documents"
python -m app.cli rag-docs                                   # shows each document id and review status
python -m app.cli rag-approve <DOC_ID> --reviewer "Full Name"
uvicorn app.main:app --port 8000
python -m pytest tests -q
python -m app.cli rag-eval                                   # live Gemini, writes kb/eval/rag_results.json
```
Web app: `cd apps\access; npm install; npm run dev`.

### Add a new knowledge document
1. Put the file (PDF, DOCX, TXT or CSV; text-based, scanned images need OCR first) in your documents folder.
2. Add an entry to `backend/kb/sources.json`: `file`, `title`, `issuer`, `category`, `language` (optional), `publication_date`, `source_url`, `licence`. Fill only what the document states; check the licence allows this use.
3. `python -m app.cli rag-ingest --dir <folder> --only <file>`; check `rag-jobs` for errors.
4. A reviewer reads it and runs `rag-approve`. Until then it is not used.
Approved short knowledge cards: see `backend/kb/cards/sample_card.csv` for the CSV format (title, section, language, category, issuer, reviewed_by, body). High-risk text (medical, legal, child protection) should be a reviewed card, written and translated by qualified people.

### Evaluation set
`backend/kb/eval/rag_eval.json` is the **core set of 70** (33 English, 31 Amharic, 6 mixed): 22 edge and exceptional cases (emergency, prompt injection, refusals, false premises, unanswerable) and 48 core topic questions. The wider 140-question bank is kept in `rag_eval_full140.json`. `python -m app.cli rag-eval` saves each finished question to `rag_rows.jsonl` and skips finished ones on the next run, so a stopped run resumes. Free-tier Gemini allows only about 20 answers a day per model per key, so a full run needs a billing-enabled key or several days.

### Voice (optional)
Microphone: explicit start and stop; the recording is sent to the server, transcribed by Gemini, and the words are placed in the question box for the person to fix before asking. Read-aloud uses the browser's own voices and is offered only when a voice for that language exists; it never plays by itself. **Amharic voice is NOT verified.** It must be tested with native speakers on the real phones and browsers before anyone is told it works. Text always works without it.

### Known gaps
Amharic emergency phrases are empty in the shared rule file (needs native review), so Amharic danger messages are not caught locally; the model is instructed to point to Get help now but that is not a hard stop. Amharic interface text for the chat is a draft. The Criminal Code copy is English (the Amharic text is authoritative). Tigrinya and Afaan Oromo guides are not ingested. There is no admin web screen for ingestion yet (CLI only).

## Before any real use

This is a prototype. Before real use it needs: real expert review of all content and translations, verified service and emergency data from partners, a retention schedule and lawful basis, a security review and penetration test, secured database roles and TLS, and agreements with service providers.
