import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { resolveDatabaseUrl } from "./env.ts"
import * as schema from "./schema.ts"

type Database = ReturnType<typeof drizzle<typeof schema>>

const poolState = globalThis as typeof globalThis & {
  portfolioStadiumPool?: Pool
}

let database: Database | undefined
const healthQuery = { text: "select 1", query_timeout: 2000 }

export function getDb(): Database {
  if (database) return database

  if (!poolState.portfolioStadiumPool) {
    const connectionString = resolveDatabaseUrl()
    if (!connectionString) {
      throw new Error("Set DATABASE_URL or start the app with Aspire.")
    }

    const pool = new Pool({ connectionString, connectionTimeoutMillis: 2000 })
    pool.on("error", () =>
      console.error("An idle PostgreSQL client disconnected.")
    )
    poolState.portfolioStadiumPool = pool
  }

  database = drizzle(poolState.portfolioStadiumPool, { schema })
  return database
}

export async function checkDatabase() {
  await getDb().$client.query(healthQuery)
}
