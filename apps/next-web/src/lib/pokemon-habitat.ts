// Primary type of each default form in the league. Source revision and joins: RECURSOS.md.
const biomes = {
  bug: {
    label: "Bicho",
    species: `
      beedrill butterfree caterpie genesect heracross kakuna metapod scizor
      scyther volcarona weedle wurmple
    `,
  },
  dark: {
    label: "Siniestro",
    species: `
      absol darkrai houndoom houndour hydreigon mightyena poochyena umbreon
      zoroark zorua
    `,
  },
  dragon: {
    label: "Dragón",
    species: `
      dragonair dragonite dratini gabite garchomp gible haxorus kyurem latias
      latios rayquaza reshiram zekrom
    `,
  },
  electric: {
    label: "Eléctrico",
    species: `
      ampharos electabuzz electrode flaaffy jolteon luxio luxray magnemite
      magneton mareep pichu raichu raikou shinx thundurus voltorb zapdos
    `,
  },
  fairy: {
    label: "Hada",
    species: "clefable clefairy cleffa togekiss togepi togetic",
  },
  fighting: {
    label: "Lucha",
    species: "lucario machamp machoke machop mankey primeape riolu",
  },
  fire: {
    label: "Fuego",
    species: `
      arcanine blaziken charmander charmeleon chimchar combusken cyndaquil
      emboar entei flareon growlithe heatran ho-oh infernape magmar moltres
      monferno ninetales pignite ponyta quilava tepig torchic typhlosion
      vulpix
    `,
  },
  flying: {
    label: "Volador",
    species: "tornadus",
  },
  ghost: {
    label: "Fantasma",
    species: "chandelure gastly giratina haunter litwick",
  },
  grass: {
    label: "Planta",
    species: `
      bayleef bulbasaur chikorita exeggcute exeggutor gloom grotle grovyle
      hoppip ivysaur jumpluff meganium nuzleaf oddish sceptile seedot
      serperior servine skiploom snivy torterra treecko turtwig venusaur
      vileplume virizion
    `,
  },
  ground: {
    label: "Tierra",
    species: `
      cubone diglett donphan flygon groudon landorus marowak phanpy
    `,
  },
  ice: {
    label: "Hielo",
    species: "articuno piloswine swinub",
  },
  normal: {
    label: "Normal",
    species: `
      bidoof blissey chansey ditto dodrio doduo eevee hoothoot jigglypuff
      lillipup linoone meloetta meowth noctowl persian pidgeot pidgeotto
      pidgey porygon raticate rattata regigigas snorlax staraptor staravia
      starly tauros ursaring wigglytuff zigzagoon
    `,
  },
  poison: {
    label: "Veneno",
    species: "crobat golbat nidoking nidoqueen nidoranf nidoranm zubat",
  },
  psychic: {
    label: "Psíquico",
    species: `
      alakazam azelf celebi cresselia deoxys espeon gallade gardevoir kadabra
      kirlia lugia mesprit mew mewtwo ralts uxie victini
    `,
  },
  rock: {
    label: "Roca",
    species: `
      aerodactyl geodude golem graveler kabutops larvitar onix pupitar
      terrakion tyranitar
    `,
  },
  steel: {
    label: "Acero",
    species: "cobalion dialga jirachi metagross skarmory steelix",
  },
  water: {
    label: "Agua",
    species: `
      azumarill blastoise cloyster croconaw dewott empoleon feraligatr golduck
      gyarados horsea keldeo kingdra kyogre lapras lombre lotad magikarp
      marill marshtomp mudkip oshawott palkia pelipper piplup poliwag
      poliwhirl poliwrath prinplup psyduck quagsire samurott seadra slowbro
      slowpoke squirtle starmie staryu suicune swampert tentacool tentacruel
      totodile vaporeon wartortle wingull wooper
    `,
  },
} as const

type PokemonType = keyof typeof biomes
const typeBySprite = new Map<string, PokemonType>()
const habitatImages = new Set<string>()

function habitatImage(type: PokemonType) {
  return "/estadio/assets/habitats/biomes/" + type + ".webp"
}

for (const type of Object.keys(biomes) as PokemonType[]) {
  habitatImages.add(habitatImage(type))
  for (const slug of biomes[type].species.trim().split(/\s+/)) {
    typeBySprite.set("/estadio/assets/league/" + slug + ".webp", type)
  }
}

export function isLeaguePokemonSprite(sprite: string) {
  return typeBySprite.has(sprite)
}

export function isPokemonHabitatImage(path: string) {
  return habitatImages.has(path)
}

export function pokemonHabitat(sprite: string) {
  const type = typeBySprite.get(sprite) ?? "normal"
  return { type, label: biomes[type].label, image: habitatImage(type) }
}
