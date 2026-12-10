import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import pg from "pg"
import {
  dailyPortfolio,
  putPortfolio,
  ratePortfolio,
  standings,
} from "../src/league.ts"
import { getDb } from "../src/index.ts"
import { waitForBlockedQuery } from "./wait-for-lock.mjs"

const adminUrl = process.env.STADIUM_TEST_POSTGRES_URL
const migrations = fileURLToPath(new URL("../drizzle/", import.meta.url))

// Apply the actual release migrations on both sides of the upgrade.
async function legacyMigrations(folder) {
  const journal = JSON.parse(
    await readFile(join(migrations, "meta/_journal.json"), "utf8")
  )
  journal.entries = journal.entries.filter((entry) => entry.idx < 5)
  await mkdir(join(folder, "meta"))
  await writeFile(join(folder, "meta/_journal.json"), JSON.stringify(journal))
  for (const { tag } of journal.entries) {
    await copyFile(join(migrations, tag + ".sql"), join(folder, tag + ".sql"))
  }
}

async function upgradeDuringClose(pool, db) {
  const writer = await pool.connect()
  const pending = []
  try {
    await writer.query("begin")
    await writer.query("select id from competition where id = 1 for share")
    pending.push(migrate(db, { migrationsFolder: migrations }))
    await waitForBlockedQuery(pool, "lock table public.competition")
    pending.push(
      pool.query("update competition set closed = true where id = 1")
    )
    await waitForBlockedQuery(pool, "update competition set closed")
  } finally {
    await writer.query("rollback")
    writer.release()
    await Promise.all(pending)
  }
  assert.equal(
    (await pool.query("select closed from competition")).rows[0].closed,
    true
  )
}

test(
  "upgrades existing leagues and assigns Pokémon through real publications and votes",
  {
    skip:
      !adminUrl &&
      "Set STADIUM_TEST_POSTGRES_URL to a test server with CREATE DATABASE access",
  },
  async (t) => {
    const admin = new pg.Client({ connectionString: adminUrl })
    await admin.connect()
    const old = await mkdtemp(join(tmpdir(), "stadium-before-draw-"))
    t.after(async () => {
      await admin.end()
      await rm(old, { recursive: true, force: true })
    })
    await legacyMigrations(old)

    for (const voted of [true, false]) {
      await t.test(
        voted ? "league with existing votes" : "league before its first vote",
        async () => {
          const name = "stadium_test_" + randomUUID().replaceAll("-", "")
          await admin.query("CREATE DATABASE " + name)
          const url = new URL(adminUrl)
          url.pathname = "/" + name
          const pool = new pg.Pool({ connectionString: url.href })
          const db = drizzle(pool)
          try {
            await migrate(db, { migrationsFolder: old })
            const ids = Array.from({ length: 15 }, () => randomUUID())
            const [zoe, ana, late, voter] = ids
            for (const id of ids)
              await pool.query(
                "insert into trainers (id, name) values ($1, 'Trainer')",
                [id]
              )
            await pool.query(
              "insert into portfolios(owner_id, published_name, url, preview) values ($1,'Zoe','https://zoe.example','abc'), ($2,'Ana','https://ana.example',null)",
              [zoe, ana]
            )
            await pool.query(
              "insert into feedback(author_id, submission_id, recipient_id, comment) values ($1,$2,$3,'Existing feedback')",
              [voter, randomUUID(), zoe]
            )
            if (voted)
              await pool.query("insert into ratings values ($1,$2,4)", [
                voter,
                zoe,
              ])
            if (voted) await upgradeDuringClose(pool, db)
            else await migrate(db, { migrationsFolder: migrations })
            await migrate(db, { migrationsFolder: migrations })

            assert.deepEqual(
              (
                await pool.query(
                  "select owner_id from portfolios order by registration_order"
                )
              ).rows.map((r) => r.owner_id),
              [ana, zoe]
            )
            assert.equal(
              (await pool.query("select voting_started from pokemon_draw"))
                .rows[0].voting_started,
              voted
            )
            assert.equal(
              (
                await pool.query(
                  "select preview from portfolios where owner_id=$1",
                  [zoe]
                )
              ).rows[0].preview.toString(),
              "abc"
            )
            assert.equal(
              (await pool.query("select comment from feedback")).rows[0]
                .comment,
              "Existing feedback"
            )
            if (voted) {
              assert.deepEqual(
                (await pool.query("select * from ratings")).rows,
                [{ voter_id: voter, recipient_id: zoe, stars: 4 }]
              )
              return
            }

            // Exercise the application's own pool, publication and voting entry points.
            process.env.DATABASE_URL = url.href
            await pool.query(
              "update pokemon_draw set seed = $1 where competition_id = 1",
              ["d32864f2-f4f8-4c94-ad37-aad8a6610e4c"]
            )
            const badges = async () =>
              Object.fromEntries(
                (await standings()).entries.map((r) => [r.id, r.pokemon])
              )
            try {
              const draws = await Promise.all(
                Array.from({ length: 5 }, dailyPortfolio)
              )
              const [today] = draws
              assert.ok([ana, zoe].includes(today.id))
              assert.ok(
                draws.every(
                  (draw) =>
                    draw.id === today.id && draw.expiresAt === today.expiresAt
                )
              )
              assert.ok(
                Math.abs(today.expiresAt - Date.now() - 86_400_000) < 5_000
              )
              const first = await badges()
              assert.ok(!Object.values(first).includes("Arceus"))
              // A previous application version can still publish during rollout.
              const legacyInsert = await pool.query(
                "insert into portfolios (owner_id, url) values ($1, 'https://old.example') returning registration_order",
                [ids[4]]
              )
              assert.equal(legacyInsert.rows[0].registration_order, 3)
              await Promise.all(
                ids
                  .slice(5)
                  .map((id) => putPortfolio(id, "Tied", "https://one.example"))
              )
              await Promise.all([
                putPortfolio(ana, "ZZZ", "https://edit.example"),
                putPortfolio(ana, "ZZZ", "https://edit.example"),
              ])
              const sameDay = await dailyPortfolio()
              assert.equal(sameDay.id, today.id)
              assert.equal(sameDay.expiresAt, today.expiresAt)
              assert.ok(sameDay.refreshAfterMs <= today.refreshAfterMs)
              await pool.query(
                "update competition set daily_expires_at = now() where id = 1"
              )
              assert.notEqual((await dailyPortfolio()).id, today.id)
              const expanded = await badges()
              assert.equal(expanded[zoe], first[zoe])
              assert.equal(expanded[ana], first[ana])
              assert.equal(new Set(Object.values(expanded)).size, 13)
              assert.equal(await ratePortfolio(zoe, zoe, 5), "invalid")
              assert.equal(await ratePortfolio(voter, ana, null), "saved")
              const beforeVote = await pool.connect()
              try {
                await beforeVote.query("begin")
                await beforeVote.query("insert into ratings values ($1,$2,1)", [
                  voter,
                  ana,
                ])
                await beforeVote.query("rollback")
              } finally {
                beforeVote.release()
              }
              assert.deepEqual(await badges(), expanded)
              await Promise.all([
                ratePortfolio(voter, zoe, 1),
                ratePortfolio(late, ana, 1),
              ])
              assert.equal((await badges())[ana], "Mew")
              await ratePortfolio(voter, zoe, 3)
              assert.equal((await badges())[zoe], "Mew")
              await putPortfolio(late, "AAA", "https://last.example")
              assert.equal((await badges())[late], "Pidgey")
              await ratePortfolio(voter, zoe, null)
              await ratePortfolio(late, ana, null)
              assert.equal((await badges())[ana], "Rayquaza")
              assert.equal((await badges())[late], "Pidgey")
              const slots = (
                await pool.query(
                  "select registration_order from portfolios order by registration_order"
                )
              ).rows
              assert.deepEqual(
                slots.map((r) => r.registration_order),
                Array.from({ length: 14 }, (_, i) => i + 1)
              )
              const snapshot = await standings()
              assert.deepEqual(Object.keys(snapshot).sort(), [
                "closed",
                "entries",
              ])
              assert.deepEqual(Object.keys(snapshot.entries[0]).sort(), [
                "hasPreview",
                "id",
                "media",
                "name",
                "news",
                "pokemon",
                "previewVersion",
                "url",
              ])
              await pool.query(
                "update competition set closed = true where id = 1"
              )
              assert.equal(await dailyPortfolio(), null)
            } finally {
              await getDb().$client.end()
            }
          } finally {
            await pool.end()
            await admin.query("DROP DATABASE " + name)
          }
        }
      )
    }
  }
)
