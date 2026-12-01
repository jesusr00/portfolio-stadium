import { defineConfig } from "drizzle-kit"

import { resolveDatabaseUrl } from "./src/env.ts"

const url = resolveDatabaseUrl()

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: url ? { url } : undefined,
})
