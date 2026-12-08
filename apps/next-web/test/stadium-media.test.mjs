import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import test from "node:test"
import { createStadiumPreloader } from "../src/lib/stadium-preloader.ts"
import {
  companionModelUrl,
  isStadiumMedia,
  selectStadiumMedia,
} from "../src/lib/stadium-media-selection.ts"

const root = "/estadio/assets/"
const common = [
  "animated/charizard.webp",
  "animated/pikachu-visit.webp",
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
const companionViewer = [
  "vendor/draco/draco_decoder.wasm",
  "vendor/draco/draco_wasm_wrapper.js",
].map((p) => root + p)
const model = (slug) => root + "companions/" + slug + ".glb"
const files = Object.fromEntries(
  [
    ...common,
    "animated/charizard.gif",
    "music/boss-battle-theme.mp3",
    "grada-nocturna.mp4",
    "coliseo-3d.webp",
    "coliseo-3d-vertical.webp",
    "coliseo-cesped.webp",
    "habitats/biomes/normal.webp",
    "habitats/biomes/ice.webp",
    "encounters/charizard.gif",
    "future/large-model.glb",
  ].map((p) => [root + p, [1000, "hash"]])
)
for (const p of [...pidgey, ...articuno]) files[p] = [100, "hash"]
for (const p of [...companionViewer, model("pidgey"), model("articuno")])
  files[p] = [300_000, "hash"]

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

test("the selected trainer warms one 3D companion, guests only warm league media", () => {
  const assigned = [...articuno, ...pidgey]
  const visitor = selectStadiumMedia(files, assigned, false)
  const mine = selectStadiumMedia(files, assigned, false, pidgey[0])
  assert.deepEqual(
    Object.keys(mine)
      .filter((path) => !Object.hasOwn(visitor, path))
      .sort(),
    [
      model("pidgey"),
      root + "habitats/biomes/normal.webp",
      ...companionViewer,
    ].sort()
  )
  assert(!Object.hasOwn(mine, model("articuno")))
  assert(!Object.hasOwn(visitor, model("pidgey")))
  assert(assigned.every((path) => Object.hasOwn(mine, path)))
  assert([...companionViewer, model("articuno")].every(isStadiumMedia))
  assert(!isStadiumMedia(root + "companions/catalogue.json"))
  assert.throws(
    () => selectStadiumMedia(files, [model("articuno")], false),
    /missing/i
  )
  assert.throws(
    () => selectStadiumMedia(files, assigned, false, pokemon("diglett")[0]),
    /missing/i
  )
  for (const slug of ["nidoranf", "nidoranm", "ho-oh"])
    assert.equal(companionModelUrl(pokemon(slug)[0]), model(slug))
})

test("each of the 200 league sprites resolves to a standalone model with its catalogue clips", async () => {
  const assets = new URL("../public/estadio/assets/", import.meta.url)
  const sprites = (await readdir(new URL("league/", assets))).filter(
    (name) => name.endsWith(".webp") && !name.endsWith("-still.webp")
  )
  const models = (await readdir(new URL("companions/", assets)))
    .filter((name) => name.endsWith(".glb"))
    .sort()
  assert.equal(sprites.length, 200)
  assert(!sprites.includes("arceus.webp"))
  assert.deepEqual(
    sprites
      .map((name) =>
        companionModelUrl(root + "league/" + name)
          .split("/")
          .pop()
      )
      .sort(),
    models
  )
  for (const name of models) {
    const bytes = await readFile(new URL("companions/" + name, assets))
    assert.equal(bytes.toString("ascii", 0, 4), "glTF", name)
    assert.equal(bytes.readUInt32LE(8), bytes.length, name)
    const gltf = JSON.parse(
      bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))
    )
    assert(
      gltf.buffers.every((buffer) => !buffer.uri),
      name
    )
    assert(
      gltf.images.every((image) => Number.isInteger(image.bufferView)),
      name
    )
    const clips = gltf.scenes[gltf.scene].extras.companion
    const animations = new Set(gltf.animations.map((clip) => clip.name))
    for (const action of ["idle", "move", "attack"])
      assert(animations.has(clips[action]), name + " " + action)
    assert(
      ["roar", "glad", "model_skeleton|001fight_d"].some((clip) =>
        animations.has(clip)
      ),
      name + " roar"
    )
    for (const phase of ["idle", "move", "attack", "roar"]) {
      const { min, max } = clips.bounds[phase]
      assert.equal(min.length, 3, name)
      assert.equal(max.length, 3, name)
      assert(
        min.every(
          (value, axis) =>
            Number.isFinite(value) &&
            value <= max[axis] &&
            Number.isFinite(max[axis])
        ),
        name
      )
    }
  }
})

test("a live reassignment cancels the old GLB even when the league roster contains the same species", async () => {
  const assigned = [...pidgey, ...articuno]
  const inFlight = new Map()
  const select = createStadiumPreloader(
    (path, signal) => {
      if (!path.endsWith(".glb")) return Promise.resolve()
      return new Promise((resolve, reject) => {
        inFlight.set(path, { signal, resolve })
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        })
      })
    },
    () => {}
  )
  select(selectStadiumMedia(files, assigned, false, pidgey[0]))
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual([...inFlight.keys()], [model("pidgey")])
  select(selectStadiumMedia(files, assigned, false, articuno[0]))
  await new Promise((resolve) => setImmediate(resolve))
  assert(inFlight.get(model("pidgey")).signal.aborted)
  assert(!inFlight.get(model("articuno")).signal.aborted)
  inFlight.get(model("articuno")).resolve()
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
