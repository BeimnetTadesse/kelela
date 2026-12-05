# KELELA

**A survivor-controlled information, support and referral platform for gender-based violence and online abuse, built
for Ethiopia.** A website, an Android app and an API, with a safety rule behind every feature: *she decides what
happens next, and personal safety always comes before collecting evidence.*

> **Status: hackathon prototype.** All organisations, services, staff and requests are **fictional**. No request reaches
> a real service. The emergency numbers and places come from public listings and have **not** been checked by KELELA.
> Legal text and translations are drafts awaiting expert review. Not for use by real survivors yet.

**Try it:** [live demo](https://kelela-i213.onrender.com) (free hosting: it can take a few minutes to wake) ·
[Android APK](https://drive.google.com/file/d/1ynMzDUbRQy3kz3lTf3kzWv5FhSjj9X2h/view?usp=sharing)

> **Repository status:** the website (`apps/access`) is on the
> [`feature/frontend`](https://github.com/BeimnetTadesse/kelela/tree/feature/frontend) branch and is not merged into
> `main` yet. Website steps below need that folder.

**Quick links:** [API reference](docs/API.md) · [Demo script](docs/DEMO.md) ·
[Deploy: Vercel + Render](docs/DEPLOY_VERCEL_RENDER.md) · [Deploy: own server](docs/DEPLOYMENT.md) ·
[Differences from the specification](docs/DEVIATIONS.md) · [Progress and test evidence](PROGRESS.md)

## Contents

- [The problem and our approach](#the-problem-and-our-approach)
- [What it does](#what-it-does)
- [Screens](#screens)
- [Architecture](#architecture)
- [Safety and privacy by design](#safety-and-privacy-by-design)
- [The assistant](#the-assistant)
- [Languages and accessibility](#languages-and-accessibility)
- [Run it](#run-it)
- [Tests](#tests)
- [Repository layout](#repository-layout)
- [Real, simulated and not built](#real-simulated-and-not-built)
- [Data sources](#data-sources)

## The problem and our approach

A person facing violence or online abuse often does not know what support exists, cannot safely ask, and may share a
phone with the person harming them. A tool that demands an account, stores a story or acts without permission can add
to the danger.

KELELA therefore:

1. Puts **urgent help first**, on every screen, working without an account.
2. Gives **information from reviewed sources**, and says when it does not know.
3. Shares **only what she agrees to**, only with the service she picks, and shows an honest status.
4. Offers **private tools on her own phone**, and states plainly what they cannot protect against.

It follows our Software Requirements Specification (SRS v3.0) in three layers:

| Layer | For | What it is |
|---|---|---|
| **KELELA Access** | Survivors | Website and Android app |
| **KELELA Connect** | Service providers and administrators | Request inbox, verification, directory and content management |
| **KELELA Intelligence** | Both | Reviewed knowledge cards, emergency detection, document-grounded assistant |

## What it does

### Website (survivor side)

| Feature | Details |
|---|---|
| **Get help now** | A separate static page that works without the API: call buttons for police, ambulance and helplines, nearby police and health facilities, and a map. The map shows no pins until she presses *Show on map*; her position appears only if she shares it. |
| **Find services** | Filter by type, region, language or words. Each entry shows who verified it and when that expires. Shelters never show an address. |
| **What's happening?** | Plain-language examples that help her name what is happening. |
| **Online abuse** | Threats, shared images, blackmail, fake accounts, spying on a phone. |
| **Know your rights** | Short points on Ethiopian law with linked citations, marked as awaiting legal review. |
| **Guide chat** | Floating assistant, by text or voice, answering from approved documents. |
| **Contact requests** | She chooses what to share, reviews it, consents, and follows the status in *My requests*. She can withdraw. |
| **Leave this page quickly** | One button, or Esc twice: clears what the tab keeps and goes to an ordinary website. |
| **Get the App** | Direct Android download with version, size, screenshots and install warnings. |

### Android app ("Lumi")

Named and drawn like a game so that it does not stand out. It has the survivor features above, plus:

| Feature | Details | Limit |
|---|---|---|
| **Encrypted evidence record** | Photos, screenshots, voice recordings and notes, AES-256-GCM encrypted, behind a PIN. SHA-256 fingerprint per file, incident timeline, export of chosen items. | Not a legal proof; no security review yet. No video. |
| **Shake to lock** | Shake or tap the eye: a plain star-catching game replaces the app. Optional PIN. | Tested with a simulated sensor only. It hides; it erases nothing. |
| **Safety check-in timer** | Game-like reminder; prepares a text, picture message or email with chosen evidence to someone she trusts. | **Nothing is sent unless she presses send.** Sent copies are not encrypted. Automatic sending is not built. |
| **Discreet settings** | Light, dark and high-contrast themes, text size, screen reader help, privacy controls. | Screens inside still say KELELA. |

### Providers (`/provider/login`)

Password **and** authenticator code. Dashboard, inbox of their own organisation's requests only, open (recorded in the
audit trail), accept, decline, progress and close with outcome codes. Contact details appear only after opening.

### Platform administrators (`/platform/login`)

Separate sign-in and a restricted database role. Verify or suspend organisations and services, verify emergency
numbers, manage staff accounts, author and review knowledge cards, view the audit trail and aggregate counts (counts
under 10 are hidden). **They cannot read survivors' requests.**

## Screens

| Home | Get help now | Safety check-in | Hidden (game) | Settings |
|---|---|---|---|---|
| <img src="docs/screens/home.png" width="160" alt="App home screen"> | <img src="docs/screens/help.png" width="160" alt="Get help now screen"> | <img src="docs/screens/checkin.png" width="160" alt="Safety check-in screen"> | <img src="docs/screens/hidden.png" width="160" alt="Game screen shown after hiding"> | <img src="docs/screens/settings.png" width="160" alt="Settings screen"> |

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    W["Website<br/>React + TypeScript"]
    E["Static emergency page<br/>works without the API"]
    M["Android app<br/>Expo / React Native<br/>encrypted record stays on the phone"]
  end
  subgraph Server
    A["FastAPI"]
    D[("PostgreSQL<br/>+ pgvector + pg_trgm")]
  end
  G["Google Gemini API<br/>embeddings, answers, speech to text"]
  W --> A
  M --> A
  A --> D
  A --> G
```

| Part | Technology |
|---|---|
| API | Python 3.11, FastAPI, SQLAlchemy 2, Alembic (11 migrations), Pydantic |
| Database | PostgreSQL with `pgvector` and `pg_trgm`, 23 tables |
| Website | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Hook Form, Zod |
| Mobile | Expo / React Native, expo-router, secure storage, local notifications |
| AI | Gemini (chat model set by configuration; `gemini-embedding-2`, 1536 dimensions) |
| Security | Argon2 passwords, TOTP codes, Fernet-encrypted contact details, HttpOnly SameSite=Strict cookies |
| Deployment | Docker, Docker Compose, Caddy; or Vercel (website) + Render (API and database) |

## Safety and privacy by design

What the code enforces:

- **No accounts for survivors.** Browsing creates nothing on the server. An anonymous session starts only when she
  consents to a request; only a hash of its token is stored.
- **Consent is checked by the server.** A request is created only if an unexpired consent matches the recipient,
  purpose and exact list of fields. No free text, images, names of other people or location can be sent.
- **Contact details are encrypted** and deleted as soon as a request ends.
- **Honest statuses.** *Submitted* never means *accepted*. Unopened requests become *No response* after 72 hours, with
  other options shown. A request is never forwarded without new consent.
- **Questions are never stored or logged.** Search text and questions never appear in a URL.
- **Verified or hidden** for the service directory: unverified, expired or paused entries are not shown.
- **Mandatory two-step sign-in** for staff and administrators, with lockout and single-use codes. No bypass.
- **Separation:** organisations see only their own requests; the administrator database role has no access to referral,
  consent or staff tables.
- **Children:** child-protection entries are information only; no operational requests.
- **Nothing hidden or automatic on the phone:** no secret capture, no automatic upload, no alert without her action.

What it **cannot** do, and says so in the product: erase browser history or screenshots, hide that an app is installed,
protect a monitored or rooted phone, or guarantee that anyone will answer.

## The assistant

```
question
  -> emergency phrases (caught in the browser first, English and Amharic)
  -> refusal rules (doses, diagnosis, tracking people, ...) and removal of personal details
  -> reviewed knowledge cards first
  -> hybrid search of approved documents (pgvector + full text)
  -> enough evidence? otherwise "no verified information"
  -> Gemini answers only from the numbered passages
  -> checks: cites a passage, no number or article missing from the passages, no safety promises
  -> answer
```

- **Only documents approved by a named person are searched.** The database refuses "approved" without a reviewer and
  date; a changed file goes back to pending.
- Answers in **English or Amharic**; unrelated questions get a scope message.
- The chat shows plain conversational answers; source references are checked on the server and returned by the API.
- Voice input is optional (explicit start and stop; the recording is not saved). Read-aloud uses the browser's voices.
- **These checks reduce wrong answers; they cannot rule them out.**

**Evaluation** (`backend/kb/eval/`): a core set of 70 questions in English, Amharic and mixed, including emergencies,
prompt injection and unanswerable questions. Last full run (2026-12-04): correct outcome 69/70, unsafe 0/70, reply
language 70/70, Amharic retrieval hit 88%. That run used documents **before** reviewer approval and has not been repeated
since the later retrieval changes.

## Languages and accessibility

| | |
|---|---|
| Interface | English, አማርኛ (Amharic), Afaan Oromoo, ትግርኛ (Tigrinya), العربية (Arabic, right to left) |
| Translation status | **Drafts, not reviewed** by native speakers or GBV practitioners. Missing text falls back to English. |
| Assistant | English and Amharic |
| Accessibility | Skip link, keyboard use, labelled controls, page language and direction, large targets, app text size and high contrast |
| Not yet tested | With blind users, TalkBack or VoiceOver; Amharic voice on real devices |

## Run it

**Needs:** Python 3.11, Node 22, PostgreSQL 14 or newer with [pgvector](https://github.com/pgvector/pgvector), and
poppler (only to load PDF documents). A Gemini API key is needed only for the assistant and voice input.

### Option A: Docker (website and API)

With `backend/.env` filled in (see [Configuration](#configuration)):

```bash
docker compose -f deploy/docker-compose.local.yml up -d --build
```

```bash
docker compose -f deploy/docker-compose.local.yml exec api alembic upgrade head
```

```bash
docker compose -f deploy/docker-compose.local.yml exec api python -m app.cli seed
```

Open <http://localhost:8080>.

### Option B: directly on your machine

Database:

```bash
createdb kelal
```

Backend (first time):

```bash
cd backend && python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt && cp .env.example .env
```

Generate `PAYLOAD_KEY` and put it in `backend/.env`:

```bash
.venv/bin/python -c "from cryptography.fernet import Fernet;print(Fernet.generate_key().decode())"
```

```bash
.venv/bin/alembic upgrade head && .venv/bin/python -m app.cli seed
```

```bash
.venv/bin/uvicorn app.main:app --reload
```

Website, in a second terminal from the project folder:

```bash
cd apps/access && npm install && npm run dev
```

Open <http://127.0.0.1:5173>. Interactive API docs: <http://127.0.0.1:8000/api/docs>.

pgvector for Homebrew PostgreSQL 17 or newer: `brew install pgvector`. For PostgreSQL 14, build it from source:

```bash
git clone --depth 1 --branch v0.8.0 https://github.com/pgvector/pgvector.git /tmp/pgvector && cd /tmp/pgvector && make PG_CONFIG=/opt/homebrew/bin/pg_config PG_SYSROOT="$(xcrun --show-sdk-path)" && make install PG_CONFIG=/opt/homebrew/bin/pg_config PG_SYSROOT="$(xcrun --show-sdk-path)"
```

Windows has not been tested. The same steps apply with `.venv\Scripts\` paths and `$env:PYTHONPATH = "."`.

### Android app

Needs Android Studio (SDK and an emulator) and JDK 21; the API must be running.

```bash
cd apps/mobile && npm install && npm run android
```

Release builds need `EXPO_PUBLIC_API_URL=https://...` and your own signing key: see
[DEPLOYMENT.md](docs/DEPLOYMENT.md), step 6. The APK offered on the website today has **no server address** (urgent
help, the record, shake to lock and the timer work; services, chat and requests do not) and is signed with a
development key. More in [apps/mobile/README.md](apps/mobile/README.md).

### Configuration

Set in `backend/.env` (never committed). Template: `backend/.env.example`.

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL address |
| `PLATFORM_DATABASE_URL` | Optional; address for the restricted `kelal_platform` role |
| `PAYLOAD_KEY` | **Required.** Encrypts contact details and authenticator secrets |
| `ENVIRONMENT` | `development` or `production` (secure cookies, no API docs, no simulator) |
| `CORS_ORIGINS` | Allowed website addresses |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_2` | Assistant and voice; the second is used when the first reaches its quota |
| `GEMINI_CHAT_MODEL` | Chat model name |
| `GEMINI_EMBEDDING_MODEL`, `GEMINI_EMBEDDING_DIMENSION` | Keep `gemini-embedding-2` and `1536` |
| `ENABLE_PROVIDER_SIMULATOR` | Demo only: lets a script stand in for a provider |
| `RAG_ALLOW_UNREVIEWED` | Local testing only; leave `false` |

On the unpaid Gemini tier, Google may use submitted content; use a billed project before real people type anything
([terms](https://ai.google.dev/gemini-api/terms)).

### Demo accounts

`seed` creates fictional provider and administrator accounts with random passwords and authenticator keys, written only
to `backend/seed_credentials.local.txt` (git-ignored). There are no default passwords. Add
`--owner-email you@example.com` to create accounts for your own address.

In development, `python -m app.cli totp provider` (or `platform`) prints the current 6-digit code for the owner demo
account. The second step is still required.

### Commands

Run from `backend/` with `.venv/bin/python -m app.cli <command>`:

| Command | Does |
|---|---|
| `seed` | Load regions, emergency listings, the fictional directory and demo accounts |
| `export-emergency` | Refresh the offline emergency data used by the website and app |
| `purge` | Delete expired sessions and requests |
| `rag-ingest --dir FOLDER` | Load documents listed in `kb/sources.json` (they stay *pending*) |
| `rag-docs`, `rag-jobs` | List documents and loading jobs |
| `rag-approve ID --reviewer "Full Name"` | A named person who has read it approves a document |
| `rag-eval` | Run the evaluation set against the live model |

The original documents are not stored in the repository. A fresh install has no approved documents, so the assistant
says it has no verified information until some are loaded and approved.

## Tests

Last run 2026-12-05:

| Part | Tests | Command |
|---|---|---|
| Backend | 916 passed | `cd backend && .venv/bin/pytest -q` (uses a separate `kelal_test` database) |
| Website | 219 passed, lint 0 errors | `cd apps/access && npm test && npm run lint && npm run build` |
| Mobile | 32 passed, type check clean | `cd apps/mobile && npm test && npm run typecheck` |

They cover consent enforcement, the request state machine, organisation isolation, sign-in and lockout, verification and
expiry rules, assistant guards, the encrypted record rules, and the check-in and shake logic.

Also tried by hand: the Docker setup on a Mac, and the app on an Android emulator. **Not tested:** a real phone, iPhone,
delivery of messages and emails, and the hosted demo.

## Repository layout

```
backend/            API
  app/modules/      emergency, services, knowledge, rag, referrals, session, staff, platform
  app/db/           models and the restricted platform session
  alembic/          database migrations
  kb/               document list, platform help text, evaluation sets
  tests/
apps/access/        website: survivor pages, /provider, /platform, emergency page
apps/mobile/        Android app (reads translations and rules from apps/access)
deploy/             Dockerfiles, Compose files, Caddy configuration
docs/               API reference, openapi.json, deployment, demo script, deviations
PROGRESS.md         what was built, how it was checked, what is open
```

## Real, simulated and not built

**Implemented and tested on synthetic data:** everything under [What it does](#what-it-does), with the limits noted there.

**Simulated:**
- No real provider, service or hotline receives a request. The screens say so.
- Services, organisations, staff and card reviewers are fictional.

**Not built yet:**
- Automatic check-in alerts, sharing location with a trusted contact, video in the record, iPhone release
- SMS/USSD channel, offline cache, content-free alerts to providers
- Row-level security in the database, a limited database user for the API, database-enforced append-only audit
- Self-service password reset, continuous integration
- Right-to-left layout in the app

**Needed before real use:** verified numbers, places and services from partners; review by a qualified Ethiopian legal
professional, GBV practitioners, clinicians and native speakers; testing with survivors' advocates and on real phones;
a security review and penetration test; a privacy notice, lawful basis and retention schedule; provider agreements; and
confirmation of the right to use the source documents and the app icon.

## Data sources

- **Places:** police and health facility listings © [OpenStreetMap](https://www.openstreetmap.org/copyright)
  contributors (ODbL); map tiles from OpenStreetMap. Not checked by KELELA.
- **Emergency numbers:** public listings, not yet confirmed by calling.
- **Assistant documents:** GBV guidance and manuals, a research report on technology-facilitated violence, the 2004
  Criminal Code of Ethiopia (English) and KELELA's own help pages. The licences of several documents are **not yet
  confirmed** (`backend/kb/sources.json`).

## Licence

No licence has been chosen yet, so all rights are reserved by the project team. Third-party components keep their own
licences.
