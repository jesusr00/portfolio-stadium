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
  const intro = closed
    ? "Consulta tu inscripción y el feedback que recibiste."
    : pokemon
      ? "Edita tu porfolio, evalúa los de tus compañeros y consulta tu feedback."
      : "Inscribe tu porfolio y descubre qué Pokémon te acompaña."
  if (!pokemon || !isLeaguePokemonSprite(pokemon.sprite))
    return <ArenaBanner theme="electric" title="Mi porfolio" intro={intro} />
  return (
    <PortfolioCompanion
      pokemon={{ ...pokemon, model: companionModelUrl(pokemon.sprite) }}
      habitat={pokemonHabitat(pokemon.sprite)}
      intro={intro}
    />
  )
}
