export function resolveDatabaseUrl() {
  return process.env.DATABASE_URL || process.env.DB_URI
}
