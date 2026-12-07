"use client"

import type { Standings } from "@workspace/db/league"
import { companionModelUrl } from "@/lib/stadium-media-selection"
import { ArenaBanner } from "./arena-page"
import { pokemonHabitat, isLeaguePokemonSprite } from "@/lib/pokemon-habitat"
import { PortfolioCompanion } from "./portfolio-companion"
import { useAssignedPokemon } from "./stadium-portfolios"

export function MyPortfolioCompanion({
  ownerId,
  initial,
  closed,
}: {
  ownerId: string
  closed: boolean
  initial: Standings["entries"][number]["media"] | null
}) {
  const pokemon = useAssignedPokemon(ownerId, initial)
  if (!pokemon || !isLeaguePokemonSprite(pokemon.sprite)) {
    const intro = closed
      ? "Consulta tu inscripción y el feedback que recibiste."
      : "Inscribe tu porfolio y descubre qué Pokémon te acompaña."
    return <ArenaBanner theme="electric" title="Mi porfolio" intro={intro} />
  }
  return (
    <PortfolioCompanion
      key={pokemon.sprite}
      pokemon={{ ...pokemon, model: companionModelUrl(pokemon.sprite) }}
      habitat={pokemonHabitat(pokemon.sprite)}
    />
  )
}
