import { Client } from "pg"
import { resolveDatabaseUrl } from "./env.ts"

// All open standings streams on one app process share a single LISTEN connection.
const state = globalThis as typeof globalThis & {
  leagueEvents?: { listeners: Set<() => void>; connection?: Client }
}
const events = (state.leagueEvents ??= { listeners: new Set<() => void>() })
function invalidate() {
  for (const listener of events.listeners) listener()
}

async function listen() {
  if (events.connection || !events.listeners.size) return
  const client = new Client({
    connectionString: resolveDatabaseUrl(),
    connectionTimeoutMillis: 3000,
  })
  events.connection = client
  function disconnected() {
    if (events.connection !== client) return
    events.connection = undefined
    void client.end().catch(() => {})
    if (events.listeners.size) setTimeout(listen, 1500).unref()
  }
  client.on("notification", invalidate)
  client.on("error", disconnected)
  client.once("end", disconnected)
  try {
    await client.connect()
    await client.query("LISTEN stadium_standings")
    invalidate()
  } catch {
    disconnected()
  }
}

export function subscribeToStandings(listener: () => void) {
  events.listeners.add(listener)
  void listen()
  return () => {
    events.listeners.delete(listener)
    if (!events.listeners.size && events.connection) {
      const client = events.connection
      events.connection = undefined
      void client.end().catch(() => {})
    }
  }
}
