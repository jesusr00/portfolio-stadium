import assert from "node:assert/strict"
import test from "node:test"
import { existsSync } from "node:fs"
import { rankingPokemon } from "../src/rank-pokemon.ts"

const seed = "d32864f2-f4f8-4c94-ad37-aad8a6610e4c"
const provisional = { seed, votingStarted: false }
const live = { seed, votingStarted: true }
const orders = (count) => Array.from({ length: count }, (_, i) => i + 1)

test("the provisional draw mixes strength, stays with each signup and excludes Arceus", () => {
  const ids = orders(249)
  const draw = rankingPokemon(ids, provisional).map((badge) => badge.name)
  const ascending = rankingPokemon(orders(249), live)
    .map((b) => b.name)
    .reverse()
  assert.equal(new Set(draw).size, 249)
  assert.ok(!draw.includes("Arceus"))
  for (let i = 0; i < 248; i += 2) {
    assert.notEqual(
      ascending.indexOf(draw[i]) < 125,
      ascending.indexOf(draw[i + 1]) < 125
    )
  }
  assert.deepEqual(
    rankingPokemon([2, 1], provisional).map((b) => b.name),
    [draw[1], draw[0]]
  )
  assert.deepEqual(
    rankingPokemon(orders(250), provisional)
      .slice(0, 249)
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

test("the same ranked league keeps its draw and replaces retired winners", () => {
  const roster = rankingPokemon(orders(3), live).map(({ name }) => name)
  assert.equal(roster[0], "Mew")
  assert.ok(!roster.includes("Arceus"))
  assert.deepEqual(
    rankingPokemon([3, 1, 2], live).map(({ name }) => name),
    roster
  )
  const other = { ...live, seed: "00000000-0000-4000-8000-000000000055" }
  assert.notEqual(rankingPokemon(orders(3), other)[0].name, "Arceus")
  assert.equal(
    rankingPokemon(orders(40), {
      ...live,
      seed: "00000000-0000-4000-8000-000000000004",
    })[1].name,
    "Kyurem"
  )
  assert.equal(rankingPokemon(orders(249), live)[0].name, "Giratina")
})

test("live positions preserve strength order and unique badges until all species are used", () => {
  assert.deepEqual(rankingPokemon([], provisional), [])
  assert.deepEqual(rankingPokemon([], live), [])
  const full = rankingPokemon(orders(249), live).map((b) => b.name)
  const solo = { ...live, seed: "00000000-0000-4000-8000-0000000000c6" }
  const soloLeader = rankingPokemon([1], solo)[0].name
  assert.ok(full.indexOf(soloLeader) < full.length / 2)
  assert.equal(soloLeader, rankingPokemon([1, 2], solo)[0].name)
  for (const count of [...orders(250), 302]) {
    const names = rankingPokemon(orders(count), live).map((b) => b.name)
    assert.ok(!names.includes("Arceus"))
    if (count > 1) assert.equal(names.at(-1), "Pidgey")
    assert.equal(new Set(names).size, Math.min(count, 249))
    const ranks = names.map((n) => full.indexOf(n))
    assert.deepEqual(
      ranks,
      [...ranks].sort((a, b) => a - b)
    )
  }
  assert.equal(rankingPokemon(orders(3), live)[1].name, full[123])
})

test("the full league retains its fixed species order and public media shape", () => {
  const badges = rankingPokemon(orders(249), live)
  const ascending = badges.map((badge) => badge.name).reverse()
  assert.equal(new Set(ascending).size, 249)
  assert.deepEqual(ascending.slice(0, 3), ["Pidgey", "Rattata", "Caterpie"])
  assert.equal(ascending[184], "Arcanine")
  assert.deepEqual(ascending.slice(-4), [
    "Rayquaza",
    "Palkia",
    "Dialga",
    "Giratina",
  ])
  assert.deepEqual(rankingPokemon(orders(249), live), badges)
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
  const badges = rankingPokemon(orders(249), live).reverse()
  const names = badges.map((b) => b.name)
  for (const name of "Lillipup Oshawott Dewott Samurott Cobalion Terrakion Virizion Tornadus Thundurus Landorus Reshiram Zekrom Kyurem Victini Keldeo Meloetta Genesect Uxie Mesprit Azelf Heatran Regigigas Cresselia Darkrai Dialga Palkia Giratina".split(
    " "
  )) {
    assert.ok(names.includes(name), name)
  }
  assert.deepEqual(
    [68, 183, 191].map((rank) => badges[rank - 1].name),
    ["Ponyta", "Cloyster", "Kabutops"]
  )
  for (const mascot of ["Pikachu", "Gengar", "Charizard"]) {
    assert.ok(!badges.some((badge) => badge.name === mascot), mascot)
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
