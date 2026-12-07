import assert from "node:assert/strict"
import { setTimeout as delay } from "node:timers/promises"

export async function waitForBlockedQuery(pool, fragment) {
  const deadline = Date.now() + 5000
  while (Date.now() < deadline) {
    const { rowCount } = await pool.query(
      "select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock' and query ilike $1",
      ["%" + fragment + "%"]
    )
    if (rowCount) return
    await delay(20)
  }
  assert.fail("Expected a blocked query: " + fragment)
}
