import { createHash } from "node:crypto"

// Private league order, from the weakest species to the strongest.
const species = `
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
    .map((name, index) => ({
      name,
      index,
      key: createHash("sha256")
        .update(seed + ":" + name)
        .digest(),
    }))
    .sort((a, b) => a.key.compare(b.key))
}

// Pair the two shuffled halves, then append the one unpaired species.
// The league's permanent seed keeps each slot stable as the field grows.
function provisionalDeck(seed: string) {
  const candidates = species
  const middle = Math.ceil(candidates.length / 2)
  const shuffled = seededOrder(candidates, seed)
  const lower = shuffled.filter(({ index }) => index < middle)
  const upper = shuffled.filter(({ index }) => index >= middle)
  const lowerFirst = (parseInt(seed.slice(-2), 16) & 1) === 0
  const deck: string[] = []
  for (let i = 0; i < upper.length; i++) {
    if (lowerFirst) deck.push(lower[i].name, upper[i].name)
    else deck.push(upper[i].name, lower[i].name)
  }
  deck.push(lower[lower.length - 1].name)
  return deck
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
  // Keep the old 250-slot spacing and draw keys for leagues already under way.
  // The retired slot can influence a historical draw but never supplies a badge.
  const oldTop = species.length
  const strongest = oldTop - 1
  const last = Math.min(registrations.length - 1, oldTop)
  const bandSize = Math.ceil((oldTop + 1) / Math.max(2, last + 1))
  const bandStart = oldTop + 1 - bandSize
  const historicalBand = [...species.slice(bandStart), "Arceus"]
  let champion = bandStart + seededOrder(historicalBand, draw.seed)[0].index
  if (champion === oldTop) {
    // Choose above the previous runner-up where possible so other entrants keep their badges.
    const runnerUp = last > 0 ? Math.round((oldTop * (last - 1)) / last) : -1
    const start = Math.min(strongest, Math.max(bandStart, runnerUp + 1))
    champion = start + seededOrder(species.slice(start), draw.seed)[0].index
  }
  return registrations.map((_, rank) => {
    if (rank === 0) return badgeMedia(species[champion])
    const spaced = Math.round((oldTop * (last - rank)) / last)
    // Keep existing lower slots wherever possible, leaving room for every rank.
    const index = Math.max(0, Math.min(spaced, champion - rank))
    return badgeMedia(species[index])
  })
}
