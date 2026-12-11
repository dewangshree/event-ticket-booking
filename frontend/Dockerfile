# syntax=docker/dockerfile:1
# VenuePass web image: the React production build served by Nginx, which is also the single
# public entry point that reverse-proxies /api to the NestJS service.
# Build context is the repository root (it needs frontend/ and infrastructure/nginx/):
#   docker build -f frontend/Dockerfile -t venuepass-web .

# ---- build: deterministic install, type-check and Vite production build ----
FROM node:24.19.0-bookworm-slim AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# Relative /api in production: same origin as the page, so no CORS and no host in the bundle.
ENV VITE_API_BASE_URL=/api
RUN npm run build

# ---- runtime: static files + reverse proxy, no Node.js ----
FROM nginx:1.28.3-alpine AS runtime
RUN rm -f /etc/nginx/conf.d/default.conf
COPY infrastructure/nginx/nginx.conf /etc/nginx/nginx.conf
COPY infrastructure/nginx/conf.d/ /etc/nginx/conf.d/
COPY infrastructure/nginx/snippets/ /etc/nginx/snippets/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
# Healthy only when Nginx is up AND the SPA shell is being served.
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
