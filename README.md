# Portfolio Stadium

This pnpm and Turborepo workspace contains Astro and Next.js apps with shared React components.

## Structure

- `apps/web` - Astro application
- `apps/next-web` - Next.js application
- `packages/aspire` - TypeScript Aspire AppHost for local development
- `packages/db` - PostgreSQL client, schema, and migrations using Drizzle
- `packages/ui` - Shared UI components (shadcn/ui)

## Local development

Install Node.js 22 LTS (22.23.4 or later) or 24 LTS, pnpm 12.10.0, and the
[Aspire CLI 17.0.0](https://github.com/microsoft/aspire/releases/tag/v17.0.0).
Start Docker, then run these commands from the repository root. Set the two
Aspire secrets once, before the first run.

```bash
pnpm install
STADIUM_AUTH_SECRET="$(openssl rand -hex 32)" aspire secret set --apphost packages/aspire/apphost.mts Parameters:auth-secret --envvar STADIUM_AUTH_SECRET
STADIUM_CLIENT_SECRET="$(openssl rand -hex 32)" aspire secret set --apphost packages/aspire/apphost.mts Parameters:keycloak-client-secret --envvar STADIUM_CLIENT_SECRET
pnpm dev
```

Open the Aspire dashboard to find Astro and the PostgreSQL connection URI.
Apply the league migrations with `pnpm db:migrate` as described below before
signing in. Next.js runs at `http://localhost:3000` and Keycloak runs at
`http://localhost:8080`. Use `/api/health/db` to check database connectivity.

Open the Keycloak admin console and use its bootstrap administrator credentials
from the Keycloak resource in Aspire. In the `portfolio-stadium` realm, create a
user and set a password under **Credentials**. The user's Keycloak username is
their display name in the league. The landing page's sign-in button opens
Keycloak directly. Opening a protected league page as a guest also opens
Keycloak and returns the user to that page after sign-in. Signing out clears
the Portfolio Stadium session while the Keycloak SSO session may remain active.

Aspire imports the realm when Keycloak first creates it. The realm and users
persist in its volume. If you change the client secret later, update the client
in Keycloak and the matching Aspire secret together, then restart the app.
The local Aspire HTTP profile disables the container tunnel. Docker uses its
regular host networking for container-to-host connections.

Run `pnpm dev:apps` to start both web apps through Turbo. To connect Next.js to
existing services in this mode, set `DATABASE_URL` and the authentication
variables below in the environment or in `apps/next-web/.env.local`. For local
Keycloak, use `AUTH_URL=http://localhost:3000`, `AUTH_KEYCLOAK_ID=next-web`, and
`AUTH_KEYCLOAK_ISSUER=http://localhost:8080/realms/portfolio-stadium`.

Run `pnpm build`, `pnpm lint`, and `pnpm typecheck` for the workspace checks.
Run `pnpm aspire:check` to regenerate the Aspire SDK and type-check the AppHost.

## Database migrations

Define tables in `packages/db/src/schema.ts` and run `pnpm db:generate` to
generate SQL in `packages/db/drizzle`. To apply generated migrations, export
`DATABASE_URL` for the target database and run `pnpm db:migrate`. For local
development, use the connection URI from the `db` resource in Aspire.

## Production on OVH

The **Docker CI/CD** workflow runs lint, TypeScript checks, and production
builds for Astro and Next.js on GitHub-hosted runners. A Docker integration job
validates the port bindings, builds the images, applies migrations to a temporary
PostgreSQL database, and checks both apps over HTTP.

These checks run on pull requests and before deployment. Once they pass on
`main`, the Linux runner labeled `ovh` builds the production images and deploys them.
To run a deployment manually, select `main` in the workflow's **Run workflow** menu.

Before the first deployment, register the OVH runner on the deployment host
with access to its local Docker Engine 28 or newer, BuildKit, and Docker Compose
v2 with `--wait` support. In GitHub, configure the `production` environment to
allow deployments from `main` and set its `POSTGRES_PASSWORD` secret. Keep the
same password across deployments because PostgreSQL uses it to initialize the
database on first start. Require approval for workflows from all outside
contributors and review workflow changes before approving them.

Configure the reverse proxy on the server with these upstreams.

| App     | Upstream                | Environment variable |
| ------- | ----------------------- | -------------------- |
| Next.js | `http://127.0.0.1:3000` | `NEXT_HOST_PORT`     |
| Astro   | `http://127.0.0.1:4321` | `ASTRO_HOST_PORT`    |

The optional GitHub environment variables override the host ports. Caddy serves
Astro's static files directly. PostgreSQL listens on the internal Docker
network and stores data in the named `portfolio-stadium_postgres-data` volume.

### Connect an external Keycloak instance

Configure a confidential OpenID Connect client with authorization code flow and
S256 PKCE. Register the exact HTTPS callback
`https://<portfolio-host>/api/auth/callback/keycloak`. The public realm issuer
must be reachable from both the Next.js container and users' browsers. Have the
reverse proxy preserve the public host and HTTPS scheme for Next.js.

Pass these variables to the `next` service at runtime. For example, keep an
OVH-owned Compose override that lists these variables under the service's
`environment`, add it to the runner's `COMPOSE_FILE` after `compose.yml`, and
provide the values through the runner's deployment environment or its protected
Compose environment file.

| Variable               | Value                                                                           |
| ---------------------- | ------------------------------------------------------------------------------- |
| `AUTH_URL`             | Public Next.js origin, such as `https://<portfolio-host>`                       |
| `AUTH_SECRET`          | Stable random session secret, generated with `openssl rand -hex 32`             |
| `AUTH_KEYCLOAK_ISSUER` | Public realm issuer, such as `https://<keycloak-host>/realms/portfolio-stadium` |
| `AUTH_KEYCLOAK_ID`     | Client ID from the external realm                                               |
| `AUTH_KEYCLOAK_SECRET` | Client secret from the external realm                                           |

Without authentication configuration, the landing page and health endpoint
remain available and league pages require sign-in.

The workflow builds images tagged with the Git commit, applies pending Drizzle
migrations, then replaces the apps and checks their HTTP endpoints. Write
migrations that work with the currently deployed apps while the new images
are being started.

### Recover a previous application release

Disable the **Docker CI/CD** workflow, cancel queued runs, and wait for the
active deployment to finish before starting recovery. Re-enable the workflow
when you are ready to deploy from `main` again.

On OVH, use the same Compose configuration and host ports with Node.js 24
available. Export the production `POSTGRES_PASSWORD` and the tag of a previous
commit whose app images are still on the host, then run the recovery from the
repository.

```bash
export IMAGE_TAG=REPLACE_WITH_PREVIOUS_COMMIT_SHA
bash scripts/deploy.sh apps-only
```

The recovery updates the two app containers while keeping the applied database
schema. Select an application release compatible with that schema.

## Adding components

To add components, run the following command from the root:

```bash
npx shadcn@latest add button -c apps/web
```

## Using components

To use the components in your app, import them in an `.astro` file:

```astro
---
import { Button } from "@workspace/ui/components/button"
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Astro App</title>
  </head>
  <body>
    <div class="grid h-screen place-items-center content-center">
      <Button>Button</Button>
    </div>
  </body>
</html>
```

## Portfolio league in Next.js

Apply the database migrations before starting Next.js. The server assigns Pokémon
by total stars, using names and participant IDs to break ties for species
assignment. The landing page, voting page and
`GET /api/standings` expose shuffled portfolios and their Pokémon. Score totals
and positions stay on the server. Live updates preserve each visit's initial draw.
Small leagues draw from 54 stadium species, including Mega Rayquaza and Rattata. Larger leagues add
species from the first six generations, up to all 721. If the field exceeds
721 entrants, excess participants retain their scores and Rattata is reserved
for the lowest internal position.
The 54 stadium animations, portraits and cries are served locally. The two
additional battle animations use PokéAPI's Legends: Z-A Mega Rayquaza and
Let's Go Rattata sprites, with cries from PokéAPI's latest collection.
Reserve species use the Pokémon Showdown battle sprite, portrait and cry
collections. The rank order and species names live in
`packages/db/src/rank-pokemon.ts`.
Hover or activate a species to hear its cry. Browsers that block hover audio
until the first interaction allow activation through the same button.

Published portfolios can include a JPG, PNG, or WebP screenshot up to 5 MiB.
The server resizes the image and stores it in PostgreSQL. The standings and voting
pages link to each portfolio with its uploaded preview, a cached Open Graph image
from the public website, or a placeholder. Votes can be added, changed or removed
from either page. PostgreSQL notifications and a shared server-sent events stream
refresh visible rankings after a vote commits. A five-second poll covers
interruptions to the stream.

To enable the organizer control, pass `COMPETITION_ORGANIZER_SUBJECT` to the Next.js
process alongside the Keycloak configuration. Use the organizer's OIDC `sub`
from the configured issuer. On OVH include it in the runtime Compose override.
Sign in with that account and confirm **Cerrar competencia** on the landing page
to permanently close submissions, ratings, and feedback for this edition.

After corporate sign-in, participants can register a portfolio and read received
comments at `/my-portfolio`, rate up to three other portfolios at `/vote`, and
send or edit their own comments at `/feedback`. The previous Spanish routes
redirect to their current destinations. The stars competition starts at zero.
The original ballots table is retained for compatibility during deployment.

The previous HTML demo is available in Astro. Export it to
`dist/portfolio-stadium.html` with `node scripts/export-demo.mjs`.
