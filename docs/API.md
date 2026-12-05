# KELELA API reference

JSON over HTTPS, all under `/api/v1`. 74 endpoints. The machine-readable version is [openapi.json](openapi.json)
(OpenAPI 3; it can be imported into Postman or Swagger Editor).

| | |
|---|---|
| Local base URL | `http://127.0.0.1:8000` (the website's dev server also forwards `/api`) |
| Interactive docs | `http://127.0.0.1:8000/api/docs` (development only; switched off in production) |
| Data | Synthetic. The directory is fictional; no request reaches a real service. |

## Conventions

**Client header.** Endpoints marked ✱ require `X-Kelela-Client: 1`; without it the answer is `403`. A cross-site form
cannot add this header.

**Three separate sign-ins**, each with its own `HttpOnly`, `SameSite=Strict` cookie (`Secure` outside development).
A cookie from one realm is useless in another. No tokens are ever put in a URL.

| Who | Cookie | How it starts |
|---|---|---|
| Survivor (anonymous) | `kelela_sid` | `POST /consents`. No account. Lasts 24 hours. `DELETE /session` drops it. |
| Provider staff | `kelela_staff` | `POST /staff/login`, then `POST /staff/mfa/verify` |
| Platform administrator | `kelela_platform` | `POST /platform/login`, then `POST /platform/mfa/verify` |

A password alone grants nothing: the 6-digit authenticator code is mandatory and each code works once.
Administrators with the *verifier* permission can additionally change the directory and staff accounts.

**Errors** are deliberately generic: `{"detail": {"code": "not_found", "message": "..."}}`.

| Status | Meaning |
|---|---|
| 401 | `unauthorised`, `login_failed`, `mfa_failed` |
| 403 | missing client header, or not allowed for the role |
| 404 | not found, **or hidden**: a hidden record answers like one that never existed |
| 409 | `invalid_transition`, `already_decided`, `review_incomplete` |
| 422 | the input did not pass validation (including a consent or payload that does not match) |
| 429 | `rate_limited`. The limiter keeps only a salted hash of the address, in memory. |

**Privacy.** Questions, answers and recordings are not stored or logged. Search and questions use `POST` so the text
never appears in a URL or history. Responses are `Cache-Control: no-store` (only `/emergency` may be cached briefly).

## Request lifecycle

```
submitted ──> acknowledged ──> accepted ──> in_progress ──> closed
    │              │
    ├──> declined <┘
    └──> no_response   (nobody opened it within 72 hours)
Any active state ──> cancelled   (withdrawn by the survivor)
```

Contact details are encrypted and deleted as soon as a request ends.

## Examples

Find legal aid:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/services/search -H 'Content-Type: application/json' -d '{"category":"legal_aid"}'
```

Ask the assistant:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/assistant/chat -H 'Content-Type: application/json' -H 'X-Kelela-Client: 1' -d '{"question":"What is online abuse?","language":"en"}'
```

A contact request with made-up details. First record the consent (use a `service_id` from the search, one that accepts
requests); `-c` keeps the cookie:

```bash
curl -c jar -X POST http://127.0.0.1:8000/api/v1/consents -H 'Content-Type: application/json' -H 'X-Kelela-Client: 1' -d '{"service_id":"SERVICE_ID","fields":["contact_method","contact_window","contact_detail"],"text_version":"2026-12-v1"}'
```

Then send exactly the consented fields, with the `consent_id` from the answer:

```bash
curl -b jar -X POST http://127.0.0.1:8000/api/v1/referrals -H 'Content-Type: application/json' -H 'X-Kelela-Client: 1' -H 'Idempotency-Key: demo-key-0000000001' -d '{"consent_id":"CONSENT_ID","service_id":"SERVICE_ID","purpose":"contact_request","payload":{"contact_method":"phone_call","contact_window":"any_time","contact_detail":"0900000000"}}'
```

**Allowed request fields** (no free text, images, names of others or precise location): `contact_method`
(`phone_call`, `sms`, `in_person`; required, and one the service supports), `contact_window` (`morning`, `afternoon`,
`evening`, `any_time`; required), `contact_detail` (digits, `+`, spaces; needed for call or text), `language`, `region`,
`alias`, and by service type: `pre_arrival_window` (one-stop centre), `case_type` (legal aid), `appointment_slot`
(counselling).

## Health

| Method and path | Who | What it takes |
|---|---|---|
| `GET /api/v1/health` | Public | nothing |

- `GET /api/v1/health`: Liveness + DB check. Contains no user data.

## Emergency information

| Method and path | Who | What it takes |
|---|---|---|
| `GET /api/v1/emergency` | Public | nothing |

## Service directory

| Method and path | Who | What it takes |
|---|---|---|
| `GET /api/v1/regions` | Public | nothing |
| `POST /api/v1/services/search` | Public | body [SearchRequest](#searchrequest) |
| `GET /api/v1/services/{service_id}` | Public | path `service_id` |

- `GET /api/v1/regions`: Returns list of [RegionOut](#regionout).
- `POST /api/v1/services/search`: POST (not GET) on purpose: search text must not appear in URLs, browser history or server logs (FR-03, NFR-18). Read-only; creates nothing. Returns [SearchResponse](#searchresponse).
- `GET /api/v1/services/{service_id}`: Returns [ServiceDetail](#servicedetail).

## Guide and assistant

| Method and path | Who | What it takes |
|---|---|---|
| `GET /api/v1/knowledge/cards` | Public | nothing |
| `GET /api/v1/knowledge/cards/{slug}` | Public | path `slug` |
| `POST /api/v1/assistant/ask` ✱ | Public | body [AskRequest](#askrequest) |
| `POST /api/v1/assistant/chat` ✱ | Public | body [ChatRequest](#chatrequest) |
| `POST /api/v1/assistant/feedback` ✱ | Public | body [FeedbackRequest](#feedbackrequest) |
| `POST /api/v1/assistant/speech` ✱ | Public | body [SpeechRequest](#speechrequest) |
| `POST /api/v1/assistant/transcribe` ✱ | Public | query `language` |

- `GET /api/v1/knowledge/cards`: Only cards that pass the review gate right now. Returns list of [CardListItem](#cardlistitem).
- `GET /api/v1/knowledge/cards/{slug}`: Returns [CardOut](#cardout).
- `POST /api/v1/assistant/ask`: POST so the question is never in a URL. The question is not stored or logged. Retrieval only: returns reviewed cards or a safe fallback, no generated text. Returns [AskResponse](#askresponse).
- `POST /api/v1/assistant/chat`: POST so the question is never in a URL. The question and answer are not stored or logged. `outcome` is one of `answered`, `cards`, `fallback`, `off_topic`, `emergency`, `refused`, `unavailable`. 20 per minute by default. Returns [ChatResponse](#chatresponse).
- `POST /api/v1/assistant/feedback`: Content-free: which kind of problem, in which language, for which source chunks. No question text. 204, no body. 30 per minute. Carries no question text.
- `POST /api/v1/assistant/speech`: Read an answer aloud for devices without an Amharic voice. POST, so the text is never in a URL; the text and the audio are not stored.
- `POST /api/v1/assistant/transcribe`: Optional voice input. The recording is held in memory for this one request and never saved. The transcript is returned to the person to check and edit before anything is asked. The body is the raw recording (not JSON): `audio/webm`, `ogg`, `mp4`, `mpeg`, `wav`, `x-wav` or `aac`, up to 4 MB. Query `language`: `auto`, `en`, `am`. Returns `{"transcript": "..."}`. 10 per minute. Errors: 413, 415, 503.

## Contact requests (survivor)

| Method and path | Who | What it takes |
|---|---|---|
| `DELETE /api/v1/session` ✱ | Public | nothing |
| `POST /api/v1/consents` ✱ | Public | body [ConsentIn](#consentin) |
| `POST /api/v1/referrals` ✱ | Public | body [ReferralIn](#referralin) |
| `GET /api/v1/referrals` | Public | nothing |
| `GET /api/v1/referrals/{rid}` | Public | path `rid` |
| `POST /api/v1/referrals/{rid}/withdraw` ✱ | Public | path `rid` |

- `DELETE /api/v1/session`: Idempotent: expire the survivor cookie (safe to call with no session).
- `POST /api/v1/consents`: Records exactly what she agrees to share. Creates her session lazily, only now. Creates the anonymous session cookie `kelela_sid` if there is none. Returns [ConsentOut](#consentout).
- `POST /api/v1/referrals`: Header `Idempotency-Key` (16 to 64 characters) is required. 201 when created, 200 when the same key is sent again. Needs the cookie set by `POST /api/v1/consents`. Returns [ReferralOut](#referralout).
- `GET /api/v1/referrals`: Returns `[]` when there is no session. Returns list of [ReferralOut](#referralout).
- `GET /api/v1/referrals/{rid}`: 404 without the session that created it. Returns [ReferralOut](#referralout).
- `POST /api/v1/referrals/{rid}/withdraw`: Returns [ReferralOut](#referralout).

## Provider staff

| Method and path | Who | What it takes |
|---|---|---|
| `POST /api/v1/staff/login` ✱ | Public | body [LoginIn](#loginin) |
| `GET /api/v1/staff/mfa` | Password step done | nothing |
| `POST /api/v1/staff/mfa/verify` ✱ | Password step done | body [CodeIn](#codein) |
| `POST /api/v1/staff/mfa/email` ✱ | Password step done | nothing |
| `POST /api/v1/staff/logout` ✱ | Public | nothing |
| `GET /api/v1/staff/me` | Provider staff | nothing |
| `GET /api/v1/staff/referrals` | Provider staff | query `status`, query `service_id`, query `q`, query `sort`, query `limit`, query `offset` |
| `GET /api/v1/staff/overview` | Provider staff | nothing |
| `GET /api/v1/staff/organisation` | Provider staff | nothing |
| `POST /api/v1/staff/referrals/{rid}/open` ✱ | Provider staff | path `rid` |
| `GET /api/v1/staff/referrals/{rid}` | Provider staff | path `rid` |
| `POST /api/v1/staff/referrals/{rid}/action` ✱ | Provider staff | path `rid`, body [ActionIn](#actionin) |
| `GET /api/v1/staff/codes` | Provider staff | nothing |

- `POST /api/v1/staff/login`: Sets cookie `kelela_staff`; returns `{"mfa_required": true, "enrolled": bool}`. 10 per minute; repeated failures lock the account. 401 `login_failed`.
- `GET /api/v1/staff/mfa`: Before first enrolment also returns the authenticator `secret` and `otpauth_uri`.
- `POST /api/v1/staff/mfa/email`: Send a fresh code to the account's own address.
- `GET /api/v1/staff/referrals`: Content-free list: kind of help, status and times. The contact details are not here. Filters apply only inside the signed-in staff member's own organisation. Query: `status` max length `120`; `service_id`; `q` max length `60`; `sort` pattern `^(newest\|oldest\|deadline)$`, default `newest`; `limit` min `1`, max `200`, default `100`; `offset` min `0`, default `0`.
- `GET /api/v1/staff/overview`: Counts and attention items for the signed-in organisation only. No survivor content.
- `GET /api/v1/staff/organisation`: Read-only: the signed-in organisation and its services as the directory holds them.
- `POST /api/v1/staff/referrals/{rid}/open`: Opening shows the shared fields and records that a staff member has seen the request. Records that the request was seen and returns the consented contact fields.
- `GET /api/v1/staff/referrals/{rid}`: Another organisation's request answers 404, like an unknown id, and is written to the audit trail.
- `POST /api/v1/staff/referrals/{rid}/action`: `action`: `accept`, `decline`, `start`, `close`, `progress`. `code` for decline: `out_of_scope`, `no_capacity`, `not_served_here`, `other`; for close: `support_arranged`, `contact_made`, `no_contact_possible`, `survivor_declined`, `other`; for progress: `contact_attempted`, `contact_made`, `support_arranged`. 409 `invalid_transition`.

## Platform administration

| Method and path | Who | What it takes |
|---|---|---|
| `POST /api/v1/platform/login` ✱ | Public | body [LoginIn](#loginin) |
| `GET /api/v1/platform/mfa` | Password step done | nothing |
| `POST /api/v1/platform/mfa/verify` ✱ | Password step done | body [CodeIn](#codein) |
| `POST /api/v1/platform/mfa/email` ✱ | Password step done | nothing |
| `POST /api/v1/platform/logout` ✱ | Public | nothing |
| `GET /api/v1/platform/me` | Platform admin | nothing |
| `GET /api/v1/platform/organisations` | Platform admin | nothing |
| `POST /api/v1/platform/organisations/{oid}/verify` ✱ | Platform verifier | path `oid`, body [VerifyIn](#verifyin) |
| `POST /api/v1/platform/organisations/{oid}/suspend` ✱ | Platform verifier | path `oid` |
| `GET /api/v1/platform/services` | Platform admin | nothing |
| `POST /api/v1/platform/services/{sid}/verify` ✱ | Platform verifier | path `sid`, body [VerifyIn](#verifyin) |
| `POST /api/v1/platform/services/{sid}/pause` ✱ | Platform verifier | path `sid` |
| `GET /api/v1/platform/emergency-numbers` | Platform admin | nothing |
| `POST /api/v1/platform/emergency-numbers/{nid}/verify` ✱ | Platform verifier | path `nid`, body [VerifyIn](#verifyin) |
| `GET /api/v1/platform/knowledge/cards` | Platform admin | nothing |
| `GET /api/v1/platform/knowledge/cards/{cid}` | Platform admin | path `cid` |
| `POST /api/v1/platform/knowledge/cards/{cid}/review` ✱ | Platform admin | path `cid`, body [ReviewIn](#reviewin) |
| `POST /api/v1/platform/knowledge/cards/{cid}/activate` ✱ | Platform admin | path `cid`, body [ActivateIn](#activatein) |
| `POST /api/v1/platform/knowledge/cards/{cid}/retire` ✱ | Platform admin | path `cid` |
| `GET /api/v1/platform/aggregates` | Platform admin | nothing |
| `GET /api/v1/platform/audit` | Platform admin | nothing |
| `POST /api/v1/platform/organisations` ✱ | Platform verifier | body [OrgIn](#orgin) |
| `PATCH /api/v1/platform/organisations/{oid}` ✱ | Platform verifier | path `oid`, body [OrgPatch](#orgpatch) |
| `POST /api/v1/platform/organisations/{oid}/reactivate` ✱ | Platform verifier | path `oid` |
| `GET /api/v1/platform/services/{sid}` | Platform admin | path `sid` |
| `POST /api/v1/platform/services` ✱ | Platform verifier | body [ServiceIn](#servicein) |
| `PATCH /api/v1/platform/services/{sid}` ✱ | Platform verifier | path `sid`, body [ServicePatch](#servicepatch) |
| `POST /api/v1/platform/services/{sid}/reactivate` ✱ | Platform verifier | path `sid` |
| `POST /api/v1/platform/services/{sid}/retire` ✱ | Platform verifier | path `sid` |
| `GET /api/v1/platform/staff` | Platform admin | nothing |
| `POST /api/v1/platform/organisations/{oid}/staff` ✱ | Platform verifier | path `oid`, body [StaffIn](#staffin) |
| `POST /api/v1/platform/staff/{sid}/deactivate` ✱ | Platform verifier | path `sid` |
| `POST /api/v1/platform/staff/{sid}/activate` ✱ | Platform verifier | path `sid` |
| `POST /api/v1/platform/staff/{sid}/unlock` ✱ | Platform verifier | path `sid` |
| `POST /api/v1/platform/staff/{sid}/reset-credentials` ✱ | Platform verifier | path `sid` |
| `GET /api/v1/platform/knowledge/sources` | Platform admin | nothing |
| `POST /api/v1/platform/knowledge/sources` ✱ | Platform verifier | body [SourceIn](#sourcein) |
| `PATCH /api/v1/platform/knowledge/sources/{sid}` ✱ | Platform verifier | path `sid`, body [SourcePatch](#sourcepatch) |
| `GET /api/v1/platform/knowledge/cards/{cid}/edit` | Platform admin | path `cid` |
| `POST /api/v1/platform/knowledge/cards` ✱ | Platform admin | body [CardIn](#cardin) |
| `PATCH /api/v1/platform/knowledge/cards/{cid}` ✱ | Platform admin | path `cid`, body [CardPatch](#cardpatch) |
| `GET /api/v1/platform/knowledge/cards/{cid}/history` | Platform admin | path `cid` |

- `POST /api/v1/platform/login`: Sets cookie `kelela_platform`; returns `{"mfa_required": true, "enrolled": bool}`. 10 per minute; repeated failures lock the account. 401 `login_failed`.
- `GET /api/v1/platform/mfa`: Before first enrolment also returns the authenticator `secret` and `otpauth_uri`.
- `POST /api/v1/platform/knowledge/cards/{cid}/review`: 403 for authors reviewing their own card; 409 `already_decided`.
- `POST /api/v1/platform/knowledge/cards/{cid}/activate`: Publishing requires the review gate to pass. Activating cannot bypass it. 409 `review_incomplete` until the review gate passes.
- `POST /api/v1/platform/organisations/{oid}/reactivate`: Lifts a suspension. Only for an organisation that was verified earlier; a never-verified one must go through verification (with a source), not through this shortcut.
- `POST /api/v1/platform/services/{sid}/reactivate`: Lifts a pause. The service is shown again only if its verification is still valid.
- `POST /api/v1/platform/organisations/{oid}/staff`: Creates a provider account with a one-time temporary password, shown ONCE in this response. The authenticator is enrolled by the staff member at first sign-in (mandatory).
- `POST /api/v1/platform/staff/{sid}/reset-credentials`: New one-time password and a fresh authenticator enrolment; the person is signed out everywhere.
- `GET /api/v1/platform/knowledge/cards/{cid}/edit`: The full editable record (keywords and source included), for the authoring form.
- `GET /api/v1/platform/knowledge/cards/{cid}/history`: Every review decision ever recorded for this card, marking which ones apply to the current text.

## Demo simulator

| Method and path | Who | What it takes |
|---|---|---|
| `POST /api/v1/simulator/provider-action` | Public | body [Sim](#sim) |

- `POST /api/v1/simulator/provider-action`: Simulation only. Answers 404 unless `ENABLE_PROVIDER_SIMULATOR=true`, and always in production.

## Data shapes

### ActionIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `action` | string | yes | max length `20` |
| `code` | string or null | no | max length `30` |

### ActivateIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `valid_days` | integer | no | min `1.0`, max `365.0`, default `180` |

### AskRequest

| Field | Type | Required | Rules |
|---|---|---|---|
| `question` | string | yes | min length `1`, max length `2000` |
| `language` | string | no | max length `5`, default `en` |
| `topic` | string or null | no | max length `40` |

### AskResponse

| Field | Type | Required | Rules |
|---|---|---|---|
| `outcome` | string | yes |  |
| `message` | string | yes |  |
| `cards` | list of CardOut | no |  |

### CardIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `slug` | string | yes | min length `3`, max length `80` |
| `language` | `en` \| `am` \| `om` \| `ti` | no | default `en` |
| `topic` | string | yes | min length `3`, max length `40` |
| `title` | string | yes | min length `5`, max length `200` |
| `summary` | string | yes | min length `10`, max length `600` |
| `body` | string | yes | min length `30`, max length `6000` |
| `keywords` | string | no | max length `600`, default `` |
| `risk_class` | `general` \| `clinical` \| `legal` | no | default `general` |
| `source_id` | uuid or null | no |  |

### CardListItem

| Field | Type | Required | Rules |
|---|---|---|---|
| `slug` | string | yes |  |
| `topic` | string | yes |  |
| `title` | string | yes |  |
| `summary` | string | yes |  |

### CardOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `slug` | string | yes |  |
| `topic` | string | yes |  |
| `title` | string | yes |  |
| `summary` | string | yes |  |
| `body` | list of string | yes |  |
| `risk_class` | string | yes |  |
| `source` | string | yes |  |
| `reviewers` | list of Reviewer | yes |  |
| `review_expires_at` | date or null | yes |  |
| `synthetic` | boolean | yes |  |

### CardPatch

| Field | Type | Required | Rules |
|---|---|---|---|
| `topic` | string or null | no | min length `3`, max length `40` |
| `title` | string or null | no | min length `5`, max length `200` |
| `summary` | string or null | no | min length `10`, max length `600` |
| `body` | string or null | no | min length `30`, max length `6000` |
| `keywords` | string or null | no | max length `600` |
| `risk_class` | `general` \| `clinical` \| `legal` or null | no |  |
| `source_id` | uuid or null | no |  |

### ChatRequest

| Field | Type | Required | Rules |
|---|---|---|---|
| `question` | string | yes | min length `1`, max length `2000` |
| `language` | string | no | pattern `^(auto\|en\|am)$`, default `auto` |

### ChatResponse

| Field | Type | Required | Rules |
|---|---|---|---|
| `outcome` | string | yes |  |
| `language` | string | yes |  |
| `message` | string | yes |  |
| `sources` | list of SourceOut | no |  |
| `notices` | list of string | no |  |
| `cards` | list of any | no |  |

### CodeIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `code` | string | yes | max length `12` |

### ConsentIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `service_id` | uuid | yes |  |
| `fields` | list of string | yes | max items `12` |
| `text_version` | string | yes | max length `20` |

### ConsentOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `consent_id` | uuid | yes |  |
| `service_id` | uuid | yes |  |
| `purpose` | string | yes |  |
| `fields` | list of string | yes |  |
| `text_version` | string | yes |  |
| `expires_at` | date-time | yes |  |

### EventOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `to_state` | string | yes |  |
| `at` | date-time | yes |  |
| `outcome_code` | string or null | no |  |

### FeedbackRequest

| Field | Type | Required | Rules |
|---|---|---|---|
| `kind` | string | yes | pattern `^(helpful\|not_helpful\|wrong_language\|wrong_answer)$` |
| `language` | string | no | pattern `^(en\|am)$`, default `en` |
| `chunk_ids` | list of string | no | max items `10` |

### LoginIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | yes | max length `160` |
| `password` | string | yes | max length `200` |

### OrgIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | min length `8`, max length `160` |
| `org_type` | `ngo` \| `hospital` \| `health_centre` \| `government` \| `university` \| `other` | yes |  |

### OrgPatch

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string or null | no | min length `8`, max length `160` |
| `org_type` | `ngo` \| `hospital` \| `health_centre` \| `government` \| `university` \| `other` or null | no |  |

### ReferralIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `consent_id` | uuid | yes |  |
| `service_id` | uuid | yes |  |
| `purpose` | string | yes | max length `30` |
| `payload` | object | yes |  |

### ReferralOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `id` | uuid | yes |  |
| `service_id` | uuid | yes |  |
| `service_name` | string | yes |  |
| `organisation` | string | yes |  |
| `need` | string | yes |  |
| `status` | string | yes |  |
| `status_text` | string | yes |  |
| `outcome_code` | string or null | yes |  |
| `created_at` | date-time | yes |  |
| `updated_at` | date-time | yes |  |
| `no_response_at` | date-time | yes |  |
| `shared_fields` | list of string | yes |  |
| `can_withdraw` | boolean | yes |  |
| `opened` | boolean | yes |  |
| `simulated` | boolean | no | default `True` |
| `replayed` | boolean | no | default `False` |
| `events` | list of EventOut | no |  |

### RegionOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `slug` | string | yes |  |
| `name` | string | yes |  |

### ReviewIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `role` | string | yes | max length `20` |
| `decision` | string | yes | max length `8` |

### Reviewer

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes |  |
| `role` | string | yes |  |
| `date` | date | yes |  |

### SearchRequest

| Field | Type | Required | Rules |
|---|---|---|---|
| `category` | `osc` \| `health_facility` \| `police_unit` \| `legal_aid` \| `counselling` \| `shelter` \| `child_protection` \| `disability_support` \| `anti_trafficking` \| `online_abuse` or null | no |  |
| `region` | string or null | no | pattern `^[a-z-]{2,40}$` |
| `language` | `en` \| `am` \| `om` \| `ti` or null | no |  |
| `q` | string or null | no | max length `100` |

### SearchResponse

| Field | Type | Required | Rules |
|---|---|---|---|
| `count` | integer | yes |  |
| `items` | list of ServiceCard | yes |  |

### ServiceCard

| Field | Type | Required | Rules |
|---|---|---|---|
| `id` | uuid | yes |  |
| `name` | string | yes |  |
| `organisation` | string | yes |  |
| `category` | `osc` \| `health_facility` \| `police_unit` \| `legal_aid` \| `counselling` \| `shelter` \| `child_protection` \| `disability_support` \| `anti_trafficking` \| `online_abuse` | yes |  |
| `summary` | string | yes |  |
| `regions` | list of string | yes |  |
| `covers_all_regions` | boolean | yes |  |
| `languages` | list of `en` \| `am` \| `om` \| `ti` | yes |  |
| `access_mode` | `walk_in` \| `appointment` \| `walk_in_or_appointment` | yes |  |
| `cost` | string | yes |  |
| `hours` | string or null | yes |  |
| `verification` | Verification | yes |  |
| `synthetic` | boolean | yes |  |

### ServiceDetail

| Field | Type | Required | Rules |
|---|---|---|---|
| `id` | uuid | yes |  |
| `name` | string | yes |  |
| `organisation` | string | yes |  |
| `category` | `osc` \| `health_facility` \| `police_unit` \| `legal_aid` \| `counselling` \| `shelter` \| `child_protection` \| `disability_support` \| `anti_trafficking` \| `online_abuse` | yes |  |
| `summary` | string | yes |  |
| `regions` | list of string | yes |  |
| `covers_all_regions` | boolean | yes |  |
| `languages` | list of `en` \| `am` \| `om` \| `ti` | yes |  |
| `access_mode` | `walk_in` \| `appointment` \| `walk_in_or_appointment` | yes |  |
| `cost` | string | yes |  |
| `hours` | string or null | yes |  |
| `verification` | Verification | yes |  |
| `synthetic` | boolean | yes |  |
| `offers` | string | yes |  |
| `serves` | string | yes |  |
| `accessibility` | string or null | yes |  |
| `safe_contact` | list of string | yes |  |
| `how_to_reach` | string | yes |  |
| `locality` | string or null | yes |  |
| `accepts_requests` | boolean | yes |  |

### ServiceIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `organisation_id` | uuid | yes |  |
| `name` | string | yes | min length `8`, max length `160` |
| `category` | `osc` \| `health_facility` \| `police_unit` \| `legal_aid` \| `counselling` \| `shelter` \| `child_protection` \| `disability_support` \| `anti_trafficking` \| `online_abuse` | yes |  |
| `summary` | string | yes | min length `5`, max length `240` |
| `offers` | string | yes | min length `5`, max length `2000` |
| `serves` | string | yes | min length `5`, max length `2000` |
| `regions` | list of string | no | max items `14` |
| `covers_all_regions` | boolean | no | default `False` |
| `languages` | list of `en` \| `am` \| `om` \| `ti` | yes | max items `4` |
| `access_mode` | `walk_in` \| `appointment` \| `walk_in_or_appointment` | yes |  |
| `cost` | string | yes | min length `2`, max length `200` |
| `hours` | string or null | no | max length `200` |
| `accessibility` | string or null | no | max length `1000` |
| `safe_contact` | list of `phone_call` \| `sms` \| `in_person` | no | max items `3` |
| `how_to_reach` | string | yes | min length `3`, max length `1000` |
| `locality` | string or null | no | max length `120` |
| `accepts_requests` | boolean | no | default `True` |

### ServicePatch

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string or null | no | min length `8`, max length `160` |
| `category` | `osc` \| `health_facility` \| `police_unit` \| `legal_aid` \| `counselling` \| `shelter` \| `child_protection` \| `disability_support` \| `anti_trafficking` \| `online_abuse` or null | no |  |
| `summary` | string or null | no | min length `5`, max length `240` |
| `offers` | string or null | no | min length `5`, max length `2000` |
| `serves` | string or null | no | min length `5`, max length `2000` |
| `regions` | list of string or null | no | max items `14` |
| `covers_all_regions` | boolean or null | no |  |
| `languages` | list of `en` \| `am` \| `om` \| `ti` or null | no | max items `4` |
| `access_mode` | `walk_in` \| `appointment` \| `walk_in_or_appointment` or null | no |  |
| `cost` | string or null | no | min length `2`, max length `200` |
| `hours` | string or null | no | max length `200` |
| `accessibility` | string or null | no | max length `1000` |
| `safe_contact` | list of `phone_call` \| `sms` \| `in_person` or null | no | max items `3` |
| `how_to_reach` | string or null | no | min length `3`, max length `1000` |
| `locality` | string or null | no | max length `120` |
| `accepts_requests` | boolean or null | no |  |

### Sim

| Field | Type | Required | Rules |
|---|---|---|---|
| `request_id` | uuid | yes |  |
| `action` | string | yes |  |

### SourceIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `key` | string | yes | min length `3`, max length `60`, pattern `^[a-z0-9]+(-[a-z0-9]+)*$` |
| `title` | string | yes | min length `5`, max length `200` |
| `publisher` | string | yes | min length `3`, max length `200` |
| `note` | string or null | no | max length `1000` |

### SourceOut

| Field | Type | Required | Rules |
|---|---|---|---|
| `n` | integer | yes |  |
| `chunk_id` | string | yes |  |
| `title` | string | yes |  |
| `issuer` | string | yes |  |
| `page` | integer or null | yes |  |
| `section` | string or null | yes |  |
| `language` | string | yes |  |
| `category` | string | yes |  |
| `publication_date` | date or null | yes |  |
| `last_verified_at` | date or null | yes |  |
| `review_status` | string | yes |  |
| `source_url` | string or null | yes |  |
| `excerpt` | string | yes |  |

### SourcePatch

| Field | Type | Required | Rules |
|---|---|---|---|
| `title` | string or null | no | min length `5`, max length `200` |
| `publisher` | string or null | no | min length `3`, max length `200` |
| `note` | string or null | no | max length `1000` |

### SpeechRequest

| Field | Type | Required | Rules |
|---|---|---|---|
| `text` | string | yes | min length `1`, max length `3000` |

### StaffIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | yes | max length `160` |
| `display_name` | string | yes | min length `3`, max length `120` |

### Verification

| Field | Type | Required | Rules |
|---|---|---|---|
| `verifier` | string | yes |  |
| `verified_at` | date | yes |  |
| `expires_at` | date | yes |  |
| `source` | string | yes |  |

### VerifyIn

| Field | Type | Required | Rules |
|---|---|---|---|
| `source` | string | yes | min length `12`, max length `500` |
| `valid_days` | integer | no | min `1.0`, max `365.0`, default `90` |

