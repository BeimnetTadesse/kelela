# Website: built with Node, served by Caddy (which also gets the HTTPS certificate and forwards /api).
FROM node:22-alpine AS build
WORKDIR /src/apps/access
COPY apps/access/package.json apps/access/package-lock.json ./
RUN npm ci
COPY apps/access/ ./
# The Get the App page reads the app's version from here.
COPY apps/mobile/app.json ../mobile/app.json
RUN npm run build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /src/apps/access/dist /srv
