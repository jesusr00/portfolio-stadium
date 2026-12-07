"use client"

import Image from "next/image"
import { useEffect, useId, useRef, useState } from "react"
import { getStadiumMotion, useAnimationsPaused } from "./motion-preference"
import { companionCry } from "./companion-cry"
import styles from "./portfolio-companion.module.css"

type Pokemon = {
  name: string
  sprite: string
  portrait: string
  cry: string
  model: string
}

function Companion({ pokemon, paused }: { pokemon: Pokemon; paused: boolean }) {
  const title = useId()
  const host = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const layer = host.current
    if (!layer || paused || getStadiumMotion().matches) return
    const controller = new AbortController()
    const { signal } = controller
    const toggle = document.getElementById("music-toggle")
    const soundEnabled = () =>
      toggle?.getAttribute("aria-pressed") === "true" &&
      !getStadiumMotion().matches
    const cry = companionCry(pokemon.cry, signal, soundEnabled)
    const sound = new MutationObserver(() => {
      if (!soundEnabled()) cry.stop()
    })
    if (toggle)
      sound.observe(toggle, {
        attributes: true,
        attributeFilter: ["aria-pressed"],
      })
    layer.addEventListener(
      "webglcontextlost",
      () => {
        controller.abort()
        setReady(false)
      },
      { capture: true, signal }
    )
    void import("./companion-scene")
      .then(({ openCompanionScene }) =>
        openCompanionScene(layer, pokemon.model, signal, cry.play, cry.stop)
      )
      .then(() => {
        if (!signal.aborted) setReady(true)
      })
      .catch(() => {
        /* The same species remains visible in the image fallback. */
      })
    return () => {
      sound.disconnect()
      controller.abort()
    }
  }, [paused, pokemon.model, pokemon.cry])

  return (
    <section className={styles.companion} aria-labelledby={title}>
      <header className={styles.heading}>
        <p className="kicker">
          <span aria-hidden="true" />
          MI COMPAÑERO
        </p>
        <h2 id={title}>{pokemon.name}</h2>
      </header>
      <div
        className={styles.court}
        role="img"
        aria-label={pokemon.name + " en el campo de entrenamiento"}
      >
        {!ready && (
          <picture className={styles.fallback}>
            <source
              media={paused ? "all" : "(prefers-reduced-motion: reduce)"}
              srcSet={pokemon.portrait}
            />
            <Image
              src={pokemon.sprite}
              alt=""
              width={256}
              height={256}
              unoptimized
            />
          </picture>
        )}
        {!paused && (
          <div ref={host} className={styles.viewport} aria-hidden="true" />
        )}
      </div>
    </section>
  )
}

export function PortfolioCompanion({ pokemon }: { pokemon: Pokemon | null }) {
  const paused = useAnimationsPaused()
  return pokemon ? (
    <Companion key={pokemon.model + paused} pokemon={pokemon} paused={paused} />
  ) : null
}
