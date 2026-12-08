import { createHash } from "node:crypto"

// The original strength order also supplies the draw keys for existing leagues.
const historicalSpecies = `
  Pidgey Rattata Caterpie Weedle Magikarp Wurmple Bidoof Zigzagoon
  Lillipup Poochyena Starly Hoothoot Hoppip Metapod Kakuna Oddish Zubat
  Diglett Exeggcute Poliwag Wooper Seedot Lotad Pichu Togepi

  Cleffa Jigglypuff Marill Nidoran♀ Nidoran♂ Doduo Meowth Psyduck Slowpoke
  Geodude Mankey Machop Voltorb Magnemite Gastly Tentacool Horsea Staryu
  Shinx Mareep Swinub Phanpy Ralts Eevee Bulbasaur Chikorita Treecko
  Turtwig Snivy Charmander Cyndaquil Torchic Chimchar Tepig Squirtle
  Totodile Mudkip Piplup Oshawott Vulpix Growlithe Houndour Ponyta Cubone
  Litwick Riolu Zorua Onix Dratini Gible Larvitar Staravia Pidgeotto
  Raticate Linoone Mightyena Noctowl Skiploom Gloom Luxio Flaaffy Clefairy
  Nuzleaf Wingull Lombre Kirlia Butterfree Beedrill Golbat Persian
  Quagsire Graveler Machoke Porygon Kadabra

  Ditto Haunter Poliwhirl Marowak Chansey Togetic Ivysaur Bayleef Grovyle
  Grotle Servine Charmeleon Quilava Combusken Monferno Pignite Wartortle
  Croconaw Marshtomp Prinplup Dewott Jumpluff Vileplume Azumarill Pelipper
  Golduck Slowbro Primeape Magneton Seadra Electrode Dodrio Piloswine
  Wigglytuff Clefable Pidgeot Raichu Nidoqueen Nidoking Electabuzz Magmar
  Ninetales Houndoom Golem Poliwrath Tentacruel Exeggutor Starmie Donphan
  Ursaring Blissey Crobat Skarmory Staraptor Scyther Tauros Heracross
  Scizor Steelix Gabite Dragonair Pupitar Vaporeon Jolteon Flareon Espeon
  Umbreon Ampharos Kingdra Togekiss Gardevoir Gallade Luxray Lucario
  Zoroark Chandelure Flygon Absol Lapras Gyarados Snorlax Alakazam Cloyster
  Machamp Arcanine

  Meganium Typhlosion Feraligatr Venusaur Blastoise Kabutops Sceptile
  Blaziken Swampert Torterra Empoleon Infernape Serperior Emboar Samurott
  Volcarona Haxorus Aerodactyl Dragonite Tyranitar Metagross Hydreigon
  Garchomp

  Articuno Zapdos Moltres Raikou Entei Suicune Cobalion Virizion Terrakion
  Uxie Mesprit Azelf Tornadus Thundurus Landorus Keldeo Meloetta Victini
  Genesect Latias Latios Celebi Jirachi Mew Deoxys Heatran Cresselia Lugia
  Ho-Oh Darkrai Regigigas Groudon Kyogre Reshiram Zekrom Kyurem Mewtwo
  Rayquaza Palkia Dialga Giratina
`
  .trim()
  .split(/\s+/)

const retired = new Set(
  `Staravia Pidgeotto Raticate Linoone Mightyena Noctowl Skiploom Luxio
   Flaaffy Nuzleaf Wingull Lombre Kirlia Golbat Graveler Machoke Kadabra
   Poliwhirl Togetic Bayleef Grotle Servine Quilava Combusken Monferno
   Pignite Croconaw Marshtomp Prinplup Dewott Jumpluff Pelipper Golduck
   Primeape Magneton Seadra Electrode Dodrio Piloswine Wigglytuff Electabuzz
   Magmar Poliwrath Tentacruel Exeggutor Ursaring Tauros Gabite Pupitar`.split(
    /\s+/
  )
)
const species = historicalSpecies.filter((name) => !retired.has(name))
const activeRank = new Map(species.map((name, rank) => [name, rank]))
// A retired historical slot resolves to the closest surviving species below it.
const rankAtSlot: number[] = []
for (const name of historicalSpecies) {
  rankAtSlot.push(activeRank.get(name) ?? rankAtSlot[rankAtSlot.length - 1])
}

const stadiumCries = new Set(
  `
    Rattata Psyduck Eevee Raichu Ninetales Houndoom Scizor Vaporeon Espeon
    Umbreon Ampharos Gardevoir Gallade Luxray Lucario Zoroark Chandelure
    Flygon Absol Lapras Gyarados Snorlax Alakazam Machamp Arcanine Venusaur
    Blastoise Sceptile Blaziken Swampert Infernape Serperior Dragonite
    Tyranitar Metagross Garchomp Articuno Zapdos Moltres Suicune Mew Lugia
    Ho-Oh Groudon Kyogre Mewtwo Giratina Rayquaza
  `
    .trim()
    .split(/\s+/)
)

function badgeMedia(name: string) {
  const slug = name.toLowerCase().replace("♀", "f").replace("♂", "m")
  const base = "/estadio/assets/"
  const badge = base + "league/" + slug
  const cry = (stadiumCries.has(name) ? base + "cries/" + slug : badge) + ".mp3"
  return { name, sprite: badge + ".webp", portrait: badge + "-still.webp", cry }
}

function seededOrder(candidates: readonly string[], seed: string) {
  return candidates
    .map((name) => ({
      name,
      key: createHash("sha256")
        .update(seed + ":" + name)
        .digest(),
    }))
    .sort((a, b) => a.key.compare(b.key))
    .map(({ name }) => name)
}

// Keep each old draw in its original slot if it still belongs to this half.
// Fill only vacated slots from the same seed, including survivors from the old tail.
function provisionalHalf(previous: string[], active: string[], seed: string) {
  const slots = seededOrder(previous, seed).slice(0, active.length)
  const eligible = new Set(active)
  const held = new Set(slots)
  const replacements = seededOrder(
    active.filter((name) => !held.has(name)),
    seed
  )
  let next = 0
  return slots.map((name) => (eligible.has(name) ? name : replacements[next++]))
}

function provisionalDeck(seed: string) {
  const oldMiddle = Math.ceil(historicalSpecies.length / 2)
  const middle = Math.ceil(species.length / 2)
  const lower = provisionalHalf(
    historicalSpecies.slice(0, oldMiddle),
    species.slice(0, middle),
    seed
  )
  const upper = provisionalHalf(
    historicalSpecies.slice(oldMiddle),
    species.slice(middle),
    seed
  )
  const lowerFirst = (parseInt(seed.slice(-2), 16) & 1) === 0
  const deck = upper.flatMap((name, i) =>
    lowerFirst ? [lower[i], name] : [name, lower[i]]
  )
  if (lower.length > upper.length) deck.push(lower[lower.length - 1])
  return deck
}

// Existing ranked leagues draw the leader from a band in the original 250 slots.
function championRank(last: number, seed: string) {
  const oldTop = historicalSpecies.length
  const bandSize = Math.ceil((oldTop + 1) / Math.max(2, last + 1))
  const bandStart = oldTop + 1 - bandSize
  const band = [...historicalSpecies.slice(bandStart), "Arceus"]
  const winner = seededOrder(band, seed)[0]
  const rank = activeRank.get(winner)
  const middle = Math.floor(species.length / 2)
  if (rank !== undefined && rank >= middle) return rank

  const runnerUp = last > 0 ? Math.round((oldTop * (last - 1)) / last) : -1
  const start = Math.min(oldTop - 1, Math.max(bandStart, runnerUp + 1))
  const eligible = historicalSpecies
    .slice(start)
    .filter((name) => (activeRank.get(name) ?? -1) >= middle)
  return activeRank.get(seededOrder(eligible, seed)[0])!
}

// The database supplies registration numbers in private standings order.
export function rankingPokemon(
  registrations: readonly number[],
  draw: { seed: string; votingStarted: boolean }
) {
  if (registrations.length === 0) return []
  if (!draw.votingStarted) {
    const deck = provisionalDeck(draw.seed)
    return registrations.map((n) => badgeMedia(deck[(n - 1) % deck.length]))
  }
  const last = Math.min(registrations.length, species.length) - 1
  // Leave one distinct badge available for each remaining position.
  let current = Math.max(last, championRank(last, draw.seed))
  return registrations.map((_, rank) => {
    if (rank > last) return badgeMedia(species[0])
    if (rank > 0) {
      const spaced = Math.round(
        (historicalSpecies.length * (last - rank)) / last
      )
      current = Math.max(last - rank, Math.min(current - 1, rankAtSlot[spaced]))
    }
    return badgeMedia(species[current])
  })
}
