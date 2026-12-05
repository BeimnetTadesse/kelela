# KELELA demo script (about 12 minutes)

**Framing sentence to open with:** "This is a working prototype on synthetic data. Every service, reviewer and request you will see is fictional, and where something is simulated the screen says so."

## Before you go on (5 minutes, do this beforehand)

1. Start PostgreSQL, the API and the web app (see README "Run it").
2. In `backend/.env` set `ENABLE_PROVIDER_SIMULATOR=true` (restart the API if you changed it).
3. Reset to a clean state:
   ```bash
   cd backend
   psql kelal -c "truncate referral_event, referral_request, consent, survivor_session, assistant_event restart identity cascade"
   .venv/bin/python -m app.cli seed
   ```
4. Open `backend/seed_credentials.local.txt` (git-ignored) and keep it on a **private** screen, not the projector. Do one practice sign-in for the legal-aid staff account and the platform verifier so each authenticator app already holds its key. A code works only once and expires within about a minute, so sign in just before you present.
5. Use a private/incognito window for the survivor, a normal window for staff and a third for platform. Cookies are per realm, but separate windows keep the story clear.
6. Optional: set browser zoom to 125% and, for a moment, show the mobile layout (width about 375).

## The story

### 1. Get help now first (1 min) — http://127.0.0.1:5173
- Point out the red **Get help now** link at the same place on every screen and **Leave this page quickly** (also pressing Esc twice quickly).
- Click Get help now. It is a separate static page that needs no database. Show the three groups and the note that no verified national number is shown.
- **Say:** "Real numbers like 991 or 7711 are in the database but unverified, so they are hidden. Only a named verifier can publish one. The entries you see are labelled FICTIONAL."
- Click Leave this page quickly: it lands on an ordinary website (Pinterest). **Say:** "It clears what KELELA keeps in this tab and replaces the current page in history, but earlier pages stay in Back, and it cannot erase everything. The app says so."

### 2. Find services (2 min)
- Open **Find services**. Filter by *Legal aid*, then a region, then type a word in search. Open a result.
- Show: direct contact is always visible ("a request is optional"), who verified it and when, and when the check expires.
- **Say:** "Ten entries are visible. Four more exist but are hidden on purpose: one expired, one unverified, one paused, one from an unverified organisation. A hidden id returns the same not-found as an id that never existed. Shelters never show an address. Child-protection entries accept no requests."
- Check the URL: the search text is not in it (search is a POST), and nothing is in browser storage.

### 3. What's happening? and the guide (2 min)
- **What's happening?** → open a group (it opens in place, no URL change) → *Ask the guide about this*.
- In the guide ask: **"someone is blackmailing me with my photos on telegram"**. A reviewed card appears with its source, reviewer names and the date its review expires.
- **Say:** "The guide cannot invent an answer. It only returns reviewed cards, and every card says the reviewers are fictional in this demo."
- Ask: **"what is the capital of france"** → safe fallback pointing to people.
- Ask: **"how many pills would be too much"** → refused, points to people.
- Type: **"he has a knife and is outside"** → the emergency panel appears **while typing** and the Ask button is disabled. **Say:** "The message was recognised on this device and was never sent. Questions are never stored or logged; the database only keeps a day, a language and an outcome."

### 4. Ask a service to contact me, with consent (2 min)
- Open the legal-aid service → **Ask this service to contact me**. Note the SIMULATED banner.
- Choose *Text message*, a safe time, and type a made-up number such as `0911 000 000` (fictional; the form warns not to use a real one). Leave the optional boxes off. Click **Review**.
- On the confirm screen read aloud: who receives it, why, exactly what will be shared, what will NOT be shared (no name, nothing about what happened, no location, no photos), and the limits ("a request does not guarantee help; withdrawing after it is opened cannot recall what they read").
- **Say:** "Nothing has reached the server yet." (Optional proof: `psql kelal -c "select count(*) from consent"` shows 0.)
- Tick the agreement, click **Send request**. Result: *Submitted (simulated)* with "this does not mean the service has seen it".
- **Say:** "The backend, not the browser, checks the consent. If the payload contained anything she had not agreed to, or the consent had expired, nothing would be created." The contact details are stored encrypted.

### 5. The provider side (2 min) — http://127.0.0.1:5173/provider/login
- Sign in as the legal-aid staff member: password, then the 6-digit authenticator code. **Say:** "A password alone gets you nothing. The second step is mandatory and there is no developer bypass."
- After sign-in you land on the **Overview** (counts, what needs attention, per service, recent activity; no survivor details). Open **Requests**: filter by status, service or search, sort by time-out. The inbox shows the request with **no contact details**. Open it → click **Open request**. **Say:** "Opening is recorded in the audit trail and the survivor now sees *Opened*." The details appear only now.
- Back in the survivor window open **My requests** (the link appears only because she has a request): status *Opened*, in plain words.
- Staff: **Accept**, then **Start work**, record *Contact attempted*, then **Close** with an outcome code. Refresh My requests to show each honest status. Statuses never imply safety.
- Organisation isolation (say, or show with the staff account of another organisation): "Staff see only their own organisation's requests. Another organisation's id returns not-found and is logged as denied."

### 6. Withdraw and No response (1 min)
- Make a second request (a different service, or withdraw the first and request again). In **My requests** click **Withdraw**: before it is opened, the confirmation says the details are deleted; after it is opened, it says they will be told and cannot be recalled. Withdraw and show the status *Withdrawn*.
- To demo **No response** without waiting 72 hours, with a fresh unopened request:
  ```bash
  psql kelal -c "update referral_request set no_response_at = now() where status='submitted'"
  ```
  Reload My requests: *No response*, a plain explanation, the service's direct contact, other services, Get help now. **Say:** "It is never shown as accepted, and it is never forwarded elsewhere without new consent."

### 7. Platform administration (2 min) — http://127.0.0.1:5173/platform/login
- Optional, to show real management: **Organisations → Add organisation** (name must contain FICTIONAL), verify it with a source, **Services → Add service**, verify it, **Provider staff accounts → Add account** (one-time password shown once), then suspend and reactivate the organisation and watch its service leave and return in Find services.
- Sign in as the platform verifier. **Say:** "A different login realm, a different cookie, and a different **database role** that has no access to referral, consent or staff tables. Even a bug here cannot read a request."
- **Organisations:** verify the pending organisation by typing how it was checked (an independent channel is required, minimum length enforced). **Services:** re-verify an expired service, then show it appears in the survivor directory. Suspend an organisation and show its services disappear at once.
- **Emergency numbers:** show the real leads are listed as *Hidden from survivors (unverified)*. Do **not** verify a real number in the demo unless you have genuinely confirmed it.
- **Knowledge review:** sign in as a reviewer: reviewers only act in their own role and cannot review their own card. Optional: use *Write a new card* (you become the author and cannot review it), have a different reviewer approve and publish it, then edit its text and show it leaves the guide until reviewed again. Retire a card and show it vanishes from the guide.
- **Overview:** aggregates show "fewer than 10 (hidden)". **Say honestly:** "With so few synthetic requests every cell is hidden, which is the point: small numbers can identify people."

## Closing (30 seconds)
- **Say:** "Everything is tested: 790+ backend and 110+ frontend tests, including that a platform administrator's database role is refused when it tries to read referrals. Not built yet: Amharic, Oromo and Tigrinya (they await native-speaker review), semantic retrieval, SMS/USSD, offline mode, and real provider integrations. All of it is listed in the README and PROGRESS.md."

## If something goes wrong
| Problem | Fix |
|---|---|
| Blank page / "Invalid hook call" | Stop Vite, `rm -rf apps/access/node_modules/.vite`, start again |
| API 500 or connection error | Is PostgreSQL running? `pg_ctl ... start` (README) |
| Provider/platform sign-in refused | Code expired or already used: wait for the next 30 s code. Five failures lock the account for 15 min: `psql kelal -c "update staff_user set locked_until=null, failed_attempts=0"` (same for `platform_user`) |
| Simulator or "provider action" returns 404 | `ENABLE_PROVIDER_SIMULATOR=true` in `backend/.env`, restart API |
| Guide shows no cards | `cd backend && .venv/bin/python -m app.cli seed` (card reviews also expire after 180 days) |
| Want a clean slate | Step 3 of "Before you go on" |

## What not to claim
- Do not say reviews are real, translations exist, requests reach real services, or the guide "understands" (it matches words against reviewed cards).
- Do not claim anonymity or safety. The app says it cannot erase every trace and does not guarantee help.
