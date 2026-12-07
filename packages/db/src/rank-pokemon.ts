// The species lists form one private league order, from Pidgey to Arceus.
const starTiers = [
  {
    // 1–25
    minimumStars: 0,
    species: `
      Pidgey Rattata Caterpie Weedle Magikarp Wurmple Bidoof Zigzagoon
      Lillipup Poochyena Starly Hoothoot Hoppip Metapod Kakuna Oddish Zubat
      Diglett Exeggcute Poliwag Wooper Seedot Lotad Pichu Togepi
    `
      .trim()
      .split(/\s+/),
  },
  {
    // 26–100
    minimumStars: 1,
    species: `
      Cleffa Jigglypuff Marill Nidoran♀ Nidoran♂ Doduo Meowth Psyduck Slowpoke
      Geodude Mankey Machop Voltorb Magnemite Gastly Tentacool Horsea Staryu
      Shinx Mareep Swinub Phanpy Ralts Eevee Bulbasaur Chikorita Treecko
      Turtwig Snivy Charmander Cyndaquil Torchic Chimchar Tepig Squirtle
      Totodile Mudkip Piplup Oshawott Vulpix Growlithe Houndour Ponyta Cubone
      Litwick Riolu Zorua Onix Dratini Gible Larvitar Staravia Pidgeotto
      Raticate Linoone Mightyena Noctowl Skiploom Gloom Luxio Flaaffy Clefairy
      Nuzleaf Wingull Lombre Kirlia Butterfree Beedrill Golbat Persian
      Quagsire Graveler Machoke Porygon Kadabra
    `
      .trim()
      .split(/\s+/),
  },
  {
    // 101–185
    minimumStars: 6,
    species: `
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
    `
      .trim()
      .split(/\s+/),
  },
  {
    // 186–208
    minimumStars: 15,
    species: `
      Meganium Typhlosion Feraligatr Venusaur Blastoise Kabutops Sceptile
      Blaziken Swampert Torterra Empoleon Infernape Serperior Emboar Samurott
      Volcarona Haxorus Aerodactyl Dragonite Tyranitar Metagross Hydreigon
      Garchomp
    `
      .trim()
      .split(/\s+/),
  },
  {
    // 209–250
    minimumStars: 30,
    species: `
      Articuno Zapdos Moltres Raikou Entei Suicune Cobalion Virizion Terrakion
      Uxie Mesprit Azelf Tornadus Thundurus Landorus Keldeo Meloetta Victini
      Genesect Latias Latios Celebi Jirachi Mew Deoxys Heatran Cresselia Lugia
      Ho-Oh Darkrai Regigigas Groudon Kyogre Reshiram Zekrom Kyurem Mewtwo
      Rayquaza Palkia Dialga Giratina Arceus
    `
      .trim()
      .split(/\s+/),
  },
]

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

// The query supplies descending scores and a stable order for tied portfolios.
export function rankingPokemon(starsByRank: readonly number[]) {
  let nextRow = 0
  return [...starTiers].reverse().flatMap(({ minimumStars, species }) => {
    const firstRow = nextRow
    while (
      nextRow < starsByRank.length &&
      starsByRank[nextRow] >= minimumStars
    ) {
      nextRow++
    }
    const count = nextRow - firstRow
    // New entries start at Pidgey. Earned tiers award their strongest badge first.
    const highest =
      minimumStars === 0
        ? Math.min(count, species.length) - 1
        : species.length - 1
    return Array.from({ length: count }, (_, offset) =>
      badgeMedia(species[Math.max(0, highest - offset)])
    )
  })
}
