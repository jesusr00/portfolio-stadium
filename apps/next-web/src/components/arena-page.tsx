import Image from "next/image"
import type { ReactNode } from "react"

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
                media="(prefers-reduced-motion: reduce)"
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
        </div>
      </div>
      <div className="wrap page-content">{children}</div>
    </div>
  )
}

export function LoginPrompt({ children }: { children: ReactNode }) {
  return (
    <section className="league-panel">
      <h2>Entra en la liga</h2>
      <p>{children}</p>
    </section>
  )
}
