"use client"

import Image from "next/image"
import type { ReactNode } from "react"
import { useAnimationsPaused } from "./motion-preference"

const themes = {
  electric: { pokemon: "Pikachu", label: "Arena Voltio" },
  fire: { pokemon: "Charizard", label: "Arena Ignis" },
  shadow: { pokemon: "Gengar", label: "Arena Umbría" },
}

type BannerProps = {
  theme: keyof typeof themes
  title: string
  intro: string
}

export function ArenaPage({
  children,
  ...banner
}: BannerProps & { children: ReactNode }) {
  return (
    <div className={"league-page " + banner.theme}>
      <ArenaBanner {...banner} />
      <div className="wrap page-content">{children}</div>
    </div>
  )
}

export function ArenaBanner({ theme, title, intro }: BannerProps) {
  const paused = useAnimationsPaused()
  const { pokemon, label } = themes[theme]
  const sprite = "/estadio/assets/animated/" + pokemon.toLowerCase()
  return (
    <div className="page-banner">
      <div className="wrap banner-content">
        <div>
          <p className="kicker">
            <span />
            {label}
          </p>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <div className="habitat-pokemon">
          <picture>
            <source
              media={paused ? "all" : "(prefers-reduced-motion: reduce)"}
              srcSet={"/estadio/assets/" + pokemon.toLowerCase() + ".webp"}
            />
            <Image
              src={sprite + ".webp"}
              width={384}
              height={384}
              alt={pokemon}
              unoptimized
              loading="eager"
            />
          </picture>
        </div>
      </div>
    </div>
  )
}
