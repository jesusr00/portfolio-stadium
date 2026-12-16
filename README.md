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
On startup, the `db-migrate` resource applies pending migrations before Next.js
starts. Check its logs in the dashboard if Next.js is waiting for migrations.
Next.js runs at `http://localhost:3000` and the local Keycloak runs at
`http://localhost:8080`. Use `/api/health/db` to check database connectivity.

Open the Keycloak admin console and use its bootstrap administrator credentials
from the Keycloak resource in Aspire. In the `portfolio-stadium` realm, create a
user, fill in **First name**, and set a password under **Credentials**. The
league uses the first name from Keycloak's OpenID Connect profile as the user's
display name. The landing page's sign-in button opens
Keycloak directly. Opening a protected league page as a guest also opens
Keycloak and returns the user to that page after sign-in. Signing out clears
the Portfolio Stadium session while the Keycloak SSO session may remain active.
Better Auth stores application sessions in PostgreSQL. After upgrading from
Auth.js, sign in again to create a new session. Existing trainers and league
records stay associated with the Keycloak issuer and subject.

Aspire imports the realm when Keycloak first creates it. The realm and users
persist in its volume. If you change the client secret later, update the client
in Keycloak and the matching Aspire secret together, then restart the app.
The local Aspire HTTP profile disables the container tunnel. Docker uses its
regular host networking for container-to-host connections.

To use an external Keycloak with Aspire, set the five authentication variables
listed below in `apps/next-web/.env.local` and keep
`AUTH_URL=http://localhost:3000`. Register
`http://localhost:3000/api/auth/callback/keycloak` on the external client.
Restart Aspire after changing the issuer. Aspire starts its local Keycloak
when the file omits `AUTH_KEYCLOAK_ISSUER` or sets it to the built-in issuer
`http://localhost:8080/realms/portfolio-stadium`.

Run `pnpm dev:apps` to start both web apps through Turbo. To connect Next.js to
existing services in this mode, set `DATABASE_URL` and the authentication
variables below in the environment or in `apps/next-web/.env.local`. For local
Keycloak, use `AUTH_URL=http://localhost:3000`, `AUTH_KEYCLOAK_ID=next-web`, and
`AUTH_KEYCLOAK_ISSUER=http://localhost:8080/realms/portfolio-stadium`.

Run `pnpm build`, `pnpm lint`, and `pnpm typecheck` for the workspace checks.
Run `pnpm aspire:check` to regenerate the Aspire SDK and type-check the AppHost.

## Database migrations

Define tables in `packages/db/src/schema.ts` and run `pnpm db:generate` to
generate SQL in `packages/db/drizzle`. Restart Aspire to apply new migrations
to its database. To migrate a database outside Aspire, export `DATABASE_URL`
for that database and run `pnpm db:migrate`.

## Production on OVH

The **PR checks** workflow runs lint, TypeScript checks, production builds,
and Docker integration tests on GitHub-hosted runners for each pull request.
The integration job tests the database migrations, app routes, and redeployment
of the same release.

The **Deploy production** workflow runs on pushes to `main`. To redeploy the
current commit after changing a GitHub variable or secret, open **Actions →
Deploy production → Run workflow**, select `main`, and confirm. The OVH runner
builds the images, applies pending migrations, and recreates the Next.js and
Astro containers even when the commit is the same.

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

In the GitHub `production` environment, add `AUTH_URL`, `AUTH_KEYCLOAK_ID`, and
`AUTH_KEYCLOAK_ISSUER` under **Variables**. Add `AUTH_SECRET` and
`AUTH_KEYCLOAK_SECRET` under **Secrets**. The deploy step passes them to the
Next.js container at runtime and checks the Keycloak callback URL served by
the new container.

| Variable               | Value                                                                           |
| ---------------------- | ------------------------------------------------------------------------------- |
| `AUTH_URL`             | Public Next.js origin, such as `https://<portfolio-host>`                       |
| `AUTH_SECRET`          | Stable random session secret, generated with `openssl rand -hex 32`             |
| `AUTH_KEYCLOAK_ISSUER` | Public realm issuer, such as `https://<keycloak-host>/realms/portfolio-stadium` |
| `AUTH_KEYCLOAK_ID`     | Client ID from the external realm                                               |
| `AUTH_KEYCLOAK_SECRET` | Client secret from the external realm                                           |

Without authentication configuration, the landing page and health endpoint
remain available and league pages require sign-in.

The workflow tags images with the Git commit. Write migrations that work with
the currently deployed apps while the new containers start.

### Recover a previous application release

Disable the **Deploy production** workflow, cancel queued runs, and wait for the
active deployment to finish before starting recovery. Re-enable the workflow
when you are ready to deploy from `main` again.

On OVH, use the same Compose configuration and host ports with Node.js 24
available. Export the production `POSTGRES_PASSWORD` and the five `AUTH_*`
values listed above, plus `COMPETITION_ORGANIZER_EMAILS` if you use it. Use the
tag of a previous commit whose images are still on the host, then run the
recovery from the repository.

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

Apply the database migrations before starting Next.js. Before the first vote,
each signup draws a provisional Pokémon from a deck of 200 species. Each consecutive pair includes
one Pokémon from each half of the strength order. The league seed and registration
order keep assignments stable across edits, signups and restarts. The deck repeats
after 200 entries. On upgrade, a species keeps its provisional slot in the first
200 registrations if it still belongs to the same half of the deck. The league
seed fills vacated slots from the remaining eligible species.

The first vote switches the league to ranked Pokémon, even if that vote is
later withdrawn. The number of entries determines the leader's draw band in the historical
strength order. The league seed picks a surviving species from the upper half
of the active catalogue. Lower places retain their historical badges where the
strength order and the remaining slots allow it. Pidgey is last in fields of
two or more. Beyond 200 entries, additional places share Pidgey. Total stars determine rank, with
earlier portfolio registrations winning ties. Existing installations lack
historical signup times, so the migration freezes the former name and ID
tiebreak for existing entries. Existing ratings activate ranked Pokémon immediately.
If everyone withdrew their votes before the migration, the previous database has
no record of those votes and the next vote activates the new ranking.

While voting is open, the landing page features one randomly drawn portfolio
for 24 hours and links to the voting page. Everyone sees the same draw. The next
draw picks a different portfolio whenever another is available. After voting closes,
everyone can see the full final standings on the landing page without signing in.
The voting page and `GET /api/standings`
show the full shuffled list with its Pokémon. Totals, registration order, ranking
and draw seed stay on the server. The 200 active species in `packages/db/src/rank-pokemon.ts` span
generations I–V, with 83 from Kanto, 39 from Johto, 24 from Hoenn, 27 from
Sinnoh and 27 from Unova. The roster retains all 41 legendary and mythical
Pokémon from the previous league and covers all 18 primary types.
All 200 league species have local 512 × 512 lossless Pokémon HOME portraits
and 320 × 320 animated battle sprites. Pikachu, Gengar and Charizard appear
on the arena covers. All 200 cries ship with the app.
Hover or activate a species to hear its cry. Browsers that block hover audio
until the first interaction allow activation through the same button.

The opening screen runs Pikachu, Charizard and Gengar in relay as the browser
prepares the stadium, room artwork, music and assigned Pokémon. Choose
**Desactivar transición** below **Entrar al coliseo** to enter with a short
fade. The browser remembers that choice for future visits. Choose **Activar
transición** at the entrance to restore the walk. Each live
assignment adds its animation, portrait and cry to the preload queue. Removing
the last assignment cancels outstanding preloads for that species. Cached files
can be reused if the species returns. The Poké Ball shows the drawn portfolio's
URL and follows changes to both assignments and links.

Boss Battle fades out over the last four seconds. After two seconds of silence,
the track starts again with a two-second fade-in.

Published portfolios can include a JPG, PNG, or WebP screenshot up to 5 MiB.
The server resizes the image and stores it in PostgreSQL. Each portfolio link
shows its uploaded preview, a cached Open Graph image from the public website,
or a placeholder. Participants can add, change or remove votes on the voting page.
PostgreSQL notifications and a shared server-sent events stream
refresh visible rankings after a vote commits. A five-second poll covers
interruptions to the stream.

Participants can announce what changed in their portfolio from `/my-portfolio`.
The note, up to 280 characters, appears as a **Novedades** badge next to that
portfolio in the standings for every other signed-in participant, with the
description in a popover. Opening the portfolio link dismisses it for that
person, stored per user in PostgreSQL. Publishing a new note shows it to
everyone again. Notes cannot be published after the competition closes.

To enable the organizer panel at `/admin`, set `COMPETITION_ORGANIZER_EMAILS` to
one or more Keycloak account emails separated by commas, such as
`ana@example.com,luis@example.com`. For local development, add it to
`apps/next-web/.env.local`. In production, add it under **Variables** in the
GitHub `production` environment and run **Deploy production**. The app stores
the Keycloak email at sign-in, so organizers with an existing session must sign
out and sign in again. Organizers get an **Admin** link in the navigation and
see each portfolio's private votes, total stars and average, and can confirm
**Cerrar competencia** to permanently close submissions, ratings, and feedback
for this edition. Other users get a 404.

After corporate sign-in, participants can register a portfolio and read received
comments at `/my-portfolio`, rate any number of other portfolios at `/vote`, and
send or edit their own comments at `/feedback`. The previous Spanish routes
redirect to their current destinations. The stars competition starts at zero.
The original ballots table is retained for compatibility during deployment.

The previous HTML demo is available in Astro. Export it to
`dist/portfolio-stadium.html` with `node scripts/export-demo.mjs`.
