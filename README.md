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
Start Docker, then run these commands from the repository root.

```bash
pnpm install
pnpm dev
```

Use the dashboard URL printed by Aspire to open Astro and Next.js. Aspire
starts PostgreSQL 18 with a persistent volume, creates the `portfolio_stadium`
database, and passes the connection URI to Next.js. Use `/api/health/db` on
the Next.js URL to check database connectivity.

Run `pnpm dev:apps` to start both apps through Turbo. To connect Next.js to a
running PostgreSQL instance in this mode, set `DATABASE_URL` in the environment
or in `apps/next-web/.env.local`.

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

## Liga de porfolios en Next.js

La portada conserva el diseño de la demo del Escritorio. En la app de Next,
`/acceso` acepta cualquier alias. Volver con el mismo alias recupera la misma
cuenta de prueba. En `/mi-porfolio` cada participante inscribe o edita su URL
y lee los comentarios recibidos con el alias de quien los escribió.
En `/votacion` ordena tres porfolios ajenos y puede cambiar su papeleta.
En `/feedback` puede enviar comentarios a los porfolios de otras personas.
Los enlaces antiguos a `/puntos` llevan a esta sección.

Antes del primer uso con Aspire, aplica la migración de la liga con
`pnpm db:migrate` y la URI del recurso `db`, como se indica arriba. La demo
HTML anterior sigue disponible en Astro. Puedes exportarla a un solo archivo
en `dist/portfolio-stadium.html` con `node scripts/export-demo.mjs`.
