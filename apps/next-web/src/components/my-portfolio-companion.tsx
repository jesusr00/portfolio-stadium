"use client"

import type { Standings } from "@workspace/db/league"
import { companionModelUrl } from "@/lib/stadium-media-selection"
import { PortfolioCompanion } from "./portfolio-companion"
import { useAssignedPokemon } from "./stadium-portfolios"

export function MyPortfolioCompanion({
  ownerId,
  initial,
}: {
  ownerId: string
  initial: Standings["entries"][number]["media"] | null
}) {
  const pokemon = useAssignedPokemon(ownerId, initial)
  return (
    <PortfolioCompanion
      pokemon={
        pokemon && { ...pokemon, model: companionModelUrl(pokemon.sprite) }
      }
    />
  )
}
