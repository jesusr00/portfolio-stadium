import assert from "node:assert/strict"
import { readFile, readdir } from "node:fs/promises"
import test from "node:test"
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
const biome = (type) => root + "habitats/biomes/" + type + ".webp"

test("dual-type Pokémon use the current primary type of their default form", () => {
  for (const [slug, type, label] of [
    ["pidgey", "normal", "Normal"],
    ["flygon", "ground", "Tierra"],
    ["landorus", "ground", "Tierra"],
    ["clefairy", "fairy", "Hada"],
    ["togekiss", "fairy", "Hada"],
    ["articuno", "ice", "Hielo"],
    ["tornadus", "flying", "Volador"],
    ["nidoranf", "poison", "Veneno"],
    ["nidoranm", "poison", "Veneno"],
    ["ho-oh", "fire", "Fuego"],
  ]) {
    assert.deepEqual(
      pokemonHabitat(sprite(slug)),
      { type, label, image: biome(type) },
      slug
    )
  }
})

test("a stale or invalid sprite has a safe habitat and is excluded from the active catalogue", () => {
  for (const path of [
    sprite("arceus"),
    sprite("missing"),
    "../outside.webp",
    "",
  ]) {
    assert.equal(isLeaguePokemonSprite(path), false)
    assert.deepEqual(pokemonHabitat(path), {
      type: "normal",
      label: "Normal",
      image: biome("normal"),
    })
  }
})

test("every league sprite resolves to its primary habitat, covering the 18 types", async () => {
  const images = await readdir(new URL("league/", assets))
  const counts = {}
  for (const file of images.filter(
    (file) => file.endsWith(".webp") && !file.endsWith("-still.webp")
  )) {
    const path = root + "league/" + file
    assert.ok(isLeaguePokemonSprite(path), file)
    const { type } = pokemonHabitat(path)
    counts[type] = (counts[type] ?? 0) + 1
  }
  assert.deepEqual(counts, {
    bug: 12,
    dark: 10,
    dragon: 13,
    electric: 17,
    fairy: 6,
    fighting: 7,
    fire: 25,
    flying: 1,
    ghost: 5,
    grass: 26,
    ground: 8,
    ice: 3,
    normal: 30,
    poison: 7,
    psychic: 17,
    rock: 10,
    steel: 6,
    water: 46,
  })
})

test("every habitat is packaged as a WebP and available to the media worker", async () => {
  const types =
    "bug dark dragon electric fairy fighting fire flying ghost grass ground ice normal poison psychic rock steel water".split(
      " "
    )
  for (const type of types) {
    assert.ok(isStadiumMedia(biome(type)), type)
    const bytes = await readFile(
      new URL("habitats/biomes/" + type + ".webp", assets)
    )
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF", type)
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", type)
  }
  assert.equal(isStadiumMedia(biome("unknown")), false)
  assert.equal(isStadiumMedia(root + "coliseo-cesped.webp"), false)
})

test("each reassignment selects its own biome while spectators prepare none", () => {
  const roster = [sprite("flygon"), sprite("articuno")]
  const files = Object.fromEntries(
    [
      ...roster,
      root + "coliseo-cesped.webp",
      root + "vendor/draco/draco_decoder.wasm",
      root + "vendor/draco/draco_wasm_wrapper.js",
      root + "companions/flygon.glb",
      root + "companions/articuno.glb",
      biome("ground"),
      biome("ice"),
      biome("grass"),
    ].map((path) => [path, [100, "hash"]])
  )
  for (const [companion, backgrounds] of [
    [roster[0], [biome("ground")]],
    [roster[1], [biome("ice")]],
    [undefined, []],
  ]) {
    const selected = selectStadiumMedia(files, roster, false, companion)
    assert.deepEqual(
      Object.keys(selected).filter((path) => path.includes("/biomes/")),
      backgrounds
    )
    assert.equal(Object.hasOwn(selected, root + "coliseo-cesped.webp"), false)
  }
})
