"use client"

import { useSyncExternalStore } from "react"
import { PlaybackTooltip } from "./playback-tooltip"

interface StadiumMotion extends EventTarget {
  readonly matches: boolean
  readonly systemReduced: boolean
  setPaused(paused: boolean): void
}

declare global {
  interface Window {
    stadiumMotion?: StadiumMotion
  }
}

export function getStadiumMotion() {
  return (
    window.stadiumMotion ??
    window.matchMedia("(prefers-reduced-motion: reduce)")
  )
}

function subscribe(notify: () => void) {
  const motion = getStadiumMotion()
  motion.addEventListener("change", notify)
  return () => motion.removeEventListener("change", notify)
}

function getPreference() {
  const motion = getStadiumMotion()
  if ("systemReduced" in motion && motion.systemReduced) return "reduced"
  return motion.matches ? "paused" : "playing"
}

const initialPreference = () => "playing" as const

function useMotionPreference() {
  return useSyncExternalStore(subscribe, getPreference, initialPreference)
}

export function useAnimationsPaused() {
  return useMotionPreference() !== "playing"
}

export function AnimationToggle() {
  const preference = useMotionPreference()
  const playing = preference === "playing"
  const label =
    preference === "reduced"
      ? "Movimiento reducido del dispositivo"
      : playing
        ? "Silenciar animaciones"
        : "Reanudar animaciones"
  return (
    <PlaybackTooltip id="animation-help" label={label}>
      <button
        className="animation-toggle"
        type="button"
        aria-label="Animaciones del estadio"
        aria-pressed={playing}
        aria-describedby="animation-help"
        aria-disabled={preference === "reduced" || undefined}
        onClick={() => {
          if (preference !== "reduced") window.stadiumMotion?.setPaused(playing)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d={playing ? "M6 4h4v16H6zm8 0h4v16h-4z" : "M8 4v16l12-8z"} />
        </svg>
      </button>
    </PlaybackTooltip>
  )
}
