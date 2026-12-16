import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import pg from "pg"
import { closeCompetition, isOrganizer, scoreboard } from "../src/organizer.ts"
import { putPortfolio, ratePortfolio, upsertTrainer } from "../src/league.ts"
import { getDb } from "../src/index.ts"

const adminUrl = process.env.STADIUM_TEST_POSTGRES_URL
const migrations = fileURLToPath(new URL("../drizzle/", import.meta.url))
const issuer = "https://keycloak.example.test/realms/stadium"

test(
  "lets organizers read private scores and close the competition",
  {
    skip:
      !adminUrl &&
      "Set STADIUM_TEST_POSTGRES_URL to a test server with CREATE DATABASE access",
  },
  async (t) => {
    const server = new pg.Client({ connectionString: adminUrl })
    await server.connect()
    const name = "stadium_test_" + randomUUID().replaceAll("-", "")
    await server.query("CREATE DATABASE " + name)
    const url = new URL(adminUrl)
    url.pathname = "/" + name
    const pool = new pg.Pool({ connectionString: url.href })
    t.after(async () => {
      await getDb().$client.end()
      await pool.end()
      await server.query("DROP DATABASE " + name)
      await server.end()
    })
    await migrate(drizzle(pool), { migrationsFolder: migrations })
    process.env.DATABASE_URL = url.href
    process.env.AUTH_KEYCLOAK_ISSUER = issuer
    process.env.COMPETITION_ORGANIZER_EMAILS =
      " admin-a@example.test , Admin-B@Example.test "

    const signIn = (subject, email = `${subject}@example.test`) =>
      upsertTrainer(issuer, subject, subject, email)
    const adminA = await signIn("admin-a", "ADMIN-A@example.test")
    const adminB = await signIn("admin-b")
    const alba = await signIn("alba")
    const bruno = await signIn("bruno", null)
    const clara = await signIn("clara")
    const otherIssuer = await upsertTrainer(
      "https://other.example.test",
      "admin-a",
      "admin-a",
      "admin-a@example.test"
    )

    assert.equal(await isOrganizer(adminA.id), true)
    assert.equal(await isOrganizer(adminB.id), true)
    assert.equal(await isOrganizer(alba.id), false)
    assert.equal(await isOrganizer(bruno.id), false)
    assert.equal(await isOrganizer(otherIssuer.id), false)

    // Each sign-in replaces the stored email.
    await signIn("admin-b", null)
    assert.equal(await isOrganizer(adminB.id), false)

    await putPortfolio(alba.id, "Alba", "https://alba.example")
    await putPortfolio(bruno.id, "Bruno", "https://bruno.example")
    await putPortfolio(clara.id, "Clara", "https://clara.example")
    assert.equal(await ratePortfolio(alba.id, bruno.id, 5), "saved")
    assert.equal(await ratePortfolio(clara.id, bruno.id, 3), "saved")
    assert.equal(await ratePortfolio(bruno.id, clara.id, 2), "saved")

    const open = await scoreboard()
    assert.equal(open.closed, false)
    assert.equal(open.voters, 3)
    assert.deepEqual(
      open.entries.map(({ name, votes, stars }) => [name, votes, stars]),
      [
        ["Bruno", 2, 8],
        ["Clara", 1, 2],
        ["Alba", 0, 0],
      ]
    )

    assert.equal(await closeCompetition(alba.id), false)
    assert.equal((await scoreboard()).closed, false)

    assert.equal(await closeCompetition(adminA.id), true)
    assert.equal((await scoreboard()).closed, true)
    assert.equal(await ratePortfolio(alba.id, clara.id, 4), "closed")
  }
)
