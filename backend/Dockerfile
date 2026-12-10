# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Event Ticket Booking API — multi-stage image
#   deps    -> all npm dependencies (cached on lockfile changes only)
#   build   -> Prisma client + compiled NestJS app
#   migrate -> one-off job: `prisma migrate deploy` (and optional seeding)
#   runtime -> minimal production image, non-root, production deps only
# ---------------------------------------------------------------------------
# Pinned to the exact Node.js release used in development and CI.
ARG NODE_VERSION=24.19.0

FROM node:${NODE_VERSION}-bookworm-slim AS base
# Prisma's query engine needs OpenSSL; CA certificates for TLS database connections.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV SCARF_ANALYTICS=false \
    NPM_CONFIG_UPDATE_NOTIFIER=false

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS build
COPY tsconfig.json tsconfig.build.json nest-cli.json prisma.config.ts ./
COPY src ./src
RUN npx prisma generate && npm run build

# Used by docker-compose as a one-off migration job before the API starts.
FROM build AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

FROM build AS prune
# Keep production dependencies only. npm still installs @prisma/client's optional peers
# (the Prisma CLI with its migration engines, and TypeScript), which the running API never
# loads: the client runtime needs only Node built-ins plus the generated node_modules/.prisma.
# Migrations run from the separate `migrate` stage, so these are removed here.
RUN npm prune --omit=dev \
  && rm -rf node_modules/prisma node_modules/typescript node_modules/effect \
     node_modules/@prisma/config node_modules/@prisma/engines node_modules/@prisma/engines-version \
     node_modules/@prisma/fetch-engine node_modules/@prisma/get-platform node_modules/@prisma/debug

FROM base AS runtime
ENV NODE_ENV=production \
    PORT=3000
COPY --from=prune --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
# Nest closes the HTTP server and database pool on SIGTERM (enableShutdownHooks);
# docker-compose runs the process under an init (tini) for signal forwarding.
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
