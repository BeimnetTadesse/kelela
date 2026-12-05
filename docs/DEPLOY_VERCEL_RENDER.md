# Deploy: website on Vercel, API and database on Render

```
Browser ──> Vercel (website)  ──  /api/* is forwarded to ──>  Render (API, Docker) ──> Render Postgres
Android app ───────────────────────────────────────────────>  (through the Vercel address)
```

The browser only ever talks to the Vercel address, so the sign-in and request cookies stay same-site and no security
setting has to be loosened.

**Docker:** Render builds the API from `deploy/api.Dockerfile`. Vercel does not use Docker. `deploy/web.Dockerfile`
is only for rehearsing on your Mac. (`docs/DEPLOYMENT.md` and `deploy/docker-compose.yml` are the other option, one
server of your own; ignore them if you follow this page.)

This is a prototype: deploy it as a demonstration with made-up requests only.

## 0. Rehearse on your Mac

Tried on 2026-12-05: pages, services list, one assistant answer, a made-up contact request and refused wrong passwords all
worked. Render and Vercel themselves have not been tried.

Open Docker Desktop, then from the project folder. It uses the keys in `backend/.env`; they are not copied into the images.

```bash
docker compose -f deploy/docker-compose.local.yml up -d --build
```

First time only:

```bash
docker compose -f deploy/docker-compose.local.yml exec api alembic upgrade head
```

```bash
docker compose -f deploy/docker-compose.local.yml exec api python -m app.cli seed
```

Open <http://localhost:8080>. The assistant has no documents until you copy them in:

```bash
pg_dump -d kelal --data-only -t knowledge_document -t knowledge_chunk | docker compose -f deploy/docker-compose.local.yml exec -T db psql -q -U kelal -d kelal -v ON_ERROR_STOP=1 --single-transaction
```

Stop it (the data is kept):

```bash
docker compose -f deploy/docker-compose.local.yml down
```

## 1. Push to GitHub

Follow step 2 of [DEPLOYMENT.md](DEPLOYMENT.md). One private repository with everything in it.
`backend/.env` must never be pushed (it is git-ignored). `apps/access/public/downloads/lumi.apk` **is** included,
because Vercel builds the site from Git.

## 2. Render: the database

1. Dashboard → **New → Postgres**. Name `kelela-db`. Note the region; use the same one for the API.
2. **Plan:** a free database expires 30 days after creation, holds 1 GB and has no backups
   ([Render free tier](https://render.com/docs/free)). Fine for a demonstration, not for anything you need to keep.
3. From the database's page, copy the **Internal** and **External** database URLs. Treat both as passwords.

## 3. Render: the API

1. **New → Web Service**, connect the repository.
2. Language **Docker**. Leave the root directory and build context at the repository root.
   Dockerfile path: `deploy/api.Dockerfile`. Same region as the database.
3. Health check path: `/api/v1/health`.
4. A free service sleeps after 15 minutes without traffic and takes about a minute to wake. Use a paid instance if a
   person might be waiting.
5. Make two secrets on your Mac and keep them in a password manager:

```bash
openssl rand -base64 32 | tr '+/' '-_'
```

```bash
openssl rand -hex 24
```

The first is a **new** `PAYLOAD_KEY` (do not reuse your laptop's). The second is the password for `kelal_platform`.

6. Environment variables:

| Name | Value |
|---|---|
| `ENVIRONMENT` | `production` |
| `DATABASE_URL` | the **Internal** database URL, as copied |
| `PLATFORM_DATABASE_URL` | the same URL, with the user changed to `kelal_platform` and the password to the second secret |
| `PAYLOAD_KEY` | the first secret |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `GEMINI_CHAT_MODEL` | copy from your `backend/.env` (open it yourself; never paste keys into chat) |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-2` |
| `GEMINI_EMBEDDING_DIMENSION` | `1536` |
| `ENABLE_PROVIDER_SIMULATOR` | `false` |
| `RAG_ALLOW_UNREVIEWED` | `false` |
| `CORS_ORIGINS` | your Vercel address (fill in after step 5) |
| `RESEND_API_KEY` | key from [Resend](https://resend.com). It is a web API, so it works although Render's free plan [blocks SMTP ports](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports) |
| `MAIL_FROM` | an address on a domain you verified in Resend; without it only the Resend account owner receives codes |

Without the key, staff sign in with the authenticator app only.

Use a Gemini key whose project has billing enabled before real people type anything
([terms](https://ai.google.dev/gemini-api/terms)).

### Option: website and API on one Render address

Instead of Vercel, the same Render service can serve the website. In the service's **Settings**, set the Dockerfile path
to `deploy/render.Dockerfile` (root directory and build context stay the repository root) and redeploy. Step 5 is then
not needed.

| Page | Address |
|---|---|
| Survivor website | `/` |
| Provider sign-in | `/provider/login` |
| Admin sign-in | `/platform/login` |
| API documentation | `/api/docs` |

This image makes the API documentation public; set `API_DOCS=false` to turn it off.

## 4. Create the tables and starting data (from your Mac)

A free Render service has no shell, so run these from your Mac with the image built in step 0.
Each `read` asks you to paste a value without showing it or saving it in your shell history.

```bash
read -rs "RENDER_DB?External database URL: "
```

```bash
read -rs "RENDER_KEY?The PAYLOAD_KEY you set on Render: "
```

```bash
docker run --rm -e ENVIRONMENT=production -e DATABASE_URL="$RENDER_DB?sslmode=require" -e PAYLOAD_KEY="$RENDER_KEY" kelela-local-api alembic upgrade head
```

> Not yet confirmed: the migrations create the `kelal_platform` database user. If Render refuses ("permission denied to
> create role"), stop and ask for help; do not remove that restriction from the code.

Set that user's password to your second secret:

```bash
psql "$RENDER_DB?sslmode=require" -c '\password kelal_platform'
```

Load the starting data (fictional directory and demo accounts). The demo sign-in details are printed once in your
terminal: save them in a password manager.

```bash
docker run --rm -e ENVIRONMENT=production -e DATABASE_URL="$RENDER_DB?sslmode=require" -e PAYLOAD_KEY="$RENDER_KEY" kelela-local-api sh -c 'python -m app.cli seed && cat seed_credentials.local.txt'
```

Copy your approved documents (only those two tables):

```bash
pg_dump -d kelal --data-only -t knowledge_document -t knowledge_chunk | psql "$RENDER_DB?sslmode=require" -q -v ON_ERROR_STOP=1 --single-transaction
```

Check: open `https://YOUR-API.onrender.com/api/v1/health`.

## 5. Vercel: the website

1. In `apps/access/vercel.json`, replace `REPLACE-ME.invalid` with your API's host (for example
   `kelela-api.onrender.com`). Commit and push.
2. Vercel → **Add New → Project**, import the repository.
3. **Root Directory:** `apps/access`. Keep "Include files outside the root directory in the Build Step" **on**
   (the build reads the app's version from `apps/mobile`). Framework: Vite. Node.js 22.x. No environment variables.
4. Deploy. Then put the Vercel address into `CORS_ORIGINS` on Render.

Test on the Vercel address:

- [ ] `/api/v1/health` answers.
- [ ] Opening `/services` directly, and reloading it, works.
- [ ] Services list, guide chat answers with sources.
- [ ] A made-up contact request appears under My requests (this proves the cookie passes through Vercel).
- [ ] Staff sign-in with a demo account works.
- [ ] `/emergency.html` works.
- [ ] `/app` shows the Download App button, and the file downloads on an Android phone.

## 6. Then: an app that talks to the server

The APK now in the repository has **no server address**. Build a new one as in step 6 of
[DEPLOYMENT.md](DEPLOYMENT.md) with `EXPO_PUBLIC_API_URL=https://YOUR-SITE.vercel.app` and your own signing key.
Copy it over `apps/access/public/downloads/lumi.apk`, change the "no server" sentence (`needsServer` in
`apps/access/src/content/getApp.ts`), commit and push; Vercel redeploys. Keep the file under 50 MiB.

## Afterwards

- Updates: push to `main`; Render and Vercel rebuild. After a new database migration, repeat the `alembic` command.
- Delete expired requests daily: a Render Cron Job running `python -m app.cli purge`, or run it from your Mac.
- Emergency listings hide 90 days after they were checked.
- Vercel and Render keep their own request logs, including visitors' addresses. Say so in the privacy notice, and check
  their log retention before real use.
- The checklist at the end of [DEPLOYMENT.md](DEPLOYMENT.md) still applies.

Facts about the hosts come from [Render free tier](https://render.com/docs/free),
[Render Postgres connections](https://render.com/docs/postgresql-creating-connecting),
[Vercel rewrites](https://vercel.com/docs/rewrites) and [Vercel monorepos](https://vercel.com/docs/monorepos).
Their dashboards change; the names of buttons may differ slightly.
