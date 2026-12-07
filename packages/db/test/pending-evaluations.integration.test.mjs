import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import pg from "pg"
import { getDb } from "../src/index.ts"
import * as league from "../src/league.ts"

const adminUrl = process.env.STADIUM_TEST_POSTGRES_URL
const migrationsFolder = fileURLToPath(new URL("../drizzle/", import.meta.url))

test(
  "pending evaluations use the current voter's stars and registered portfolios",
  {
    skip:
      !adminUrl && "Set STADIUM_TEST_POSTGRES_URL to a test PostgreSQL server",
  },
  async (t) => {
    const admin = new pg.Client({ connectionString: adminUrl })
    await admin.connect()
    const name = "stadium_test_" + randomUUID().replaceAll("-", "")
    await admin.query("CREATE DATABASE " + name)
    const url = new URL(adminUrl)
    url.pathname = "/" + name
    process.env.DATABASE_URL = url.href
    const db = getDb()
    t.after(async () => {
      await db.$client.end()
      await admin.query("DROP DATABASE " + name)
      await admin.end()
    })
    await migrate(db, { migrationsFolder })

    const ids = Array.from({ length: 11 }, () => randomUUID())
    const [voter, rated, commented, otherVoter, unregistered, ...additional] =
      ids
    for (const id of ids) {
      await db.$client.query(
        "insert into trainers(id, name) values ($1, 'Entrenador')",
        [id]
      )
    }
    for (const id of [voter, rated, commented]) {
      await league.putPortfolio(
        id,
        "Nombre publicado",
        "https://liga.example/" + id
      )
    }
    await league.ratePortfolio(voter, rated, 1)
    await league.ratePortfolio(otherVoter, commented, 5)
    await league.addFeedback(voter, commented, randomUUID(), "Ya lo visité.")

    assert.deepEqual(await league.pendingEvaluations(voter), [
      {
        id: commented,
        name: "Nombre publicado",
        url: "https://liga.example/" + commented,
      },
    ])
    assert.equal(await league.ratePortfolio(voter, commented, 3), "saved")
    assert.deepEqual(await league.pendingEvaluations(voter), [])
    // A delayed form from another tab cannot replace a vote the user just saved.
    assert.equal(
      await league.ratePortfolio(voter, commented, 1, "unrated"),
      "rated"
    )
    assert.equal(
      (await league.myRatings(voter)).find(
        (row) => row.recipientId === commented
      ).stars,
      3
    )
    assert.equal(await league.ratePortfolio(voter, commented, null), "saved")
    assert.deepEqual(
      (await league.pendingEvaluations(voter)).map((p) => p.id),
      [commented]
    )
    assert.equal((await league.pendingEvaluations(unregistered)).length, 3)

    for (const id of additional) {
      await league.putPortfolio(
        id,
        "Otra inscripción",
        "https://liga.example/" + id
      )
    }
    const sample = await league.pendingEvaluations(voter)
    assert.equal(sample.length, 5)
    assert.equal(new Set(sample.map((p) => p.id)).size, 5)
    assert.ok(sample.every((p) => [commented, ...additional].includes(p.id)))
    await league.ratePortfolio(voter, additional[0], 2)
    await league.ratePortfolio(voter, additional[1], 4)
    assert.equal(await league.ratePortfolio(voter, commented, 3), "limit")
    await db.$client.query("update competition set closed = true where id = 1")
    assert.equal(await league.ratePortfolio(voter, rated, null), "closed")
  }
)
