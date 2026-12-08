// Default forms from PokéAPI. Values are height in decimetres and weight in hectograms.
// The source revision is recorded in RECURSOS.md.
const biomes = {
  bug: {
    label: "Bicho",
    species: {
      beedrill: [10, 295],
      butterfree: [11, 320],
      caterpie: [3, 29],
      genesect: [15, 825],
      heracross: [15, 540],
      kakuna: [6, 100],
      metapod: [7, 99],
      scizor: [18, 1180],
      scyther: [15, 560],
      volcarona: [16, 460],
      weedle: [3, 32],
      wurmple: [3, 36],
    },
  },
  dark: {
    label: "Siniestro",
    species: {
      absol: [12, 470],
      darkrai: [15, 505],
      houndoom: [14, 350],
      houndour: [6, 108],
      hydreigon: [18, 1600],
      poochyena: [5, 136],
      umbreon: [10, 270],
      zoroark: [16, 811],
      zorua: [7, 125],
    },
  },
  dragon: {
    label: "Dragón",
    species: {
      dragonair: [40, 165],
      dragonite: [22, 2100],
      dratini: [18, 33],
      garchomp: [19, 950],
      gible: [7, 205],
      haxorus: [18, 1055],
      kyurem: [30, 3250],
      latias: [14, 400],
      latios: [20, 600],
      rayquaza: [70, 2065],
      reshiram: [32, 3300],
      zekrom: [29, 3450],
    },
  },
  electric: {
    label: "Eléctrico",
    species: {
      ampharos: [14, 615],
      jolteon: [8, 245],
      luxray: [14, 420],
      magnemite: [3, 60],
      mareep: [6, 78],
      pichu: [3, 20],
      raichu: [8, 300],
      raikou: [19, 1780],
      shinx: [5, 95],
      thundurus: [15, 610],
      voltorb: [5, 104],
      zapdos: [16, 526],
    },
  },
  fairy: {
    label: "Hada",
    species: {
      clefable: [13, 400],
      clefairy: [6, 75],
      cleffa: [3, 30],
      togekiss: [15, 380],
      togepi: [3, 15],
    },
  },
  fighting: {
    label: "Lucha",
    species: {
      lucario: [12, 540],
      machamp: [16, 1300],
      machop: [8, 195],
      mankey: [5, 280],
      riolu: [7, 202],
    },
  },
  fire: {
    label: "Fuego",
    species: {
      arcanine: [19, 1550],
      blaziken: [19, 520],
      charmander: [6, 85],
      charmeleon: [11, 190],
      chimchar: [5, 62],
      cyndaquil: [5, 79],
      emboar: [16, 1500],
      entei: [21, 1980],
      flareon: [9, 250],
      growlithe: [7, 190],
      heatran: [17, 4300],
      "ho-oh": [38, 1990],
      infernape: [12, 550],
      moltres: [20, 600],
      ninetales: [11, 199],
      ponyta: [10, 300],
      tepig: [5, 99],
      torchic: [4, 25],
      typhlosion: [17, 795],
      vulpix: [6, 99],
    },
  },
  flying: {
    label: "Volador",
    species: {
      tornadus: [15, 630],
    },
  },
  ghost: {
    label: "Fantasma",
    species: {
      chandelure: [10, 343],
      gastly: [13, 1],
      giratina: [45, 7500],
      haunter: [16, 1],
      litwick: [3, 31],
    },
  },
  grass: {
    label: "Planta",
    species: {
      bulbasaur: [7, 69],
      chikorita: [9, 64],
      exeggcute: [4, 25],
      gloom: [8, 86],
      grovyle: [9, 216],
      hoppip: [4, 5],
      ivysaur: [10, 130],
      meganium: [18, 1005],
      oddish: [5, 54],
      sceptile: [17, 522],
      seedot: [5, 40],
      serperior: [33, 630],
      snivy: [6, 81],
      torterra: [22, 3100],
      treecko: [5, 50],
      turtwig: [4, 102],
      venusaur: [20, 1000],
      vileplume: [12, 186],
      virizion: [20, 2000],
    },
  },
  ground: {
    label: "Tierra",
    species: {
      cubone: [4, 65],
      diglett: [2, 8],
      donphan: [11, 1200],
      flygon: [20, 820],
      groudon: [35, 9500],
      landorus: [15, 680],
      marowak: [10, 450],
      phanpy: [5, 335],
    },
  },
  ice: {
    label: "Hielo",
    species: {
      articuno: [17, 554],
      swinub: [4, 65],
    },
  },
  normal: {
    label: "Normal",
    species: {
      bidoof: [5, 200],
      blissey: [15, 468],
      chansey: [11, 346],
      ditto: [3, 40],
      doduo: [14, 392],
      eevee: [3, 65],
      hoothoot: [7, 212],
      jigglypuff: [5, 55],
      lillipup: [4, 41],
      meloetta: [6, 65],
      meowth: [4, 42],
      persian: [10, 320],
      pidgeot: [15, 395],
      pidgey: [3, 18],
      porygon: [8, 365],
      rattata: [3, 35],
      regigigas: [37, 4200],
      snorlax: [21, 4600],
      staraptor: [12, 249],
      starly: [3, 20],
      zigzagoon: [4, 175],
    },
  },
  poison: {
    label: "Veneno",
    species: {
      crobat: [18, 750],
      nidoking: [14, 620],
      nidoqueen: [13, 600],
      nidoranf: [4, 70],
      nidoranm: [5, 90],
      zubat: [8, 75],
    },
  },
  psychic: {
    label: "Psíquico",
    species: {
      alakazam: [15, 480],
      azelf: [3, 3],
      celebi: [6, 50],
      cresselia: [15, 856],
      deoxys: [17, 608],
      espeon: [9, 265],
      gallade: [16, 520],
      gardevoir: [16, 484],
      lugia: [52, 2160],
      mesprit: [3, 3],
      mew: [4, 40],
      mewtwo: [20, 1220],
      ralts: [4, 66],
      uxie: [3, 3],
      victini: [4, 40],
    },
  },
  rock: {
    label: "Roca",
    species: {
      aerodactyl: [18, 590],
      geodude: [4, 200],
      golem: [14, 3000],
      kabutops: [13, 405],
      larvitar: [6, 720],
      onix: [88, 2100],
      terrakion: [19, 2600],
      tyranitar: [20, 2020],
    },
  },
  steel: {
    label: "Acero",
    species: {
      cobalion: [21, 2500],
      dialga: [54, 6830],
      jirachi: [3, 11],
      metagross: [16, 5500],
      skarmory: [17, 505],
      steelix: [92, 4000],
    },
  },
  water: {
    label: "Agua",
    species: {
      azumarill: [8, 285],
      blastoise: [16, 855],
      cloyster: [15, 1325],
      empoleon: [17, 845],
      feraligatr: [23, 888],
      gyarados: [65, 2350],
      horsea: [4, 80],
      keldeo: [14, 485],
      kingdra: [18, 1520],
      kyogre: [45, 3520],
      lapras: [25, 2200],
      lotad: [5, 26],
      magikarp: [9, 100],
      marill: [4, 85],
      mudkip: [4, 76],
      oshawott: [5, 59],
      palkia: [42, 3360],
      piplup: [4, 52],
      poliwag: [6, 124],
      psyduck: [8, 196],
      quagsire: [14, 750],
      samurott: [15, 946],
      slowbro: [16, 785],
      slowpoke: [12, 360],
      squirtle: [5, 90],
      starmie: [11, 800],
      staryu: [8, 345],
      suicune: [20, 1870],
      swampert: [15, 819],
      tentacool: [9, 455],
      totodile: [6, 95],
      vaporeon: [10, 290],
      wartortle: [10, 225],
      wooper: [4, 85],
    },
  },
} as const

type PokemonType = keyof typeof biomes
type HabitatSize = "regular" | "large"
type Habitat = {
  type: PokemonType
  label: string
  size: HabitatSize
  image: string
}

// A long swimmer and a compact heavyweight can both fill a large habitat.
function habitatSize(heightDm: number, weightHg: number): HabitatSize {
  return heightDm >= 20 || weightHg >= 2000 ? "large" : "regular"
}

function habitatFor(type: PokemonType, size: HabitatSize): Habitat {
  const suffix = size === "large" ? "-large" : ""
  return {
    type,
    label: biomes[type].label,
    size,
    image: `/estadio/assets/habitats/biomes/${type}${suffix}.webp`,
  }
}

const habitatsBySprite = new Map<string, Habitat>()
const habitatImages = new Set<string>()
for (const type of Object.keys(biomes) as PokemonType[]) {
  const regular = habitatFor(type, "regular")
  const large = habitatFor(type, "large")
  habitatImages.add(regular.image)
  habitatImages.add(large.image)
  for (const [slug, [height, weight]] of Object.entries(biomes[type].species)) {
    habitatsBySprite.set(
      "/estadio/assets/league/" + slug + ".webp",
      habitatSize(height, weight) === "large" ? large : regular
    )
  }
}

const fallback = habitatFor("normal", "regular")

export function isLeaguePokemonSprite(sprite: string) {
  return habitatsBySprite.has(sprite)
}

export function isPokemonHabitatImage(path: string) {
  return habitatImages.has(path)
}

export function pokemonHabitat(sprite: string) {
  return habitatsBySprite.get(sprite) ?? fallback
}
