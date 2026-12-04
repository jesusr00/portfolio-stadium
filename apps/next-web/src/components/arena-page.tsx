"use client"

import Image from "next/image"
import { useState, type ReactNode } from "react"

const themes = {
  electric: { pokemon: "Pikachu", label: "Arena Voltio" },
  fire: { pokemon: "Charizard", label: "Arena Ignis" },
  shadow: { pokemon: "Gengar", label: "Arena Umbría" },
}

export function ArenaPage({
  theme,
  title,
  intro,
  children,
}: {
  theme: keyof typeof themes
  title: string
  intro: string
  children: ReactNode
}) {
  const [paused, setPaused] = useState(false)
  const { pokemon, label } = themes[theme]
  const sprite = "/estadio/assets/animated/" + pokemon.toLowerCase()
  return (
    <div className={"league-page " + theme}>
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
              <source type="image/webp" srcSet={sprite + ".webp"} />
              <Image
                src={sprite + ".gif"}
                width={384}
                height={384}
                alt={pokemon}
                unoptimized
                loading="eager"
              />
            </picture>
          </div>
          <button
            className="banner-motion"
            type="button"
            aria-label={`${paused ? "Reanudar" : "Pausar"} la animación de ${pokemon}`}
            title={`${paused ? "Reanudar" : "Pausar"} la animación de ${pokemon}`}
            onClick={() => setPaused(!paused)}
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d={paused ? "M8 4v16l12-8z" : "M6 4h4v16H6zm8 0h4v16h-4z"}
              />
            </svg>
          </button>
        </div>
      </div>
      <div className="wrap page-content">{children}</div>
    </div>
  )
}
