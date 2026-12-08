import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import pg from "pg"
import { putPortfolio, standings } from "../src/league.ts"
import { getDb } from "../src/index.ts"
import { markNewsSeen, publishNews } from "../src/portfolio-news.ts"
import { waitForBlockedQuery } from "./wait-for-lock.mjs"

const adminUrl = process.env.STADIUM_TEST_POSTGRES_URL
const migrations = fileURLToPath(new URL("../drizzle/", import.meta.url))

test(
  "shows portfolio news to signed-in participants until they open it",
  {
    skip:
      !adminUrl &&
      "Set STADIUM_TEST_POSTGRES_URL to a test server with CREATE DATABASE access",
  },
  async (t) => {
    const admin = new pg.Client({ connectionString: adminUrl })
    await admin.connect()
    const name = "stadium_test_" + randomUUID().replaceAll("-", "")
    await admin.query("CREATE DATABASE " + name)
    const url = new URL(adminUrl)
    url.pathname = "/" + name
    const pool = new pg.Pool({ connectionString: url.href })
    t.after(async () => {
      await getDb().$client.end()
      await pool.end()
      await admin.query("DROP DATABASE " + name)
      await admin.end()
    })
    await migrate(drizzle(pool), { migrationsFolder: migrations })
    process.env.DATABASE_URL = url.href

    const [owner, viewer, newcomer] = [randomUUID(), randomUUID(), randomUUID()]
    for (const id of [owner, viewer, newcomer])
      await pool.query(
        "insert into trainers (id, name) values ($1, 'Trainer')",
        [id]
      )
    await putPortfolio(owner, "Owner", "https://owner.example")
    await putPortfolio(viewer, "Viewer", "https://viewer.example")

    async function newsFor(viewerId) {
      const { entries } = await standings(viewerId)
      return entries.find((entry) => entry.id === owner).news
    }

    assert.equal(await publishNews(newcomer, "Hola"), "missing")
    assert.equal(await publishNews(owner, "Nuevo proyecto"), "published")
    assert.equal(await newsFor(undefined), null)
    assert.equal(await newsFor(owner), null)
    const first = await newsFor(viewer)
    assert.equal(first.body, "Nuevo proyecto")

    await markNewsSeen(viewer, owner)
    await markNewsSeen(viewer, owner)
    assert.equal(await newsFor(viewer), null)

    assert.equal(await publishNews(owner, "Otro cambio"), "published")
    const second = await newsFor(viewer)
    assert.equal(second.body, "Otro cambio")
    assert.notEqual(second.id, first.id)

    await t.test(
      "keeps a newer note after a click on the old one",
      async () => {
        const shown = await newsFor(viewer)
        assert.equal(await publishNews(owner, "Más reciente"), "published")
        await markNewsSeen(viewer, owner, shown.id)
        assert.equal((await newsFor(viewer)).body, "Más reciente")
      }
    )

    await t.test("ignores a view that races a republish", async () => {
      const writer = await pool.connect()
      let viewing
      try {
        await writer.query("begin")
        await writer.query("delete from portfolio_news where owner_id = $1", [
          owner,
        ])
        viewing = markNewsSeen(viewer, owner)
        await waitForBlockedQuery(pool, "news_views")
        await writer.query(
          "insert into portfolio_news (owner_id, body) values ($1, 'Tercera')",
          [owner]
        )
        await writer.query("commit")
      } finally {
        writer.release()
      }
      await viewing
      assert.equal((await newsFor(viewer)).body, "Tercera")
    })

    await t.test("serializes concurrent publishes", async () => {
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) => publishNews(owner, "Nota " + i))
      )
      assert.deepEqual(new Set(results), new Set(["published"]))
    })

    await t.test("rejects notes over 280 characters", async () => {
      await assert.rejects(publishNews(owner, "a".repeat(281)))
    })

    await t.test("rejects notes once the competition closes", async () => {
      await pool.query("update competition set closed = true where id = 1")
      assert.equal(await publishNews(owner, "Tarde"), "closed")
    })
  }
)
