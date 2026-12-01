# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS dependencies
WORKDIR /workspace

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/next-web/package.json apps/next-web/
COPY apps/web/package.json apps/web/
COPY packages/aspire/package.json packages/aspire/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/

RUN --mount=type=cache,target=/pnpm/store \
    corepack enable && pnpm install --frozen-lockfile --store-dir /pnpm/store

FROM dependencies AS source
ENV NEXT_TELEMETRY_DISABLED=1 ASTRO_TELEMETRY_DISABLED=1
COPY . .

FROM source AS next-build
RUN NEXT_STANDALONE=1 pnpm --filter next-web build && mkdir -p apps/next-web/public

FROM node:24-bookworm-slim AS next
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=next-build --chown=node:node /workspace/apps/next-web/.next/standalone ./
COPY --from=next-build --chown=node:node /workspace/apps/next-web/.next/static ./apps/next-web/.next/static
COPY --from=next-build --chown=node:node /workspace/apps/next-web/public ./apps/next-web/public
USER node
EXPOSE 3000
CMD ["node", "apps/next-web/server.js"]

FROM source AS astro-build
RUN pnpm --filter web build

FROM caddy:2-alpine AS astro
COPY --chown=10001:10001 docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=astro-build --chown=10001:10001 /workspace/apps/web/dist/ /srv/
USER 10001:10001
EXPOSE 8080

FROM dependencies AS migrate
WORKDIR /workspace/packages/db
COPY --chown=node:node packages/db/package.json packages/db/drizzle.config.ts ./
COPY --chown=node:node packages/db/src ./src
COPY --chown=node:node packages/db/drizzle ./drizzle
USER node
CMD ["node", "node_modules/drizzle-kit/bin.cjs", "migrate"]
