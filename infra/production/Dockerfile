# Three images from one build. The build context is the repository root; see docs/DEPLOYMENT.md.

FROM node:22.24.0-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json apps/backend/
COPY apps/frontend/package.json apps/frontend/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY . .
RUN npm run build && node infra/production/caddy-headers.mjs > /security-headers.caddy

FROM node:22.24.0-bookworm AS api-dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json apps/backend/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev -w @atc/backend -w @atc/shared

# Prepares the database, then exits. The only image holding the migration tool and the lessons.
FROM build AS migrate
ENV NODE_ENV=production
USER node
WORKDIR /app/apps/backend
CMD ["sh", "-c", "npx --no-install prisma migrate deploy && node dist/scripts/seed.js"]

FROM node:22.24.0-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=api-dependencies /app ./
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/backend/data apps/backend/data
COPY --from=build /app/apps/backend/dist apps/backend/dist
# The volume takes over this owner when it is created.
RUN mkdir -p /data/uploads && chown node:node /data/uploads
USER node
WORKDIR /app/apps/backend
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=4 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4000/api/v1/health/ready').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/server.js"]

FROM caddy:2.11.9 AS web
COPY infra/production/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /security-headers.caddy /etc/caddy/security-headers.caddy
COPY --from=build /app/apps/frontend/dist /srv
