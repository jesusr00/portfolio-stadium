import { existsSync, readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { createBuilder } from "./.aspire/modules/aspire.mjs"

const builder = await createBuilder()
const isRunMode = await builder.executionContext().isRunMode()
const keycloakUrl = "http://localhost:8080"
const localIssuer = `${keycloakUrl}/realms/portfolio-stadium`
const nextEnvFile = new URL("../../apps/next-web/.env.local", import.meta.url)
const configuredIssuer =
  isRunMode && existsSync(nextEnvFile)
    ? parseEnv(readFileSync(nextEnvFile, "utf8")).AUTH_KEYCLOAK_ISSUER
    : undefined

const postgres = await builder.addPostgres("postgres")
await postgres.withImageTag("18")
await postgres.withDataVolume()
const db = await postgres.addDatabase("db", {
  databaseName: "portfolio_stadium",
})

// Aspire supervises the foreground Astro process and assigns its port.
await builder
  .addViteApp("astro", "../../apps/web")
  .withPnpm({ install: false })
  .withArgs(["--ignore-lock"])

const next = await builder
  .addNextJsApp("next-web", "../../apps/next-web")
  .withPnpm({ install: false })
  .withReference(db)
  .waitFor(db)

if (isRunMode) {
  const migrations = await builder
    .addExecutable("db-migrate", "pnpm", "../..", ["db:migrate"])
    .withEnvironment("DATABASE_URL", await db.uriExpression())
    .waitFor(db)

  await next.waitForCompletion(migrations)
}

await next.withHttpEndpointCallback(
  async (endpoint) => {
    await endpoint.port.set(3000)
  },
  { name: "http", createIfNotExists: false }
)
// Let Next.js load external client credentials directly from .env.local.
if (!configuredIssuer || configuredIssuer === localIssuer) {
  const authSecret = await builder.addParameter("auth-secret", { secret: true })
  const clientSecret = await builder.addParameter("keycloak-client-secret", {
    secret: true,
  })

  const keycloak = await builder.addKeycloak("keycloak", { port: 8080 })
  await keycloak.withoutHttpsCertificate()
  await keycloak.withDataVolume()
  await keycloak.withRealmImport("./realms")
  await keycloak.withEnvironment("KC_HOSTNAME", keycloakUrl)
  await keycloak.withEnvironment("AUTH_KEYCLOAK_SECRET", clientSecret)

  await next.waitFor(keycloak)
  await next.withEnvironment("AUTH_URL", "http://localhost:3000")
  await next.withEnvironment("AUTH_SECRET", authSecret)
  await next.withEnvironment("AUTH_KEYCLOAK_ID", "next-web")
  await next.withEnvironment("AUTH_KEYCLOAK_SECRET", clientSecret)
  await next.withEnvironment("AUTH_KEYCLOAK_ISSUER", localIssuer)
}

await builder.build().run()
