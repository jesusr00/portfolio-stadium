import assert from "node:assert/strict"
import test from "node:test"
import { existsSync } from "node:fs"
import { rankingPokemon } from "../src/rank-pokemon.ts"

test("a new portfolio starts with Pidgey and legendary badges require 30 stars", () => {
  assert.deepEqual(rankingPokemon([]), [])
  assert.deepEqual(
    rankingPokemon([30, 29, 15, 14, 6, 5, 1, 0]).map((badge) => badge.name),
    [
      "Arceus",
      "Garchomp",
      "Hydreigon",
      "Arcanine",
      "Machamp",
      "Kadabra",
      "Porygon",
      "Pidgey",
    ]
  )
})

test("the five star tiers can award all 250 distinct species in league order", () => {
  const scores = [
    ...Array(42).fill(30),
    ...Array(23).fill(15),
    ...Array(85).fill(6),
    ...Array(75).fill(1),
    ...Array(25).fill(0),
  ]
  const badges = rankingPokemon(scores)
  const ascending = badges.map((badge) => badge.name).reverse()
  assert.equal(new Set(ascending).size, 250)
  assert.deepEqual(ascending.slice(0, 3), ["Pidgey", "Rattata", "Caterpie"])
  assert.equal(ascending[184], "Arcanine")
  assert.deepEqual(ascending.slice(-4), [
    "Palkia",
    "Dialga",
    "Giratina",
    "Arceus",
  ])
  assert.deepEqual(rankingPokemon(scores), badges)
  for (const badge of badges) {
    assert.deepEqual(Object.keys(badge).sort(), [
      "cry",
      "name",
      "portrait",
      "sprite",
    ])
  }
})

test("an exhausted tier shares its lowest badge without jumping up or dropping portfolios", () => {
  const badges = rankingPokemon([...Array(300).fill(30), 0, 0])
  assert.equal(badges.length, 302)
  assert.equal(badges[40].name, "Zapdos")
  assert.ok(badges.slice(41, 300).every((badge) => badge.name === "Articuno"))
  assert.deepEqual(
    badges.slice(-2).map((badge) => badge.name),
    ["Rattata", "Pidgey"]
  )
})

test("Unova appears across the league and all its legendary and mythical species earn legendary badges", () => {
  const legends = rankingPokemon(Array(42).fill(30))
  for (const name of "Cobalion Terrakion Virizion Tornadus Thundurus Landorus Reshiram Zekrom Kyurem Victini Keldeo Meloetta Genesect".split(
    " "
  )) {
    assert.ok(
      legends.some((badge) => badge.name === name),
      name
    )
  }
  for (const [score, count, name] of [
    [0, 25, "Lillipup"],
    [1, 75, "Oshawott"],
    [6, 85, "Dewott"],
    [15, 23, "Samurott"],
  ]) {
    assert.ok(
      rankingPokemon(Array(count).fill(score)).some(
        (badge) => badge.name === name
      ),
      name
    )
  }
})

test("the creation trio, Arceus and the Tao trio have local animated badges, still portraits and cries", () => {
  const badges = rankingPokemon(Array(42).fill(30))
  for (const name of [
    "Palkia",
    "Dialga",
    "Giratina",
    "Arceus",
    "Reshiram",
    "Zekrom",
    "Kyurem",
  ]) {
    const badge = badges.find((badge) => badge.name === name)
    assert.ok(badge, name)
    for (const asset of [badge.sprite, badge.portrait, badge.cry]) {
      assert.ok(asset.startsWith("/estadio/assets/"), asset)
      assert.ok(
        existsSync(
          new URL("../../../apps/next-web/public" + asset, import.meta.url)
        ),
        asset
      )
    }
  }
})

test("the larger Sinnoh roster keeps its lake guardians, Heatran, Regigigas, Cresselia and Darkrai in the legendary tier", () => {
  const badges = rankingPokemon(Array(42).fill(30)).map((badge) => badge.name)
  for (const name of [
    "Uxie",
    "Mesprit",
    "Azelf",
    "Heatran",
    "Regigigas",
    "Cresselia",
    "Darkrai",
  ]) {
    assert.ok(badges.includes(name), name)
  }
})

test("all 250 badges have local portraits, animations and cries and reserve the cover mascots for their arenas", () => {
  const scores = [
    [30, 42],
    [15, 23],
    [6, 85],
    [1, 75],
    [0, 25],
  ].flatMap(([stars, count]) => Array(count).fill(stars))
  const badges = rankingPokemon(scores).reverse()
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
