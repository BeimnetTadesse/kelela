# Push and deploy KELELA, step by step

> Deploying on **Vercel and Render**? Follow [DEPLOY_VERCEL_RENDER.md](DEPLOY_VERCEL_RENDER.md). This page is the
> single-server alternative; its step 2 (GitHub) and step 6 (Android app) apply to both.

**Status of this guide:** written from the code in this repository. The Compose file passes `docker compose config`.
The API and website images were built and run on a Mac (see DEPLOY_VERCEL_RENDER.md step 0), but this server Compose setup with
HTTPS has not been run, and nothing has been pushed or deployed. Treat the first run as a test.

This is a prototype. Deploy it as a **demonstration with made-up requests only**. Do not invite real survivors to use it
(see "Before any real person uses it" at the end).

## 0. What goes where

One Git repository, three code folders:

| Folder | What it is | Where it runs |
|---|---|---|
| `backend/` | API (FastAPI) and database migrations | Server, in Docker |
| `apps/access/` | Website | Server, in Docker (built into the web container) |
| `apps/mobile/` | Android app (“Lumi”) | Built on your Mac, offered as an APK on the website |

Plus `deploy/` (Docker files) and `docs/`.

Do **not** split these into three repositories: the app reads translations and rules from `apps/access`
(`apps/mobile/metro.config.js`), and the API reads the emergency phrase rules from there too, so both would break.

**Databases:** there is one PostgreSQL database (with the `pgvector` extension) and two database users:
`kelal` for the app and the restricted `kelal_platform` for the administrator area. No Redis or other service is needed.

**Docker:** not needed to develop on your laptop. Recommended on the server, and used below.

## 1. What you need first

- [ ] A GitHub account for the team.
- [ ] A Linux server (Ubuntu LTS) with a public address. 2 GB of memory or more is a sensible start (not measured).
- [ ] A domain or subdomain. HTTPS is required: sign-in cookies and the Android app only work over it.
- [ ] A Gemini API key **with billing enabled**. On the unpaid tier Google may use what is sent to improve its
      products and people may read it ([Gemini API terms](https://ai.google.dev/gemini-api/terms)).
- [ ] Docker Desktop on one laptop if you want to rehearse step 4 locally.

## 2. Push to GitHub (on your Mac, from the project folder)

Check what Git would take:

```bash
git add -n . | less
```

Stage, then make sure no secret is staged. The second command must print nothing:

```bash
git add .
```

```bash
git diff --cached --name-only | grep -Ei '(^|/)\.env$|credentials|keystore|\.jks$|\.apk$'
```

```bash
git commit -m "KELELA prototype"
```

```bash
git branch -M main
```

Create a **private** repository and push (run `gh auth login` first if asked):

```bash
gh repo create kelela --private --source=. --remote=origin --push
```

Add teammates under the repository's Settings → Collaborators. Each of them clones it and creates their own
`backend/.env` (README, "Run it"). Never send `.env`, `seed_credentials.local.txt` or a keystore through Git or chat.

GitHub warns above 50 MiB per file and refuses above 100 MiB
([GitHub docs](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)).
The APK is therefore left out of Git (`.gitignore`) and copied to the server in step 6.

## 3. Prepare the server

1. Point your domain's `A` record at the server's address.
2. Allow only ports 22, 80 and 443 in the provider's firewall.
3. Install Docker Engine and the Compose plugin: <https://docs.docker.com/engine/install/ubuntu/>
4. Give the server read access to the private repository (a read-only
   [deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys)), then clone:

```bash
git clone git@github.com:YOUR_ACCOUNT/kelela.git ~/kelela
```

## 4. Start the database, API and website (on the server)

```bash
cd ~/kelela/deploy
```

```bash
cp env.example .env && chmod 600 .env
```

Fill in `.env` with an editor:

- `DOMAIN`: for example `kelela.example.org` (no `https://`).
- `DB_PASSWORD` and `PLATFORM_DB_PASSWORD`: two different values, each from `openssl rand -hex 24`.
- `PAYLOAD_KEY`: a **new** key, not your laptop's. This makes one:

```bash
openssl rand -base64 32 | tr '+/' '-_'
```

- `GEMINI_API_KEY` and `GEMINI_CHAT_MODEL`: same model name as in your local `backend/.env`.

Build and start:

```bash
docker compose up -d --build
```

Create the tables:

```bash
docker compose exec api alembic upgrade head
```

Give the restricted database user its password. Type the `PLATFORM_DB_PASSWORD` value when asked:

```bash
docker compose exec db psql -U kelal -d kelal -c '\password kelal_platform'
```

Load the starting data (regions, emergency listings, a **fictional** directory and demo staff accounts):

```bash
docker compose exec api python -m app.cli seed
```

The demo accounts' passwords and authenticator keys are written inside the container. Read them yourself, store them in
a password manager, then delete the file:

```bash
docker compose exec api cat seed_credentials.local.txt
```

```bash
docker compose exec api rm seed_credentials.local.txt
```

Check it:

```bash
curl https://YOUR_DOMAIN/api/v1/health
```

Then open `https://YOUR_DOMAIN`. If the certificate fails, check the DNS record and ports 80/443, then
`docker compose logs web`.

## 5. Move the approved documents for the assistant

This copies the documents, their embeddings and their recorded approval, so nothing has to be ingested again.
It copies **only** these two tables, not your local test requests or accounts.

On your Mac:

```bash
pg_dump -d kelal --data-only -t knowledge_document -t knowledge_chunk -f ~/kelela-knowledge.sql
```

```bash
scp ~/kelela-knowledge.sql YOUR_USER@YOUR_SERVER:~/
```

On the server:

```bash
cd ~/kelela/deploy && docker compose exec -T db psql -U kelal -d kelal -v ON_ERROR_STOP=1 --single-transaction < ~/kelela-knowledge.sql
```

```bash
docker compose exec api python -m app.cli rag-docs
```

Every document you expect should say `approved` with the reviewer's name. A document that is not approved is not used,
and only a named person who has read it should run `rag-approve`.

## 6. Build the Android app against your server (on your Mac)

**Make your own signing key once.** Keep the file and password safe and backed up: without them you cannot update the app.

```bash
keytool -genkeypair -v -keystore ~/kelela-release.keystore -alias kelela -keyalg RSA -keysize 2048 -validity 10000
```

Build (replace the domain; the signing options below have not been tried on this project yet):

```bash
cd apps/mobile && nvm use 22 && npm ci
```

```bash
export JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home ANDROID_HOME=$HOME/Library/Android/sdk EXPO_PUBLIC_API_URL=https://YOUR_DOMAIN
```

```bash
CI=1 npx expo prebuild --platform android --no-install
```

```bash
read -rs "KS_PASS?Keystore password: "
```

```bash
cd android && ./gradlew clean && NODE_ENV=production ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a \
  -Pandroid.injected.signing.store.file=$HOME/kelela-release.keystore -Pandroid.injected.signing.store.password="$KS_PASS" \
  -Pandroid.injected.signing.key.alias=kelela -Pandroid.injected.signing.key.password="$KS_PASS"
```

The file is `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`.

- A phone that has a build signed with the old development key must **uninstall it first, which deletes its locked record**.
  Export anything needed before that.
- Before sharing it, install it on a real phone and test: services, guide chat, contact request, record, check-in, shake to lock.
- The Get the App page currently says the download has **no server**. Change that sentence (`needsServer` in
  `apps/access/src/content/getApp.ts`, both languages) once you have tested the server build, then push.

## 7. Put the APK on the website

From the project folder on your Mac:

```bash
scp apps/mobile/android/app/build/outputs/apk/release/app-release.apk YOUR_USER@YOUR_SERVER:~/kelela/apps/access/public/downloads/lumi.apk
```

(If the folder does not exist on the server, create it first: `mkdir -p ~/kelela/apps/access/public/downloads`.)

On the server, rebuild the website so the page shows the button, version and size:

```bash
cd ~/kelela/deploy && docker compose up -d --build web
```

Open `https://YOUR_DOMAIN/app` on an Android phone and download it.

## 8. Updating, backups and housekeeping

Deploy a change (after it is merged to `main`):

```bash
cd ~/kelela && git pull && cd deploy && docker compose up -d --build && docker compose exec api alembic upgrade head
```

Back up the database (copy the file off the server, and keep `PAYLOAD_KEY` separately):

```bash
cd ~/kelela/deploy && docker compose exec -T db pg_dump -U kelal -d kelal -Fc > ~/kelela-$(date +%F).dump
```

Delete expired requests every night (`crontab -e` on the server):

```
0 3 * * * cd $HOME/kelela/deploy && docker compose exec -T api python -m app.cli purge
```

Emergency listings **hide themselves 90 days** after they were last checked. Re-check them, run `seed` again, and refresh
the offline copy on your Mac with `python -m app.cli export-emergency`, then commit and deploy.

Never run `docker compose down -v` on the server: `-v` deletes the database.

## Rehearsing on a laptop (optional)

With Docker Desktop running, use `DOMAIN=localhost` in `deploy/.env` and follow step 4. The browser will warn about the
local certificate. The first build downloads several hundred megabytes of base images.

## Before any real person uses it

- Verify every phone number, place and service with the organisation itself.
- Review by a qualified Ethiopian legal professional, GBV practitioners and native speakers.
- A security review. Known gap: the API connects to the database as its owner (a superuser in this setup);
  it should get a limited user. Row-level security is not built.
- A privacy notice, retention rules, agreements with providers, and someone responsible for incidents.
- Testing on real phones, including with a screen reader.
- Real providers are not connected: contact requests reach nobody.
