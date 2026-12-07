type Files = Record<string, [number, string]>

const root = "/estadio/assets/"
const shared = new Set(
  [
    "aficion.json",
    "vendor/three.min.js",
    "arena.webp",
    "icon.svg",
    "balls/poke-ball.webp",
    "balls/ultra-ball.webp",
    "balls/master-ball.webp",
    "habitats/electric.webp",
    "habitats/fire.webp",
    "habitats/shadow.webp",
    "pikachu.webp",
    "charizard.webp",
    "gengar.webp",
    "animated/pikachu.webp",
    "animated/charizard.webp",
    "animated/gengar.webp",
    "fonts/body.woff2",
    "fonts/body-bold.woff2",
    "fonts/display.woff2",
    "fonts/mono.woff2",
    "music/boss-battle-theme.m4a",
    "music/pasillo-del-estadio.mp3",
    "music/grada-del-estadio.mp3",
  ].map((name) => root + name)
)

const poster = root + "coliseo-3d.webp"
const verticalPoster = root + "coliseo-3d-vertical.webp"
const leagueMedia = /^\/estadio\/assets\/(league|cries|ranks)\//

export function isStadiumMedia(path: string) {
  return (
    shared.has(path) ||
    path === poster ||
    path === verticalPoster ||
    leagueMedia.test(path)
  )
}

export function selectStadiumMedia(
  files: Files,
  assigned: readonly string[],
  vertical: boolean
): Files {
  const background = vertical ? verticalPoster : poster
  const selected: Files = Object.fromEntries(
    Object.entries(files).filter(
      ([path]) => shared.has(path) || path === background
    )
  )
  for (const path of assigned) {
    if (!leagueMedia.test(path) || !Object.hasOwn(files, path))
      throw new Error("Assigned media missing from manifest: " + path)
    selected[path] = files[path]
  }
  return selected
}
