"use client"

import { useEffect, useRef } from "react"
import { getStadiumMotion } from "./motion-preference"
import { pikachuVisitUrl } from "@/lib/stadium-media-selection"
import styles from "./visiting-pikachu.module.css"

const greetingDuration = 3063 // One full pass of the recorded clip, in ms.
const between = (min: number, max: number) => min + Math.random() * (max - min)

// When a section divider is in view, use it as the ground under his feet.
function crossingFloor() {
  const ledges = document.querySelectorAll(
    ".scorebar, #clasificacion, .arena-section, #reglas, footer"
  )
  const heights = Array.from(
    ledges,
    (el) => el.getBoundingClientRect().top
  ).filter((y) => y > innerHeight * 0.55 && y < innerHeight)
  if (!heights.length) return ""
  return (
    innerHeight - heights[Math.floor(Math.random() * heights.length)] + "px"
  )
}

// Pick an open patch along the chosen edge, even after scrolling down the page.
function greetingFloor(sprite: HTMLImageElement, fromRight: boolean) {
  const width = sprite.offsetWidth
  const height = sprite.offsetHeight
  const obstacles = Array.from(
    document.querySelectorAll(
      "h1, h2, h3, p, a, button, summary, .topbar, .scorebar, .season"
    ),
    (el) => el.getBoundingClientRect()
  ).filter(
    (r) =>
      r.width > 0 && (fromRight ? r.right > innerWidth - width : r.left < width)
  )
  const floors = [0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96]
    .map((fraction) => innerHeight * fraction)
    .filter((y) => obstacles.every((r) => r.bottom <= y - height || r.top >= y))
  if (!floors.length) return null
  return innerHeight - floors[Math.floor(Math.random() * floors.length)] + "px"
}

export function VisitingPikachu() {
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const lane = track.current!
    const motion = getStadiumMotion()
    let timer: number
    let crossing: Animation | undefined
    let greetNext = Math.random() < 0.5
    const available = () =>
      !motion.matches &&
      !document.hidden &&
      !document.querySelector("dialog[open]")

    function schedule(first: boolean) {
      if (available()) {
        timer = window.setTimeout(
          appear,
          first ? between(3500, 6500) : between(10000, 22000)
        )
      }
    }

    function appear() {
      if (!available()) return
      lane.dataset.side = Math.random() < 0.5 ? "left" : "right"
      const greet = greetNext
      greetNext = !greet
      function leave(sprite: HTMLElement) {
        if (!lane.contains(sprite)) return
        sprite.remove()
        schedule(false)
      }

      if (greet) {
        const sprite = new Image()
        sprite.alt = ""
        sprite.className = styles.greeting
        sprite.onload = () => {
          if (lane.contains(sprite)) {
            timer = window.setTimeout(() => leave(sprite), greetingDuration)
          }
        }
        sprite.onerror = () => leave(sprite)
        lane.append(sprite)
        let floor = greetingFloor(sprite, lane.dataset.side === "right")
        if (floor === null) {
          lane.dataset.side = lane.dataset.side === "right" ? "left" : "right"
          floor = greetingFloor(sprite, lane.dataset.side === "right")
        }
        if (floor !== null) {
          lane.style.bottom = floor
          sprite.src = pikachuVisitUrl
          return
        }
        sprite.remove()
      }
      lane.style.bottom = crossingFloor()
      // Capture the floor before the runner switches the track to page coordinates.
      const floor = lane.getBoundingClientRect().bottom
      const origin = lane.parentElement!.getBoundingClientRect().top
      lane.style.setProperty("--crossing-floor", `${floor - origin}px`)
      lane.style.removeProperty("bottom")
      const sprite = document.createElement("span")
      sprite.className = `${styles.runner} stadium-pikachu-run`
      lane.append(sprite)
      const speed = sprite.offsetWidth * between(2.6, 3.5)
      crossing = sprite.animate(
        [
          { transform: "translateX(-100%)" },
          { transform: "translateX(100vw)" },
        ],
        {
          duration: ((lane.clientWidth + sprite.offsetWidth) / speed) * 1000,
          fill: "both",
        }
      )
      crossing.onfinish = () => leave(sprite)
    }

    function clear() {
      window.clearTimeout(timer)
      crossing?.cancel()
      lane.replaceChildren()
    }
    function restart() {
      clear()
      schedule(true)
    }
    const listeners = new AbortController()
    const { signal } = listeners
    motion.addEventListener("change", restart, { signal })
    document.addEventListener("visibilitychange", restart, { signal })
    document.addEventListener("stadium:arrive", restart, { signal })
    document.addEventListener("close", restart, { capture: true, signal })
    restart()
    return () => {
      listeners.abort()
      clear()
    }
  }, [])

  return (
    <div className={styles.origin} aria-hidden="true" inert>
      <div className={styles.track} ref={track} />
    </div>
  )
}
