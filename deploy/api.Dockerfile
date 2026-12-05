# KELELA API. Build context is the repository root (see docker-compose.yml).
FROM python:3.11-slim
# poppler is only needed if documents are ingested on the server (pdftotext, pdfinfo).
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
# The emergency phrase rules are shared with the website; the API reads them from this path.
COPY apps/access/src/guide/emergencyRules.json /srv/apps/access/src/guide/emergencyRules.json
RUN useradd --system kelela && chown -R kelela /srv
USER kelela
ENV PYTHONPATH=/srv/backend
# Only a proxy reaches this port (Caddy here, Render's router when hosted), so its forwarded client address is used.
# Hosts such as Render say which port to listen on with PORT. No access log: no record of who asked for what.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips '*' --no-access-log"]
