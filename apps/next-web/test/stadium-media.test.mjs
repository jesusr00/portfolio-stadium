import assert from "node:assert/strict"
import test from "node:test"
import { selectStadiumMedia } from "../src/lib/stadium-media-selection.ts"

const base = [
  "animated/charizard.webp",
  "animated/pikachu.gif",
  "animated/gengar.webp",
  "music/boss-battle-theme.mp3",
  "aficion.json",
  "vendor/three.min.js",
]
const active = [
  "league/rattata.webp",
  "league/rattata-still.webp",
  "cries/rattata.mp3",
]
const unused = [
  "league/mew.webp",
  "league/gible.mp3",
  "encounters/mew.gif",
  "cries/mew.mp3",
  "ranks/legacy.webp",
]
const paths = (list) => list.map((path) => "/estadio/assets/" + path)
const catalog = Object.fromEntries(
  paths([...base, ...active, ...unused]).map((path) => [path, [5, "test-hash"]])
)

test("an empty league prepares the shared stadium and mascots only", () => {
  assert.deepEqual(Object.keys(selectStadiumMedia(catalog, [])), paths(base))
})

test("two portfolios with the same Pokémon warm its assigned files once, including shared cries", () => {
  assert.deepEqual(
    Object.keys(selectStadiumMedia(catalog, paths([...active, ...active]))),
    paths([...base, ...active])
  )
  assert.throws(
    () => selectStadiumMedia(catalog, paths(["league/missing.webp"])),
    /missing from manifest/
  )
})
