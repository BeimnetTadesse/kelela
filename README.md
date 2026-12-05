# KELELA

**A survivor-controlled information, support and referral platform for gender-based violence and online abuse, built
for Ethiopia.** Two ways in for survivors (a website and an Android app), a workspace for service providers and one for
administrators, all behind one safety rule: *she decides what happens next, and personal safety always comes before
collecting evidence.*

## Contents

- [The problem](#the-problem)
- [The system at a glance](#the-system-at-a-glance)
- [KELELA Access: for survivors](#kelela-access-for-survivors)
- [Accessibility for blind and low-vision users](#accessibility-for-blind-and-low-vision-users)
- [Lumi: the mobile app](#lumi-the-mobile-app)
- [KELELA Providers: for service organisations](#kelela-providers-for-service-organisations)
- [KELELA Admin: for administrators](#kelela-admin-for-administrators)
- [How a request works](#how-a-request-works)
- [The AI guide](#the-ai-guide)
- [Languages and voice](#languages-and-voice)
- [Safety and privacy](#safety-and-privacy)
- [Architecture](#architecture)
- [Run it](#run-it)
- [About this prototype](#about-this-prototype)

## The problem

A person facing violence or online abuse often does not know what support exists, cannot safely ask, and may share a
phone with the person harming them. A tool that demands an account, stores her story or acts without permission can add
to the danger. KELELA puts urgent help first, explains options in plain language, and shares only what she agrees to.

## The system at a glance

| Part | Who uses it | Main features |
|---|---|---|
| **KELELA Access** (website) | Survivors and people helping them | Get help now, plain information, service search, consented contact requests, online abuse tools, rights |
| **Lumi** (mobile app) | Survivors | The same support, plus game disguise, encrypted evidence record, safety check-in, help near her |
| **KELELA Providers** | Service providers | Inbox of consented requests, replies and status updates, their organisation's listing |
| **KELELA Admin** | Platform administrators | Organisations, services, emergency numbers, knowledge review, staff accounts, audit trail |
| **AI guide** | Survivors, on the website and app | Answers in Amharic or English from verified documents, by text or voice |

## KELELA Access: for survivors

No account is needed.

| Page | What is on it |
|---|---|
| **Home** | A clear first choice: find services, talk to the guide, or get help now. |
| **Get help now** | One-tap call buttons for police, ambulance and helplines, and nearby police and health facilities with a map. A pin appears only when she picks a place; her position only if she shares it. The page works even when the server is down. |
| **What's happening?** | Plain examples that help her put a name to what is happening and see what support exists. |
| **Find services** | Search by kind of help, region, language or words. Each listing shows who checked it and until when. Shelters never show an address. |
| **Online abuse** | Threats, shared images, blackmail, fake accounts and phone spying: a checklist, reporting links for platforms, account-safety steps and a private incident record. |
| **Know your rights** | Short points on Ethiopian law with linked sources, searchable. |
| **Request contact and My requests** | She chooses what to share, reviews it, consents, follows the status and can withdraw. |
| **Guide chat** | A floating AI assistant on survivor pages. It works in **Amharic and English**: she can type or speak her question in either language, and have the answer read aloud in that language. |
| **Get the App** | Android download with version, size, screenshots and install warnings. |
| **About us** | What KELELA is, its parts, how a request works and what it will not do. |
| **Accessibility** | Keyboard and screen reader commands for blind and low-vision users, linked from the footer. |

**Leave this page quickly** (one button, or Esc twice) clears what the tab keeps and goes to an ordinary website.

<!-- Website screenshots go here. -->

## Accessibility for blind and low-vision users

KELELA is built so that a blind person can use it with a screen reader such as NVDA or JAWS on a computer, or TalkBack on
Android. Pages have headings, labelled buttons and fields, a skip link and full keyboard control. The **Accessibility**
page, linked in the footer of every survivor page ("Keyboard and screen reader help"), lists the commands:

| Key | What it does |
|---|---|
| Tab / Shift + Tab | Move to the next or previous link, button or field |
| Enter | Open a link or press a button; send a chat message |
| Shift + Enter | New line in the chat |
| Space | Press a button or tick a box |
| Arrow keys | Move between options in a group or list |
| Esc | Close the chat or menu |
| Esc, Esc | Leave the page quickly |
| H | Next heading (NVDA, JAWS) |
| D (NVDA) / R (JAWS) | Next landmark or region |
| B | Next button |
| F | Next form field |
| NVDA + F7, or Insert + F6 / F7 (JAWS) | Lists of headings and links |

In the app, Lumi detects whether a screen reader is on, explains how to turn on TalkBack, announces important changes,
and offers high contrast, larger and bold text, reduced motion and answers read aloud.

## Lumi: the mobile app

An Android app named and drawn like a small game so that it does not stand out. It has the survivor features: Get help
now, find services, contact requests and their status, what's happening, online abuse, your rights, the AI guide and
About. It adds tools that belong on a phone:

| Feature | What it does |
|---|---|
| **Hide as a game** | Tap the eye or shake the phone and a star-catching game replaces the app, with an optional PIN. It hides the app; it erases nothing. |
| **Encrypted evidence record** | Photos, screenshots, voice recordings and notes behind a PIN (AES-256-GCM), a fingerprint for each file, an incident timeline, and export of chosen items. |
| **Safety check-in** | A game-like timer that prepares a text, picture message or email, with evidence she picks, for someone she trusts. Nothing is sent unless she presses send, and sent copies are no longer encrypted. |
| **Help near her** | Nearby police and health facilities. Her location stays on the phone. |
| **Settings** | Language, light, dark and high contrast, text size, bold text, reduced motion, screen reader help, guide voice and permissions. |

| Home | Get help now | Safety check-in | Hidden (game) | Settings |
|---|---|---|---|---|
| <img src="docs/screens/home.png" width="160" alt="App home screen"> | <img src="docs/screens/help.png" width="160" alt="Get help now screen"> | <img src="docs/screens/checkin.png" width="160" alt="Safety check-in screen"> | <img src="docs/screens/hidden.png" width="160" alt="Game screen shown after hiding"> | <img src="docs/screens/settings.png" width="160" alt="Settings screen"> |

## KELELA Providers: for service organisations

For hospitals, legal aid, shelters, counselling and other services, at `/provider/login`.

1. **Sign in** with a password and a one-time code, sent by email or taken from an authenticator app.
2. **Overview:** what needs attention, requests by status and by service, recent activity.
3. **Requests:** an inbox of their own organisation's requests only. The list shows no personal details.
4. **Open a request:** this tells her it has been seen and is recorded in the audit trail. Only now do the details she
   agreed to share appear.
5. **Respond:** accept, say they cannot help, record progress, and close with an outcome. She sees the status.
6. **Organisation and services:** their listing and its verification state.

## KELELA Admin: for administrators

At `/platform/login`, with a separate sign-in and a restricted database role.

| Area | What the administrator does |
|---|---|
| **Overview** | See requests by kind of help and status, guide outcomes and directory status. Counts under 10 are hidden. |
| **Organisations** | Add, edit, verify, suspend and reactivate. |
| **Services** | Add, edit, verify, pause, reactivate and retire. Unverified or expired entries are hidden from survivors. |
| **Emergency numbers** | Verify them. |
| **Knowledge review** | Write, review, publish and retire information cards. Authors cannot approve their own. |
| **Staff accounts** | Create, deactivate, activate, unlock and reset sign-in details for provider staff. |
| **Audit** | See who did what. No survivor content is recorded. |

**Administrators cannot read survivors' requests.**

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

## The AI guide

An assistant that answers from **verified documents**, not from the AI model's general memory. It uses
retrieval-augmented generation (RAG): the documents are indexed, the passages that match a question are found, and
Gemini writes the answer from those passages. No new model is trained, so documents can be added or withdrawn at any
time.

**1. Documents are prepared and verified**

Text is extracted, cleaned and split into passages, each passage is indexed for meaning (`gemini-embedding-2`,
`pgvector`), and a **named reviewer approves the document**. Only approved documents are searched; a changed file must be
approved again.

**2. A question is answered**

```mermaid
flowchart TD
  Q["Question, typed or spoken<br/>Amharic or English"] --> E{"Emergency?"}
  E -- yes --> H["Urgent help shown at once"]
  E -- no --> S["Safety rules<br/>and personal details removed"]
  S --> R["Search approved documents<br/>by meaning and by words"]
  R --> G["Gemini answers only<br/>from those passages"]
  G --> C["Answer checked"]
  C --> A["Answer, with read aloud"]
```

It does not diagnose, give doses or help track anyone. When the documents do not cover a question, it says it has no
verified information.

**3. Reference documents** (9 approved, 436 passages)

| Document | Issuer | Language |
|---|---|---|
| Clinical management of rape and intimate partner violence survivors: Developing protocols for use in humanitarian settings | WHO | English |
| Clinical management of rape and intimate partner violence in emergencies: Training curriculum for health workers, Facilitator guide | WHO | English |
| GBV Case Management System | Ethiopian Network of Women Shelters | English |
| Working Manual for Survivors of Violence against Women and Girls: Counselors in shelters, one stop centers and hotlines (Draft 4) | Addis Ababa, Ethiopia | English |
| GBV Pocket Guide | Ethiopia GBV Pocket Guide | Amharic |
| How AI is exacerbating technology-facilitated violence against women and girls | UN Women | English |
| The Criminal Code of the Federal Democratic Republic of Ethiopia, 2004 | Federal Democratic Republic of Ethiopia | English |
| About KELELA (platform help) | KELELA team | English |
| ስለ ኬለላ (የመድረክ እገዛ) | KELELA team | Amharic |

## Languages and voice

- **Website and app in five languages:** English, አማርኛ (Amharic), Afaan Oromoo, ትግርኛ (Tigrinya) and العربية (Arabic,
  right to left on the website). The provider and admin workspaces are in English.
- **AI guide in Amharic and English:** type or speak in either; the recording is turned into text and not saved.
- **Read aloud** in the answer's language. The device's voices are used, preferring a woman's voice, except that on the
  website Amharic answers are read with audio made by Gemini, so the answer's text is sent to Google. The app can read
  answers automatically if she turns that on.

## Safety and privacy

- No accounts for survivors. Browsing creates nothing on the server.
- The server checks consent: recipient, purpose and exact fields must match, or no request is made.
- Questions are not stored or logged by KELELA. They are sent to Google's Gemini to be answered.
- Two-step sign-in (emailed code or authenticator app) is mandatory for staff and administrators. Organisations see only their own requests.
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
| API | Python 3.11, FastAPI, SQLAlchemy 2, Alembic (12 migrations), Pydantic |
| Database | PostgreSQL with `pgvector` and `pg_trgm`, 23 tables |
| Website | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Hook Form, Zod |
| Mobile | Expo / React Native, expo-router, secure storage, local notifications |
| AI | Gemini (chat model set by configuration; `gemini-embedding-2`, 1536 dimensions) |
| Security | Argon2 passwords, TOTP codes, Fernet-encrypted contact details, HttpOnly SameSite=Strict cookies |
| Deployment | Docker, Docker Compose, Caddy; or Vercel (website) + Render (API and database) |

All 74 endpoints are described in the [API reference](docs/API.md).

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

## About this prototype

A hackathon prototype with sample organisations, services and requests: it is not yet a live service. Legal summaries and
translations are drafts, and emergency numbers and map places come from public listings
([OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL).

## Licence

No licence has been chosen yet, so all rights are reserved by the project team.
