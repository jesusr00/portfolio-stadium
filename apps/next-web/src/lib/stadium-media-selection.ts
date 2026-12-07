type Files = Record<string, [number, string]>

// All rooms share the arena, covers and audio. Pokémon collections are opt-in.
const pokemonLibrary = /^\/estadio\/assets\/(league|encounters|cries|ranks)\//

export function selectStadiumMedia(
  files: Files,
  assigned: readonly string[]
): Files {
  const wanted = new Set(assigned)
  for (const path of wanted) {
    if (!Object.hasOwn(files, path))
      throw new Error("Assigned media missing from manifest: " + path)
  }
  return Object.fromEntries(
    Object.entries(files).filter(
      ([path]) => !pokemonLibrary.test(path) || wanted.has(path)
    )
  )
}
