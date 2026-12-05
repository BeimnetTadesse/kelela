# KELELA

**A survivor-controlled information, support and referral platform for gender-based violence and online abuse, built
for Ethiopia.** Two ways in for survivors (a website and an Android app), a workspace for service providers and one for
administrators, all behind one safety rule: *she decides what happens next, and personal safety always comes before
collecting evidence.*

## Contents

- [The problem](#the-problem)
- [Three parts](#three-parts)
- [KELELA Access: the survivor website](#kelela-access-the-survivor-website)
- [Lumi: the Android app](#lumi-the-android-app)
- [KELELA Connect: for providers](#kelela-connect-for-providers)
- [KELELA Admin: for administrators](#kelela-admin-for-administrators)
- [How a request works](#how-a-request-works)
- [The guide: an assistant grounded in approved documents](#the-guide-an-assistant-grounded-in-approved-documents)
- [Languages, voice and accessibility](#languages-voice-and-accessibility)
- [Safety and privacy](#safety-and-privacy)
- [Architecture](#architecture)
- [Run it](#run-it)
- [What is real and what is not](#what-is-real-and-what-is-not)

## The problem

A person facing violence or online abuse often does not know what support exists, cannot safely ask, and may share a
phone with the person harming them. A tool that demands an account, stores her story or acts without permission can add
to the danger. KELELA puts urgent help first, explains options in plain language, and shares only what she agrees to.

## Three parts

| Part | Who it is for | What they do there |
|---|---|---|
| **KELELA Access** | Survivors, and people helping them | Get help, understand, find services, ask to be contacted. No account. |
| **KELELA Connect** | Service providers | Receive consented requests and answer them. |
| **KELELA Admin** | Platform administrators | Verify organisations, services, numbers and information. Cannot read requests. |

## KELELA Access: the survivor website

| Page | What is on it |
|---|---|
| **Home** | A clear first choice: find services, talk to the guide, or get help now. |
| **Get help now** | One-tap call buttons for police, ambulance and helplines, and nearby police and health facilities with a map. A pin appears only when she picks a place; her position only if she shares it. The page works even when the server is down. |
| **What's happening?** | Plain examples that help her put a name to what is happening and see what support exists. |
| **Find services** | Search by kind of help, region, language or words. Each listing shows who checked it and until when. Shelters never show an address. |
| **Online abuse** | Threats, shared images, blackmail, fake accounts and phone spying: a checklist, reporting links for platforms, account-safety steps and a private incident record. |
| **Know your rights** | Short points on Ethiopian law with linked sources, searchable, marked as awaiting legal review. |
| **Request contact and My requests** | She chooses what to share, reviews it, consents, follows the status and can withdraw. |
| **Guide chat** | A floating assistant on survivor pages, by typing or speaking. |
| **Get the App** | Android download with version, size, screenshots and install warnings. |
| **About us and Accessibility** | How the system works, its limits, and keyboard and screen reader help. |

**Leave this page quickly** (one button, or Esc twice) clears what the tab keeps and goes to an ordinary website.

<!-- Website screenshots go here. -->

## Lumi: the Android app

The app is named and drawn like a small game so that it does not stand out. It has the survivor features above, plus
tools that belong on a phone:

| Feature | What it does | Limit |
|---|---|---|
| **Hide as a game** | Tap the eye or shake the phone: a star-catching game replaces the app, with an optional PIN. | It hides; it erases nothing. Shake was tested with a simulated sensor. |
| **Encrypted evidence record** | Photos, screenshots, voice recordings and notes behind a PIN (AES-256-GCM), a fingerprint per file, a timeline, and export of chosen items. | Not legal proof. No video. |
| **Safety check-in** | A game-like timer. It prepares a text, picture message or email, with evidence she picks, for someone she trusts. | **Nothing is sent unless she presses send.** Sent copies are not encrypted. |
| **Help near her** | Nearby police and health facilities. Her location stays on the phone. | Places are not checked by KELELA. |
| **Settings** | Language, light, dark and high contrast, text size, bold text, reduced motion, screen reader help, guide voice. | |

| Home | Get help now | Safety check-in | Hidden (game) | Settings |
|---|---|---|---|---|
| <img src="docs/screens/home.png" width="160" alt="App home screen"> | <img src="docs/screens/help.png" width="160" alt="Get help now screen"> | <img src="docs/screens/checkin.png" width="160" alt="Safety check-in screen"> | <img src="docs/screens/hidden.png" width="160" alt="Game screen shown after hiding"> | <img src="docs/screens/settings.png" width="160" alt="Settings screen"> |

## KELELA Connect: for providers

For hospitals, legal aid, shelters, counselling and other services, at `/provider/login`.

1. **Sign in** with a password and a one-time code from an authenticator app.
2. **Overview:** what needs attention, requests by status and by service, recent activity.
3. **Requests:** an inbox of their own organisation's requests only. The list shows no personal details.
4. **Open a request:** this tells her it has been seen and is recorded in the audit trail. Only now do the details she
   agreed to share appear.
5. **Respond:** accept, say they cannot help, record progress, and close with an outcome. She sees the status.
6. **Organisation and services:** their listing and its verification state.

## KELELA Admin: for administrators

At `/platform/login`, with a separate sign-in and a restricted database role.

- **Organisations:** verify or suspend.
- **Services:** add, edit, verify or pause directory entries. Unverified or expired entries are hidden from survivors.
- **Emergency numbers:** verify them.
- **Knowledge cards:** write, review and publish short information cards. Authors cannot approve their own.
- **Staff accounts, audit trail and overview:** counts under 10 are hidden.
- **They cannot read survivors' requests.**

## How a request works

```mermaid
flowchart LR
  A["Admin verifies the<br/>organisation and service"] --> B["She finds it and<br/>chooses what to share"]
  B --> C["She reviews and<br/>consents"]
  C --> D["Provider sees it<br/>in their inbox"]
  D --> E["Provider opens<br/>and answers"]
  E --> F["She sees the status,<br/>or withdraws"]
```

*Submitted* never means *accepted*. A request nobody opens becomes *No response* after 72 hours and she is shown other
options. It is never forwarded to anyone else without new consent. Contact details are encrypted and deleted when the
request ends.

## The guide: an assistant grounded in approved documents

The guide uses **retrieval-augmented generation (RAG)**. The AI model is **not trained or fine-tuned** on our documents.
Instead, the passages that match each question are looked up and the model must answer from them.

**Preparing the documents**

1. Public guidance and law are loaded: text is extracted, cleaned, filtered to relevant passages and split into
   sections of about 650 tokens.
2. Each passage is turned into an embedding (`gemini-embedding-2`) and stored in PostgreSQL with `pgvector`.
3. A **named person approves each document**. Only approved documents are searched, and a changed file goes back to
   pending.

The demonstration uses **9 approved documents (436 passages)**: clinical guidance for survivors of rape and partner
violence, a GBV case management guide, a counsellors' working manual, an Amharic GBV pocket guide, a paper on
AI and technology-facilitated violence, the 2004 Criminal Code of Ethiopia, and KELELA's own help pages in English and
Amharic. Approval was by a team reviewer; it is not an expert or legal endorsement.

**Answering a question**

```
question (typed or spoken)
  -> emergency phrases (English and Amharic): urgent help is shown at once
  -> refusal rules (doses, diagnosis, tracking people, ...) and removal of personal details
  -> reviewed knowledge cards first
  -> hybrid search: meaning (pgvector) + words (full text)
  -> not enough evidence? "no verified information"
  -> Gemini answers only from the retrieved passages
  -> checks: cites a passage, no number or article that is not in them, no safety promises
```

These checks reduce wrong answers; they cannot rule them out. In a 70-question evaluation (2026-12-04): correct outcome
69/70, unsafe answers 0/70, right reply language 70/70, Amharic retrieval 88%. It ran before document approval and later
retrieval changes, and has not been repeated.

## Languages, voice and accessibility

**Five languages:** the survivor website, emergency page and app offer English, አማርኛ (Amharic), Afaan Oromoo, ትግርኛ
(Tigrinya) and العربية (Arabic, right to left on the website). Translations are drafts awaiting native review, and some
newer text is still in English. The provider and admin workspaces are in English.

**Voice in Amharic and English**

- **Speak a question:** she starts and stops the recording herself; it is turned into text and not saved.
- **Hear the answer:** a button reads it aloud with the device's own voices, preferring a woman's voice. Amharic needs
  an Amharic voice on the device. The app can also read answers automatically if she turns that on.

**For blind and low-vision users**

- Headings, labels, page language and announcements are built for screen readers (NVDA, JAWS, TalkBack).
- A skip link and full keyboard use on the website, with an Accessibility page listing the keys.
- The app detects whether a screen reader is on and explains how to turn on TalkBack.
- High contrast, text size, bold text and reduced motion in the app; large touch targets.
- **Not yet tested** by blind users or on real devices with screen readers.

## Safety and privacy

- No accounts for survivors. Browsing creates nothing on the server.
- The server checks consent: recipient, purpose and exact fields must match, or no request is made.
- Questions are not stored or logged by KELELA. They are sent to Google's Gemini to be answered.
- Two-step sign-in is mandatory for staff and administrators. Organisations see only their own requests.
- Nothing hidden or automatic on the phone: no secret capture, upload or alert.
- It **cannot** erase browser history or screenshots, hide that an app is installed, protect a monitored phone, or
  guarantee that anyone will answer.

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

All 71 endpoints are described in the [API reference](docs/API.md).

## Run it

Needs Python 3.11, Node 22, PostgreSQL 14 or newer with [pgvector](https://github.com/pgvector/pgvector), and a Gemini
API key for the guide and voice input.

#### Option A: Docker (website and API)

With `backend/.env` filled in (copy `backend/.env.example`):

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

#### Option B: directly on your machine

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

Android app (needs Android Studio and JDK 21, with the API running): `cd apps/mobile && npm install && npm run android`.

A fresh install has fictional demo data and no approved documents. Load and approve them with `rag-ingest` and
`rag-approve` (`python -m app.cli --help`). Demo sign-ins are written to `backend/seed_credentials.local.txt`.
Hosting guides: [Vercel and Render](docs/DEPLOY_VERCEL_RENDER.md), [own server](docs/DEPLOYMENT.md).

**Tests (2026-12-05):** backend 916 passed (`pytest`), website 219 passed (`npm test`), app 32 passed (`npm test`).

## What is real and what is not

- **Prototype, not for real cases yet.** Organisations, services, staff and requests are fictional; no request reaches a
  real service.
- Emergency numbers and map places come from public listings
  ([OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL) and have not been checked by KELELA.
- Legal text and translations are drafts awaiting expert review. Licences of several source documents are not yet
  confirmed.
- **Not built yet:** automatic check-in alerts, live location sharing with a trusted contact, SMS/USSD, offline cache,
  iPhone release.
- **Before real use:** verified partners, legal, clinical, practitioner and native-language review, testing with
  survivors' advocates and on real phones, and a security review.

## Licence

No licence has been chosen yet, so all rights are reserved by the project team.
