"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { getStadiumMotion, useAnimationsPaused } from "./motion-preference"
import type { CompanionControls } from "./companion-scene"
import { companionCry } from "./companion-cry"
import { MotionPicker } from "./motion-picker"
import styles from "./portfolio-companion.module.css"

type Pokemon = {
  name: string
  sprite: string
  portrait: string
  cry: string
  model: string
}

type BannerProps = {
  pokemon: Pokemon
  habitat: { label: string; image: string }
  intro: string
}

function Companion({
  pokemon,
  habitat,
  intro,
  paused,
}: BannerProps & { paused: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const [controls, setControls] = useState<CompanionControls | null>(null)

  useEffect(() => {
    const layer = host.current
    if (!layer) return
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
        setControls(null)
      },
      { capture: true, signal }
    )
    const motion = getStadiumMotion()
    function startWhenPlaying() {
      if (motion.matches || !layer) return
      motion.removeEventListener("change", startWhenPlaying)
      void import("./companion-scene")
        .then(({ openCompanionScene }) =>
          openCompanionScene(layer, pokemon.model, signal, cry.play, cry.stop)
        )
        .then((scene) => {
          if (!signal.aborted) setControls(scene)
        })
        .catch(() => {
          /* The same species remains visible in the image fallback. */
        })
    }
    motion.addEventListener("change", startWhenPlaying, { signal })
    startWhenPlaying()
    return () => {
      sound.disconnect()
      controller.abort()
    }
  }, [pokemon.model, pokemon.cry])

  return (
    <header className={styles.hero}>
      <div className={`wrap banner-content ${styles.copy}`}>
        <div>
          <p className="kicker">
            <span aria-hidden="true" />
            {pokemon.name} · Tipo {habitat.label}
          </p>
          <h1>Mi porfolio</h1>
          <p className={styles.intro}>{intro}</p>
          <MotionPicker
            name={pokemon.name}
            controls={paused ? null : controls}
          />
        </div>
      </div>
      <div
        className={styles.court}
        style={{ backgroundImage: `url("${habitat.image}")` }}
        role="img"
        aria-label={`${pokemon.name} en su hábitat de tipo ${habitat.label}`}
      >
        {!controls && (
          <div className={styles.fallback}>
            <Image
              src={pokemon.portrait}
              alt=""
              width={256}
              height={256}
              unoptimized
            />
          </div>
        )}
        <div ref={host} className={styles.viewport} aria-hidden="true" />
      </div>
    </header>
  )
}

export function PortfolioCompanion(props: BannerProps) {
  const paused = useAnimationsPaused()
  return <Companion key={props.pokemon.model} {...props} paused={paused} />
}
