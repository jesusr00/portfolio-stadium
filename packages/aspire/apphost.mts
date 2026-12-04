import { createBuilder } from "./.aspire/modules/aspire.mjs"

const builder = await createBuilder()
const appUrl = "http://localhost:3000"
const keycloakUrl = "http://localhost:8080"
const realm = "portfolio-stadium"
const clientId = "next-web"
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
  .waitFor(keycloak)

await next.withHttpEndpointCallback(
  async (endpoint) => {
    await endpoint.port.set(3000)
  },
  { name: "http", createIfNotExists: false }
)
await next.withEnvironment("AUTH_URL", appUrl)
await next.withEnvironment("AUTH_SECRET", authSecret)
await next.withEnvironment("AUTH_KEYCLOAK_ID", clientId)
await next.withEnvironment("AUTH_KEYCLOAK_SECRET", clientSecret)
await next.withEnvironment(
  "AUTH_KEYCLOAK_ISSUER",
  `${keycloakUrl}/realms/${realm}`
)

await builder.build().run()
