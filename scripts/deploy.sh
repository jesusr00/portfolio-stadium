#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

: "${IMAGE_TAG:?Set IMAGE_TAG to the built release tag}"
: "${POSTGRES_PASSWORD:?Set the PostgreSQL password}"
export IMAGE_TAG POSTGRES_PASSWORD

docker_version="$(docker version --format '{{.Server.Version}}')"
if (( ${docker_version%%.*} < 28 )); then
  printf 'Docker Engine 28 or later is required for loopback port publishing.\n' >&2
  exit 1
fi

DATABASE_URL="$(node --input-type=module -e '
  const password = encodeURIComponent(process.env.POSTGRES_PASSWORD)
  process.stdout.write(`postgresql://portfolio_stadium:${password}@postgres:5432/portfolio_stadium`)
')"
export DATABASE_URL

case "${1:-deploy}" in
  deploy)
    docker compose up -d --wait --wait-timeout 120 postgres
    docker compose run --rm --no-deps --pull never migrate
    ;;
  apps-only)
    ;;
  *)
    printf 'Usage: bash scripts/deploy.sh [deploy|apps-only]\n' >&2
    exit 2
    ;;
esac

docker compose up -d --wait --wait-timeout 120 --no-deps --no-build --pull never --force-recreate next astro

curl --fail --silent --show-error --noproxy 127.0.0.1 --max-time 10 "http://127.0.0.1:${NEXT_HOST_PORT:-3000}/" >/dev/null
curl --fail --silent --show-error --noproxy 127.0.0.1 --max-time 10 "http://127.0.0.1:${NEXT_HOST_PORT:-3000}/api/health/db" >/dev/null
curl --fail --silent --show-error --noproxy 127.0.0.1 --max-time 10 "http://127.0.0.1:${NEXT_HOST_PORT:-3000}/api/standings" |
  node --input-type=module -e '
    import { readFileSync } from "node:fs"
    const { entries } = JSON.parse(readFileSync(0, "utf8"))
    const species = new Set(entries.map(entry => entry.pokemon))
    console.log(`Standings: ${entries.length} portfolios, ${species.size} species, Arceus present: ${species.has("Arceus")}`)
  '
curl --fail --silent --show-error --noproxy 127.0.0.1 --max-time 10 "http://127.0.0.1:${ASTRO_HOST_PORT:-4321}/" >/dev/null

if [[ -n "${AUTH_URL:-}" ]]; then
  curl --fail --silent --show-error --noproxy 127.0.0.1 --max-time 10 \
    "http://127.0.0.1:${NEXT_HOST_PORT:-3000}/api/auth/providers" |
    node --input-type=module -e '
      import assert from "node:assert/strict"
      import { readFileSync } from "node:fs"
      const { keycloak } = JSON.parse(readFileSync(0, "utf8"))
      assert.equal(keycloak?.callbackUrl, new URL("/api/auth/callback/keycloak", process.env.AUTH_URL).href)
    '
fi

docker compose ps --format 'table {{.Service}}\t{{.ID}}\t{{.Image}}\t{{.Status}}' next astro
