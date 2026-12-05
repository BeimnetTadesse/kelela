# Deviations from SRS v3.0

The SRS is the source of truth. Every place where this prototype differs from its wording is listed here.

| # | SRS wording | What we do instead | Why |
|---|---|---|---|
| 1 | Nine referral states (FR-54, 12.2) | Ten: adds terminal `No Response` | Product decision D1; SRS only calls it an "outcome/event" |
| 2 | Survivor status "by request token" (§8) | HttpOnly SameSite cookie holding an opaque token (hash stored) | Product decision D3: never in a URL or localStorage |
| 3 | `/api/v1/auth`, `/audit`, ... | Provider/platform routes under `/api/v1/provider/*` and `/api/v1/platform/*` | Visible security-realm separation (D13) |
| 4 | Embedding candidates e5-large, BGE-M3, ... | Small local model first; comparison of SRS candidates is FUT | Free, time-boxed prototype |
| 5 | pgvector (§9) | PostgreSQL 14 with `real[]` embeddings + Python cosine for now; migrate to pgvector later | pgvector not installed locally; avoids Docker today |
| 6 | Generation model / paraphrase (§23.4) | None. Retrieval-only assistant; paraphrase is FUT | Product decision D8: no external LLM |
| 7 | Non-English content with "draft translation" label (FR-01) | am/om/ti are not published to survivors until reviewed | Product decision D10 |
| 8 | Docker Compose, CI, deployment (§13) | Postponed until core app works (native Postgres, venv, npm) | Time |

## M5 notes
- **Vector retrieval not active.** SRS wants hybrid keyword + vector retrieval. The code path exists (optional local embeddings, `KNOWLEDGE_EMBEDDINGS=true`) but is disabled because the model package could not be downloaded in time. Current retrieval: Postgres full-text + trigram. Status: FUT.
- **Review gate bound to content hash, evaluated at query time** instead of a stored "published" flag, so a forgotten check cannot publish a card.
- **Reviewers in the seed are fictional.** The workflow is real; the people are not.
- **Emergency phrases English only** (shared JSON). am/om/ti rules are FUT; those languages show the English emergency panel.

## M6 notes
- **Ten states, nine tested by the SRS wording plus No response** (D1). Draft and Consent Pending live on the device; the matrix is still defined and tested server-side.
- **Consent record is not a DB-enforced immutable row.** Only `withdrawn_at` is ever updated, by code. A trigger is a candidate hardening step.
- **Provider simulator** exists only to demonstrate statuses before M8; it uses the real state machine, is off by default, and is always off in production.
- **Session token** is a cookie, not the SRS "request token" in a URL (D3).

## M8 notes
- **Organisation isolation is enforced in application queries, not by Postgres row-level security.** Tested for read, open and action. DB-level RLS is a hardening step.
- **Audit log append-only by convention**, not by revoking UPDATE/DELETE from the application role.
- **Staff accounts are seeded** (synthetic); there is no self-registration, reset or account administration in the prototype.
- **Authenticator enrolment shows the key as text** (no QR code library).

## M9 notes
- **Platform realm separation** is implemented as separate tables, cookie, routes and a restricted Postgres role (D13). The role connects without a password in local development (trust authentication); a real deployment must secure it.
- **Aggregates via a SECURITY DEFINER function** so administrators never query referral tables; suppression threshold is 10 and fixed in the function default.
- **Review decisions are append-only.** A reviewer cannot change a decision on the same text; changing it requires a changed card.
- **Emergency page refresh is a CLI step**, not triggered by the platform UI.
