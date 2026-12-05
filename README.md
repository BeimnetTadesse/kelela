# KELELA

**A survivor-controlled information, support and referral platform for gender-based violence and online abuse, built
for Ethiopia.** Two ways in for survivors (a website and an Android app), a workspace for service providers and one for
administrators, all behind one safety rule: *she decides what happens next, and personal safety always comes before
collecting evidence.*

## Try it live

| For | Link |
|---|---|
| **Survivors** (website) | <https://kelela-i213.onrender.com/> |
| **Service providers** (sign-in) | <https://kelela-i213.onrender.com/provider/login> |
| **Administrators** (sign-in) | <https://kelela-i213.onrender.com/platform/login> |
| **API documentation** | <https://kelela-i213.onrender.com/api/docs> |
| **USSD simulator** (for basic phones) | <https://kelela-i213.onrender.com/ussd> |

The survivor website needs no account. The provider and admin pages need an account and a one-time code. The footer of
the website has buttons to these pages. The first visit after a quiet period can take about a minute while the server
wakes. This is a prototype with sample information.

## Contents

- [Try it live](#try-it-live)
- [The problem](#the-problem)
- [The system at a glance](#the-system-at-a-glance)
- [KELELA Access: for survivors](#kelela-access-for-survivors)
- [Accessibility for blind and low-vision users](#accessibility-for-blind-and-low-vision-users)
- [Lumi: the mobile app](#lumi-the-mobile-app)
- [USSD: access without internet](#ussd-access-without-internet)
- [KELELA Providers: for service organisations](#kelela-providers-for-service-organisations)
- [KELELA Admin: for administrators](#kelela-admin-for-administrators)
- [Signing in: the 6-digit code](#signing-in-the-6-digit-code)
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
| **USSD simulator** (`/ussd`) | A **simulation** of a text menu for basic phones: urgent help, services, rights, safety plan and talking to a person. No message or call is made; a real service would need a telecom operator and a short code. Starts with a language choice: English or Amharic (draft translation). |

**Leave this page quickly** (one button, or Esc twice) clears what the tab keeps and goes to an ordinary website.

<img src="docs/screens/website-home.png" width="860" alt="KELELA Access home page, with Get help now, Leave this page quickly, Find services and the guide">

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

An Android app named and drawn like a small game so that it does not stand out. No account is needed.

| Home | Get help now | Safety check-in | Hidden (game) | Settings |
|---|---|---|---|---|
| <img src="docs/screens/home.png" width="160" alt="App home screen"> | <img src="docs/screens/help.png" width="160" alt="Get help now screen"> | <img src="docs/screens/checkin.png" width="160" alt="Safety check-in screen"> | <img src="docs/screens/hidden.png" width="160" alt="Game screen shown after hiding"> | <img src="docs/screens/settings.png" width="160" alt="Settings screen"> |

### Pages in the app

| Page | What she can do there |
|---|---|
| **Home** (tab) | Go to services, the guide, what's happening, online abuse, her rights or the locked record. A running check-in shows at the top. |
| **Services** (tab) | Search for support, open a listing, ask for contact and follow the request. |
| **Record** (tab) | The encrypted evidence record. |
| **More** (tab) | My requests (once she has made one), Safety check-in, Settings, and the information pages. |
| **Get help now** | Call police, an ambulance or a helpline with one tap, and find places near her. |
| **Guide** | Type or speak a question and hear the answer read aloud. |
| **What's happening, Online abuse, Your rights, About** | The same plain information as the website. |
| **Settings** | Language, light, dark and high contrast, text size, bold text, reduced motion, screen reader help, guide voice, permissions, hide now and shake to lock. |

### Hide the app: shake or tap

| | |
|---|---|
| **Eye button** | At the top of every screen. One tap shows a star-catching game with no words about help or safety. |
| **Shake to lock** | Turned on under Settings. A firm shake, back and forth twice, shows the game at once. Three levels of sensitivity. Walking, a bumpy ride or one knock are not enough. It works only while the app is open, and movement readings are not stored or sent. |
| **Coming back** | Press and hold the picture at the top of the game. With the optional 6-digit PIN, the PIN is asked, and wrong tries slow down. |
| **Leave this page quickly** | Locks and clears the app, opens an ordinary website and closes. |

Hiding erases nothing: it cannot remove browser history, notifications, screenshots or other traces.

### Safety check-in

A timer for a moment that may not be safe, such as meeting someone. If she does not end it in time, the app reminds her
and has her message ready.

1. **Set the time:** 5, 15, 30 or 60 minutes, or her own (up to 24 hours).
2. **Choose someone she trusts:** their phone number, an optional name and the message, which is already filled in.
3. **Add her location (optional):** a map link of where she is at the moment she sends. She is not tracked.
4. **Attach evidence (optional):** after her record PIN, she picks photos, screenshots or recordings from the locked
   record, and may add an email address.
5. **Choose disguised reminder words** such as "Your stars are waiting", so a notification means something only to her.
6. **Preview and start.** She is reminded five minutes before and when time is up.
7. **When time is up** she can end the timer ("I am safe"), add 15 minutes, or send:

| What she sends | How |
|---|---|
| The text alert | Her messaging app opens with the words filled in |
| One evidence file | A picture message, one file at a time |
| All chosen files | One email with the files attached |


### Encrypted evidence record

- Screenshots, photos, voice recordings and written notes behind a 6-digit PIN, encrypted with AES-256-GCM and kept only
  on the phone.
- A fingerprint (SHA-256) for each file, and an incident timeline.
- Screenshots of the record are blocked, and it locks again when she leaves it.
- She can export the items she chooses. Exported copies are not locked.
- If the PIN is forgotten the record cannot be recovered. Courts or police may not accept it.

### Help near her

Nearby police and health facilities, sorted on the phone. Her location is asked only when she taps, and is not sent.

## USSD: access without internet

Many people have a basic phone or no mobile data. A USSD menu would let them reach KELELA by dialling a short code,
with no internet, app or smartphone, using only the mobile network.

**Today it is a simulation** at `/ussd`. **We plan to implement it once we have a telecom provider** and an approved
short code. No message or call is made now.

The menu starts with a language choice (English or Amharic, a draft translation), then offers urgent help, services and
their details, rights, a safety plan and talking to a person. On a real phone, telecom operators keep logs of USSD use.

<img src="docs/screens/ussd.png" width="700" alt="USSD simulator showing a basic phone with the language choice menu">

## KELELA Providers: for service organisations

For hospitals, legal aid, shelters, counselling and other services, at `/provider/login`.

1. **Sign in** with a password and then a 6-digit code (see [Signing in](#signing-in-the-6-digit-code)).
2. **Overview:** what needs attention, requests by status and by service, recent activity.
3. **Requests:** an inbox of their own organisation's requests only. The list shows no personal details.
4. **Open a request:** this tells her it has been seen and is recorded in the audit trail. Only now do the details she
   agreed to share appear.
5. **Respond:** accept, say they cannot help, record progress, and close with an outcome. She sees the status.
6. **Organisation and services:** their listing and its verification state.

| Sign-in | Overview |
|---|---|
| <img src="docs/screens/provider-signin.png" width="420" alt="Provider sign-in page asking for email and password"> | <img src="docs/screens/provider-overview.png" width="420" alt="Provider overview with request counts by status"> |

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

| Sign-in | Organisations |
|---|---|
| <img src="docs/screens/admin-signin.png" width="420" alt="Admin sign-in page asking for email and password"> | <img src="docs/screens/admin-organisations.png" width="420" alt="Admin organisations page with verification"> |

## Signing in: the 6-digit code

Providers and administrators sign in in two steps.

1. Enter the email address and password.
2. Enter a **6-digit one-time code**. KELELA sends it to that email address through [Resend](https://resend.com).

The code works once and expires after 10 minutes. A new one can be requested after 60 seconds. An authenticator app can
be used instead, and is the way in if no email service is set. With Resend's test sender, email reaches only the owner of
the Resend account; to reach other addresses, verify a domain in Resend and set `MAIL_FROM`.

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
| Security | Argon2 passwords, emailed (Resend) or authenticator codes, Fernet-encrypted contact details, HttpOnly SameSite=Strict cookies |
| Deployment | Live on Render: one service for website and API, plus PostgreSQL. Also Docker Compose with Caddy, Render |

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
Hosting files are in `deploy/`: `render.Dockerfile` for Render, and `docker-compose.yml` with `env.example` for your own server.

**Tests (2026-12-05):** backend 927 passed (`pytest`), website 224 passed (`npm test`), app 32 passed (`npm test`).

## About this prototype

A hackathon prototype with sample organisations, services and requests: it is online for demonstration but is not a
real service. Legal summaries and translations are drafts, and emergency numbers and map places come from public listings
([OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL).

## Licence

No licence has been chosen yet, so all rights are reserved by the project team.
