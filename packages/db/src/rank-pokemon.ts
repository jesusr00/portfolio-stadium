// Stadium encounters and arena mascots, ordered from legendary to common.
const stadiumRoster = `
Mega-Rayquaza Mewtwo Giratina Lugia Ho-Oh Kyogre Groudon Mew Suicune
Zapdos Moltres Articuno Metagross Garchomp Dragonite Tyranitar Aegislash Greninja
Lucario Gengar Charizard Gyarados Blaziken Gardevoir Scizor Swampert Sceptile
Infernape Gallade Snorlax Venusaur Blastoise Serperior Arcanine Flygon Zoroark
Chandelure Alakazam Machamp Lapras Absol Luxray Ninetales Houndoom Ampharos
Umbreon Espeon Sylveon Vaporeon Raichu Pikachu Eevee Psyduck Rattata
`
  .trim()
  .split(/\s+/)

// Remaining National Pokédex species through Kalos. Legendary and mythical
// species come first, followed by descending base stat total and Pokédex number.
const reserveRoster = `
arceus dialga palkia reshiram zekrom xerneas yveltal regigigas kyurem
celebi latias latios jirachi deoxys heatran manaphy darkrai shaymin
victini landorus meloetta genesect zygarde diancie hoopa volcanion raikou
entei regirock regice registeel uxie mesprit azelf cresselia cobalion
terrakion virizion tornadus thundurus keldeo phione slaking salamence hydreigon
goodra archeops florges volcarona togekiss kingdra blissey milotic electivire
magmortar haxorus crobat magnezone rhyperior tangrowth porygon-z vanilluxe noivern
typhlosion delphox gogoat exeggutor feraligatr aggron walrein empoleon mamoswine
chesnaught emboar samurott cloyster jolteon flareon meganium torterra hippowdon
leafeon glaceon probopass dusknoir tyrantrum aurorus starmie klinklang krookodile
tentacruel aerodactyl porygon2 roserade lickilicky yanmega gigalith eelektross cryogonal
avalugg poliwrath steelix weavile gliscor mienshao braviary mandibuzz seismitoad
excadrill pyroar nidoqueen nidoking shuckle honchkrow conkeldurr beartic golduck
rapidash muk scyther pinsir politoed heracross ursaring donphan wailord
claydol bronzong drapion stoutland leavanny barbaracle clawitzer hawlucha carbink
talonflame drifblim simisage simisear simipour zebstrika golem magmar omastar
kabutops cradily armaldo rampardos bastiodon floatzel mismagius carracosta escavalier
accelgor pangoro abomasnow dragalge gourgeist vileplume victreebel slowbro electrode
weezing kangaskhan electabuzz tauros bellossom slowking miltank exploud altaria
toxicroak sigilyph gothitelle reuniclus bisharp bouffalant ferrothorn unfezant scrafty
musharna rhydon mantine huntail gorebyss relicanth staraptor spiritomb scolipede
crustle beheeyem druddigon heatmor durant clefable hypno cofagrigus golurk
ambipom malamar heliolisk octillery ludicolo shiftry glalie lopunny froslass
whimsicott lilligant darmanitan jellicent slurpuff pidgeot skuntank dewgong kingler
manectric cacturne gastrodon sawsbuck hariyama vespiquen garbodor trevenant swanna
galvantula furfrou stunfisk dodrio xatu torkoal grumpig cinccino alomomola
klefki whiscash crawdaunt swalot meowstic magneton forretress skarmory stantler
throh sawk amoonguss aromatisse maractus mr-mime lanturn jumpluff breloom
sharpedo camerupt lunatone solrock tropius lumineon basculin zangoose seviper
ninjask golbat primeape hitmonlee hitmonchan jynx girafarig hitmontop swellow
banette dusclops chimecho masquerain carnivine noctowl purugly sliggoo sandslash
venomoth chansey seaking granbull piloswine cherrim arbok doublade liepard
audino fearow persian seadra qwilfish pelipper vigoroth kecleon rotom
klang wigglytuff tangela misdreavus dedenne quagsire gligar sneasel magcargo
lairon volbeat illumise emolga dugtrio marowak sunflora swoobat wormadam
mothim diggersby dragonair azumarill mightyena linoone castform shelgon metang
watchog zweilous pignite furret dunsparce raticate servine dewott chatot
vivillon ponyta sudowoodo corsola pupitar medicham sealeo bibarel gabite
fraxure braixen ivysaur charmeleon wartortle parasect machoke haunter bayleef
quilava croconaw togetic murkrow wobbuffet grovyle combusken marshtomp plusle
minun grotle monferno prinplup pachirisu gurdurr eelektrik quilladin frogadier
archen kadabra ariados delcatty roselia wailmer butterfree beedrill gloom
porygon beautifly vanillish weepinbell graveler ledian yanma munchlax boldore
gothorita poliwhirl onix lickitung dustox kricketune palpitoad fletchinder sableye
mawile swadloon farfetchd nosepass floette herdier duosion lampent vullaby
litleo nidorina nidorino flaaffy magby luxio tyrunt amaura aipom
elekid loudred spinda whirlipede larvesta tranquill omanyte kabuto lileep
anorith tirtouga espurr krokorok growlithe cranidos shieldon buneary mienfoo
rufflet skiddo pidgeotto drifloon scraggy pancham rhyhorn clamperl mantyke
spritzee swirlix koffing staryu skiploom lombre nuzleaf vibrava staravia
pawniard unown tentacool cacnea deerling frillish elgyem pumpkaboo snover
voltorb chinchou teddiursa delibird houndour phanpy aron spoink luvdisc
buizel hippopotas skorupi finneon zorua clauncher stunky trubbish drowzee
drilbur magnemite seel grimer krabby exeggcute shellos dwebble honedge
clefairy woobat oddish cubone goldeen natu axew skrelp joltik
bulbasaur chikorita turtwig pansage pansear panpour slowpoke darumaka karrablast
squirtle totodile piplup froakie chespin abra doduo gastly treecko
torchic mudkip swablu glameow mime-jr sewaddle charmander cyndaquil chimchar
phantump corphish snivy tepig oshawott fennekin binacle venonat mankey
machop shellder smoochum carvanha numel timburr ducklett vanillite ferroseed
cubchoo shelmet bergmite yamask golett flabebe gulpin sandshrew poliwag
bellsprout geodude dratini snubbull remoraid larvitar baltoy snorunt bagon
beldum bronzor gible croagunk minccino klink deino goomy vulpix
horsea shroomish electrike shuppet duskull blitzle tympole foongus munna
sandile meowth pineco trapinch spheal bonsly gothita solosis helioptile
ekans ditto barboach inkay paras chingling riolu purrloin mareep
slakoth meditite budew roggenrola cottonee petilil kirlia fletchling nidoran-f
cherubi lillipup tynamo litwick nidoran-m jigglypuff taillow wingull surskit
nincada diglett ledyba pidove shinx spearow hoothoot skitty wynaut
venipede patrat pidgey spinarak marill hoppip slugma swinub smeargle
bidoof zubat togepi starly noibat combee zigzagoon whismur makuhita
bunnelby shedinja burmy poochyena lotad seedot happiny cleffa sentret
spewpa igglybuff wooper tyrogue metapod kakuna pichu silcoon cascoon
magikarp feebas scatterbug ralts caterpie weedle wurmple kricketot azurill
sunkern
`
  .trim()
  .split(/\s+/)

const specialNames: Record<string, [string, string]> = {
  "nidoran-f": ["Nidoran♀", "nidoranf"],
  "nidoran-m": ["Nidoran♂", "nidoranm"],
  "mr-mime": ["Mr. Mime", "mrmime"],
  "mime-jr": ["Mime Jr.", "mimejr"],
  "porygon-z": ["Porygon-Z", "porygonz"],
  farfetchd: ["Farfetch’d", "farfetchd"],
  flabebe: ["Flabébé", "flabebe"],
}

function sample<T>(items: T[], count: number): T[] {
  if (count < 2) return items.slice(0, count)
  return Array.from(
    { length: count },
    (_, i) => items[Math.round((i * (items.length - 1)) / (count - 1))]
  )
}

function localPokemon(key: string) {
  const slug = key.toLowerCase()
  const base = "/estadio/assets/"
  const mascot = ["Pikachu", "Gengar", "Charizard"].includes(key)
  return {
    name: key === "Mega-Rayquaza" ? "Mega Rayquaza" : key,
    sprite: base + (mascot ? "animated/" : "encounters/") + slug + ".gif",
    portrait: base + (mascot ? slug : "ranks/" + slug) + ".webp",
    cry: base + "cries/" + slug + ".mp3",
  }
}

function reservePokemon(key: string) {
  const [name, slug] = specialNames[key] ?? [
    key[0].toUpperCase() + key.slice(1),
    key,
  ]
  const host = "https://play.pokemonshowdown.com/"
  return {
    name,
    sprite: host + "sprites/ani/" + slug + ".gif",
    portrait: host + "sprites/dex/" + slug + ".png",
    cry: host + "audio/cries/" + slug + ".mp3",
  }
}

const starTiers = [
  {
    minimumStars: 30,
    stadium: stadiumRoster.slice(0, 12),
    reserves: reserveRoster.slice(0, 42),
  },
  {
    minimumStars: 15,
    stadium: stadiumRoster.slice(12, 36),
    reserves: reserveRoster.slice(42, 212),
  },
  {
    minimumStars: 6,
    stadium: stadiumRoster.slice(36, 50),
    reserves: reserveRoster.slice(212, 519),
  },
  {
    minimumStars: 1,
    stadium: stadiumRoster.slice(50, 52),
    reserves: reserveRoster.slice(519, 623),
  },
  {
    minimumStars: 0,
    stadium: stadiumRoster.slice(52),
    reserves: reserveRoster.slice(623),
  },
]

export function rankingPokemon(starsByRank: readonly number[]) {
  const assignmentLimit = Math.min(
    starsByRank.length,
    stadiumRoster.length + reserveRoster.length
  )
  let end = 0
  const assigned = starTiers.flatMap(({ minimumStars, stadium, reserves }) => {
    const start = end
    while (end < assignmentLimit && starsByRank[end] >= minimumStars) end++
    const count = end - start
    const local = sample(stadium, Math.min(count, stadium.length))
    const reserve = sample(
      reserves,
      Math.min(count - local.length, reserves.length)
    )
    const eligible = [
      ...local.map(localPokemon),
      ...reserve.map(reservePokemon),
    ]

    // Reuse species in a crowded tier to keep the star requirement intact.
    return Array.from(
      { length: count },
      (_, i) => eligible[i % eligible.length]
    )
  })
  return Array.from(
    { length: starsByRank.length },
    (_, i) => assigned[i] ?? null
  )
}
