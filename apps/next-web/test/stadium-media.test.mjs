import assert from "node:assert/strict"
import test from "node:test"
import { createStadiumPreloader } from "../src/lib/stadium-preloader.ts"
import { selectStadiumMedia } from "../src/lib/stadium-media-selection.ts"

const root = "/estadio/assets/"
const common = [
  "animated/charizard.webp",
  "music/boss-battle-theme.m4a",
  "aficion.json",
  "vendor/three.min.js",
]
const pokemon = (name) =>
  [
    "league/" + name + ".webp",
    "league/" + name + "-still.webp",
    "cries/" + name + ".mp3",
  ].map((p) => root + p)
const pidgey = pokemon("pidgey"),
  articuno = pokemon("articuno")
const files = Object.fromEntries(
  [
    ...common,
    "animated/charizard.gif",
    "music/boss-battle-theme.mp3",
    "grada-nocturna.mp4",
    "coliseo-3d.webp",
    "coliseo-3d-vertical.webp",
    "encounters/charizard.gif",
    "future/large-model.glb",
  ].map((p) => [root + p, [1000, "hash"]])
)
for (const p of [...pidgey, ...articuno]) files[p] = [100, "hash"]

test("only resources used by the web are prepared, with the matching tunnel poster", () => {
  for (const vertical of [true, false]) {
    const result = selectStadiumMedia(files, [], vertical)
    assert.deepEqual(
      Object.keys(result).sort(),
      [...common, vertical ? "coliseo-3d-vertical.webp" : "coliseo-3d.webp"]
        .map((p) => root + p)
        .sort()
    )
  }
})
test("only assigned Pokémon are prepared and shared files count once", () => {
  const result = selectStadiumMedia(files, [...pidgey, ...pidgey], false)
  assert.deepEqual(
    Object.keys(result).filter((p) => pidgey.includes(p)),
    pidgey
  )
  assert(!Object.keys(result).some((p) => articuno.includes(p)))
  assert.throws(
    () => selectStadiumMedia(files, [root + "league/missing.webp"], false),
    /missing/i
  )
})
test("all assignments above 8 MB are included while the rest of the catalogue stays out", () => {
  const roster = Array.from({ length: 250 }, (_, i) => pokemon(String(i)))
  const large = { ...files }
  for (const group of roster)
    for (const path of group) large[path] = [200_000, "hash"]
  const assigned = roster.slice(0, 40).flat()
  const result = selectStadiumMedia(large, assigned, false)
  assert(assigned.every((path) => Object.hasOwn(result, path)))
  assert(
    Object.values(result).reduce((total, [bytes]) => total + bytes, 0) >
      8_000_000
  )
  assert(
    roster
      .slice(40)
      .flat()
      .every((path) => !Object.hasOwn(result, path))
  )
})

test("roster changes abort active and queued removals, keep shared work and reuse completed media", async () => {
  const requests = []
  let status
  const select = createStadiumPreloader(
    (path, signal) =>
      new Promise((resolve, reject) => {
        requests.push({ path, signal, resolve })
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        })
      }),
    (next) => {
      status = next
    }
  )
  const catalogue = (paths) =>
    Object.fromEntries(paths.map((path) => [path, [100, "hash"]]))
  select(catalogue(["shared", "a", "b", "c", "d", "e", "removed-in-queue"]))
  assert.equal(requests.length, 6)
  select(catalogue(["shared", "a", "new"]))
  assert.equal(requests.filter((r) => r.path === "a").length, 1)
  assert(
    requests
      .filter((r) => ["b", "c", "d", "e"].includes(r.path))
      .every((r) => r.signal.aborted)
  )
  assert(!requests.some((r) => r.path === "removed-in-queue"))
  for (const request of requests) if (!request.signal.aborted) request.resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(status, { ready: true, failed: false, percent: 100 })
  const before = requests.length
  select(catalogue(["shared"]))
  select(catalogue(["shared", "a"]))
  assert.equal(requests.length, before)
  assert.equal(status.ready, true)
})
