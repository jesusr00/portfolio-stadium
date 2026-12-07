import assert from "node:assert/strict"
import test from "node:test"
import { existsSync, readdirSync } from "node:fs"
import { rankingPokemon } from "../src/rank-pokemon.ts"

const seed = "d32864f2-f4f8-4c94-ad37-aad8a6610e4c"
const provisional = { seed, votingStarted: false }
const live = { seed, votingStarted: true }
const orders = (count) => Array.from({ length: count }, (_, i) => i + 1)

test("the provisional draw mixes strength, stays with each signup and excludes Arceus", () => {
  const ids = orders(200)
  const draw = rankingPokemon(ids, provisional).map((badge) => badge.name)
  const ascending = rankingPokemon(orders(200), live)
    .map((b) => b.name)
    .reverse()
  assert.equal(new Set(draw).size, 200)
  assert.ok(!draw.includes("Arceus"))
  for (let i = 0; i < 200; i += 2) {
    assert.notEqual(
      ascending.indexOf(draw[i]) < 100,
      ascending.indexOf(draw[i + 1]) < 100
    )
  }
  assert.deepEqual(
    rankingPokemon([2, 1], provisional).map((b) => b.name),
    [draw[1], draw[0]]
  )
  assert.deepEqual(
    rankingPokemon(orders(400), provisional)
      .slice(200)
      .map((b) => b.name),
    draw
  )
  assert.notDeepEqual(
    rankingPokemon(ids, {
      ...provisional,
      seed: "2c53fa4c-d324-42bb-8de5-bf479b3bcb33",
    }).map((b) => b.name),
    draw
  )
})

test("surviving provisional slots keep their original badges across the catalogue reduction", () => {
  for (const [drawSeed, slots] of [
    [
      seed,
      [
        [1, "Mudkip"],
        [2, "Mew"],
        [3, "Porygon"],
        [6, "Feraligatr"],
        [7, "Chikorita"],
        [8, "Kingdra"],
      ],
    ],
    [
      "00000000-0000-4000-8000-000000000055",
      [
        [1, "Crobat"],
        [3, "Keldeo"],
        [4, "Magikarp"],
        [5, "Zoroark"],
        [7, "Cloyster"],
      ],
    ],
  ]) {
    assert.deepEqual(
      rankingPokemon(
        slots.map(([id]) => id),
        { seed: drawSeed, votingStarted: false }
      ).map((b) => b.name),
      slots.map(([, name]) => name)
    )
  }
})

test("the same ranked league keeps its draw and replaces retired winners", () => {
  const roster = rankingPokemon(orders(3), live).map(({ name }) => name)
  assert.equal(roster[0], "Mew")
  assert.ok(!roster.includes("Arceus"))
  assert.deepEqual(
    rankingPokemon([3, 1, 2], live).map(({ name }) => name),
    roster
  )
  const established = rankingPokemon(orders(13), live).map((b) => b.name)
  for (const [rank, name] of [
    [0, "Mew"],
    [1, "Latios"],
    [3, "Feraligatr"],
    [8, "Gloom"],
    [12, "Pidgey"],
  ]) {
    assert.equal(established[rank], name)
  }
  const other = { ...live, seed: "00000000-0000-4000-8000-000000000055" }
  assert.notEqual(rankingPokemon(orders(3), other)[0].name, "Arceus")
  assert.equal(
    rankingPokemon(orders(40), {
      ...live,
      seed: "00000000-0000-4000-8000-000000000004",
    })[1].name,
    "Kyurem"
  )
  assert.equal(rankingPokemon(orders(200), live)[0].name, "Giratina")
})

test("live positions preserve strength order and unique badges until all species are used", () => {
  assert.deepEqual(rankingPokemon([], provisional), [])
  assert.deepEqual(rankingPokemon([], live), [])
  const full = rankingPokemon(orders(200), live).map((b) => b.name)
  for (const suffix of ["c6", "54"]) {
    const solo = {
      ...live,
      seed: "00000000-0000-4000-8000-0000000000" + suffix,
    }
    const soloLeader = rankingPokemon([1], solo)[0].name
    assert.ok(full.indexOf(soloLeader) < full.length / 2, soloLeader)
    assert.equal(soloLeader, rankingPokemon([1, 2], solo)[0].name)
  }
  for (const count of [...orders(201), 249, 250, 302]) {
    const names = rankingPokemon(orders(count), live).map((b) => b.name)
    assert.ok(!names.includes("Arceus"))
    if (count > 1) assert.equal(names.at(-1), "Pidgey")
    assert.equal(new Set(names).size, Math.min(count, 200))
    const ranks = names.map((n) => full.indexOf(n))
    assert.deepEqual(
      ranks,
      [...ranks].sort((a, b) => a - b)
    )
  }
  assert.equal(rankingPokemon(orders(3), live)[1].name, "Azumarill")
})

test("the full league retains its fixed species order and public media shape", () => {
  const badges = rankingPokemon(orders(200), live)
  const ascending = badges.map((badge) => badge.name).reverse()
  assert.equal(new Set(ascending).size, 200)
  assert.deepEqual(ascending.slice(0, 3), ["Pidgey", "Rattata", "Caterpie"])
  assert.equal(ascending[135], "Arcanine")
  assert.deepEqual(ascending.slice(-4), [
    "Rayquaza",
    "Palkia",
    "Dialga",
    "Giratina",
  ])
  assert.deepEqual(rankingPokemon(orders(200), live), badges)
  for (const badge of badges) {
    assert.deepEqual(Object.keys(badge).sort(), [
      "cry",
      "name",
      "portrait",
      "sprite",
    ])
  }
})

test("all five regions, the Sinnoh and Unova legends and local media remain available", () => {
  const badges = rankingPokemon(orders(200), live).reverse()
  const names = badges.map((b) => b.name)
  const protectedSpecies = `
    Magikarp Gloom Donphan Feraligatr Pichu Togepi Lillipup Oshawott Samurott
    Articuno Zapdos Moltres Raikou Entei Suicune Cobalion Virizion Terrakion
    Uxie Mesprit Azelf Tornadus Thundurus Landorus Keldeo Meloetta Victini
    Genesect Latias Latios Celebi Jirachi Mew Deoxys Heatran Cresselia Lugia
    Ho-Oh Darkrai Regigigas Groudon Kyogre Reshiram Zekrom Kyurem Mewtwo
    Rayquaza Palkia Dialga Giratina`
  for (const name of protectedSpecies.trim().split(/\s+/)) {
    assert.ok(names.includes(name), name)
  }
  assert.deepEqual(
    [68, 134, 142].map((rank) => badges[rank - 1].name),
    ["Ponyta", "Cloyster", "Kabutops"]
  )
  for (const excluded of [
    "Pikachu",
    "Gengar",
    "Charizard",
    "Dewott",
    "Gabite",
    "Togetic",
  ]) {
    assert.ok(!names.includes(excluded), excluded)
  }
  for (const { name, sprite, portrait, cry } of badges) {
    assert.notEqual(sprite, portrait, name)
    assert.ok(sprite.startsWith("/estadio/assets/league/"), sprite)
    assert.ok(portrait.startsWith("/estadio/assets/league/"), portrait)
    assert.match(
      cry,
      /^\/estadio\/assets\/(?:cries|league)\/[\w-]+\.mp3$/,
      name
    )
    for (const path of [sprite, portrait, cry]) {
      assert.ok(
        existsSync(
          new URL("../../../apps/next-web/public" + path, import.meta.url)
        ),
        path
      )
    }
  }
})

test("the published league folder contains only active sprites, portraits and cries", () => {
  const badgePath = "/estadio/assets/league/"
  const files = rankingPokemon(orders(200), live).flatMap(
    ({ sprite, portrait, cry }) =>
      [sprite, portrait, cry]
        .filter((path) => path.startsWith(badgePath))
        .map((path) => path.slice(badgePath.length))
  )
  const published = readdirSync(
    new URL("../../../apps/next-web/public" + badgePath, import.meta.url)
  )
  assert.deepEqual(published.sort(), files.sort())
})
