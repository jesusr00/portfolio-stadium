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
