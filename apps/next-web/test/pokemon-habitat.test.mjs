import assert from "node:assert/strict"
import { readFile, readdir } from "node:fs/promises"
import test from "node:test"
import { largeCompanionFrame } from "../src/lib/large-companion-frames.ts"
import {
  isLeaguePokemonSprite,
  pokemonHabitat,
} from "../src/lib/pokemon-habitat.ts"
import {
  isStadiumMedia,
  selectStadiumMedia,
} from "../src/lib/stadium-media-selection.ts"

const root = "/estadio/assets/"
const assets = new URL("../public/estadio/assets/", import.meta.url)
const sprite = (slug) => root + "league/" + slug + ".webp"
const biome = (type, size = "regular") =>
  root +
  "habitats/biomes/" +
  type +
  (size === "large" ? "-large" : "") +
  ".webp"
const types =
  "bug dark dragon electric fairy fighting fire flying ghost grass ground ice normal poison psychic rock steel water".split(
    " "
  )

test("type and size follow each default form, including long and heavy species", () => {
  for (const [slug, type, label, size] of [
    ["pidgey", "normal", "Normal", "regular"],
    ["flygon", "ground", "Tierra", "large"],
    ["landorus", "ground", "Tierra", "regular"],
    ["clefairy", "fairy", "Hada", "regular"],
    ["togekiss", "fairy", "Hada", "regular"],
    ["articuno", "ice", "Hielo", "regular"],
    ["tornadus", "flying", "Volador", "regular"],
    ["nidoranf", "poison", "Veneno", "regular"],
    ["nidoranm", "poison", "Veneno", "regular"],
    ["ho-oh", "fire", "Fuego", "large"],
    ["heatran", "fire", "Fuego", "large"],
    ["magikarp", "water", "Agua", "regular"],
    ["kyogre", "water", "Agua", "large"],
  ]) {
    assert.deepEqual(
      pokemonHabitat(sprite(slug)),
      { type, label, size, image: biome(type, size) },
      slug
    )
  }
})

test("a retired or invalid sprite has a safe fallback and cannot be assigned", () => {
  for (const path of [
    sprite("arceus"),
    sprite("pidgeotto"),
    sprite("missing"),
    "../outside.webp",
    "",
  ]) {
    assert.equal(isLeaguePokemonSprite(path), false)
    assert.deepEqual(pokemonHabitat(path), {
      type: "normal",
      label: "Normal",
      size: "regular",
      image: biome("normal"),
    })
  }
})

test("all 200 active models resolve to a habitat across the 18 primary types", async () => {
  const sprites = (await readdir(new URL("league/", assets))).filter(
    (file) => file.endsWith(".webp") && !file.endsWith("-still.webp")
  )
  assert.equal(sprites.length, 200)
  const seenTypes = new Set()
  const sizeCounts = { regular: 0, large: 0 }
  for (const file of sprites) {
    const path = root + "league/" + file
    assert(isLeaguePokemonSprite(path), file)
    const { type, size, image } = pokemonHabitat(path)
    assert.equal(image, biome(type, size))
    const frame = largeCompanionFrame(
      path.replace("/league/", "/companions/").replace(/\.webp$/, ".glb")
    )
    if (size === "large") {
      assert.ok(
        frame && frame.radius > 0 && frame.above > 0 && frame.below >= 0,
        file
      )
      const [left, top, right, bottom] = frame.portrait
      assert.ok(
        left >= 0 &&
          top >= 0 &&
          right <= 1 &&
          bottom <= 1 &&
          left < right &&
          top < bottom,
        file
      )
    } else assert.equal(frame, undefined, file)
    seenTypes.add(type)
    sizeCounts[size]++
  }
  assert.deepEqual([...seenTypes].sort(), types)
  assert.deepEqual(sizeCounts, { regular: 164, large: 36 })
})

test("all 36 habitat illustrations are distinct WebP assets accepted by the media worker", async () => {
  for (const type of types) {
    const images = []
    for (const size of ["regular", "large"]) {
      const path = biome(type, size)
      assert(isStadiumMedia(path), path)
      const bytes = await readFile(new URL(path.slice(root.length), assets))
      assert.equal(bytes.toString("ascii", 0, 4), "RIFF", path)
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP", path)
      images.push(bytes)
    }
    assert(!images[0].equals(images[1]), type)
  }
  assert.equal(isStadiumMedia(biome("unknown")), false)
  assert.equal(isStadiumMedia(root + "coliseo-cesped.webp"), false)
})

test("only the current trainer’s habitat is warmed, even between sizes of the same type", () => {
  const slugs = ["magikarp", "kyogre", "flygon"]
  const roster = slugs.map(sprite)
  const files = Object.fromEntries(
    [
      ...roster,
      root + "vendor/draco/draco_decoder.wasm",
      root + "vendor/draco/draco_wasm_wrapper.js",
      ...slugs.map((slug) => root + "companions/" + slug + ".glb"),
      ...types.flatMap((type) => [biome(type), biome(type, "large")]),
    ].map((path) => [path, [100, "hash"]])
  )
  for (const [companion, expected] of [
    [roster[0], [biome("water")]],
    [roster[1], [biome("water", "large")]],
    [roster[2], [biome("ground", "large")]],
    [undefined, []],
  ]) {
    const selected = selectStadiumMedia(files, roster, false, companion)
    assert.deepEqual(
      Object.keys(selected).filter((path) => path.includes("/biomes/")),
      expected
    )
  }
})
