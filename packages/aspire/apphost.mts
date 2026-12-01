import { createBuilder } from "./.aspire/modules/aspire.mjs"

const builder = await createBuilder()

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

await builder
  .addNextJsApp("next-web", "../../apps/next-web")
  .withPnpm({ install: false })
  .withReference(db)
  .waitFor(db)

await builder.build().run()
