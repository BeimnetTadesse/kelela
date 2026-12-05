# KELELA on one address (for Render): the website and the API from the same service.
# Build context is the repository root.
FROM node:22-alpine AS web
WORKDIR /src/apps/access
COPY apps/access/package.json apps/access/package-lock.json ./
RUN npm ci
COPY apps/access/ ./
# The Get the App page reads the app's version from here.
COPY apps/mobile/app.json ../mobile/app.json
ENV VITE_API_DOCS=true
RUN npm run build

FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
# The emergency phrase rules are shared with the website; the API reads them from this path.
COPY apps/access/src/guide/emergencyRules.json /srv/apps/access/src/guide/emergencyRules.json
COPY --from=web /src/apps/access/dist /srv/web
RUN useradd --system kelela && chown -R kelela /srv
USER kelela
ENV PYTHONPATH=/srv/backend WEB_DIR=/srv/web API_DOCS=true
# Render's router is the only thing that reaches this port. No access log: no record of who asked for what.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips '*' --no-access-log"]
