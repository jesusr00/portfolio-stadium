"use client"

import Image from "next/image"
import Script from "next/script"
import { usePathname } from "next/navigation"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { preload } from "react-dom"
import { getStadiumMotion } from "@/components/motion-preference"
import { StadiumLoader } from "./stadium-loader"
import { useStadiumMedia } from "./stadium-media"
import { createTunnelCamera, walkZ } from "./tunnel-camera"

const stepsUrl = "/estadio/assets/music/pasillo-del-estadio.mp3"
const crowdUrl = "/estadio/assets/music/grada-del-estadio.mp3"
const rooms = new Set(["/my-portfolio", "/vote", "/feedback"])
const openingTimeout = 30000

type EntranceProps = {
  media: ReturnType<typeof useStadiumMedia>
  onEnter: () => void
}

function useOpeningLoader(ready: boolean) {
  const [finished, setFinished] = useState(false)
  // The opening belongs to the visit. A new live assignment can warm in the background.
  if (ready && !finished) setFinished(true)
  useEffect(() => {
    if (finished) return
    const end = window.setTimeout(() => setFinished(true), openingTimeout)
    return () => clearTimeout(end)
  }, [finished])
  return finished
}

function RoomLoader({ media, onEnter }: EntranceProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const finished = useOpeningLoader(media.ready)
  useLayoutEffect(() => {
    const element = dialog.current!
    if (element.open) element.close()
    element.showModal()
    return () => element.close()
  }, [])
  useEffect(() => {
    if (finished) onEnter()
  }, [finished, onEnter])
  return (
    <dialog
      open
      ref={dialog}
      className="stadium-entrance"
      aria-labelledby="stadium-loading-title"
      onCancel={(event) => event.preventDefault()}
    >
      <StadiumLoader
        progress={media.percent}
        status={
          media.failed
            ? "La descarga quedó incompleta."
            : "Preparando los recursos de la liga…"
        }
        retry={media.failed}
      />
    </dialog>
  )
}

export function StadiumEntrance({ trainerId }: { trainerId?: string }) {
  const media = useStadiumMedia(trainerId)
  const pathname = usePathname()
  // The layout survives navigation. Only the initial page owns a loading screen.
  const [firstPath] = useState(pathname)
  const [pending, setPending] = useState(true)
  if (pending && pathname !== firstPath) setPending(false)
  return (
    <>
      {pending &&
        pathname === firstPath &&
        (firstPath === "/" ? (
          <Tunnel media={media} onEnter={() => setPending(false)} />
        ) : (
          rooms.has(firstPath) && (
            <RoomLoader media={media} onEnter={() => setPending(false)} />
          )
        ))}
      <audio id="entrance-ambience" src={crowdUrl} preload="none" loop />
    </>
  )
}

// The recorded heel strikes and the camera share the same cadence.
const firstStep = 190
const stride = 530
const stepLength = 0.62 // metres per footfall
const glareStartsAt = firstStep + 2 * stride + 65
const fullWhiteAt = 6200 // milliseconds from entering the coliseum
const whiteHold = 100
const recoveryDuration = 1100
const quickFadeDuration = 180
type EntranceMode = "walk" | "fade"
const entranceModeKey = "portfolio-stadium:entrance"

function savedEntranceMode(): EntranceMode {
  try {
    return localStorage.getItem(entranceModeKey) === "fade" ? "fade" : "walk"
  } catch {
    return "walk"
  }
}

function subscribeToEntranceMode(notify: () => void) {
  window.addEventListener("storage", notify)
  return () => window.removeEventListener("storage", notify)
}

function returnToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" })
}

function Tunnel({ media, onEnter }: EntranceProps) {
  preload("/estadio/assets/vendor/three.min.js", { as: "script" })
  const entranceMode = useSyncExternalStore<EntranceMode>(
    subscribeToEntranceMode,
    savedEntranceMode,
    () => "walk"
  )
  const dialog = useRef<HTMLDialogElement>(null)
  const [engineReady, setEngineReady] = useState(false)
  const [models, setModels] = useState<unknown[] | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const fallbackFilm = useRef<HTMLVideoElement>(null)
  const frame = useRef(0)
  const fade = useRef<Animation | null>(null)
  const camera = useRef<ReturnType<typeof createTunnelCamera>>(null)
  const entering = useRef(false)
  const [usingFallback, setUsingFallback] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [posterReady, setPosterReady] = useState(false)
  const [posterFailed, setPosterFailed] = useState(false)
  const sceneReady = cameraReady || (usingFallback && posterReady)
  const ready = media.ready && sceneReady
  const failed = media.failed || (posterFailed && !sceneReady)
  const finished = useOpeningLoader(ready)
  const milestones = [
    [engineReady || usingFallback, "Encendiendo las luces…"],
    [models || usingFallback, "Preparando las gradas…"],
    [sceneReady, "Abriendo el túnel…"],
    [media.ready, "Preparando los recursos de la liga…"],
  ] as const
  const status = failed
    ? "La descarga quedó incompleta."
    : (milestones.find(([done]) => !done)?.[1] ?? "Estadio preparado")

  useEffect(() => {
    if (!finished) return
    const element = dialog.current!
    const invitation = element.querySelector<HTMLElement>(".entry-invitation")!
    let active = true
    void Promise.allSettled(
      invitation.getAnimations().map((a) => a.finished)
    ).then(() => {
      if (active && element.open && !entering.current)
        invitation.querySelector("button")?.focus({ preventScroll: true })
    })
    return () => {
      active = false
    }
  }, [finished])

  useEffect(() => {
    if (!usingFallback) return
    const motion = getStadiumMotion()
    const film = fallbackFilm.current!
    function sync() {
      if (motion.matches) {
        film.pause()
        return
      }
      if (!film.getAttribute("src"))
        film.src = "/estadio/assets/grada-nocturna.mp4"
      void film.play().catch(() => {
        /* The poster also follows the camera. */
      })
    }
    sync()
    motion.addEventListener("change", sync)
    return () => {
      motion.removeEventListener("change", sync)
      film.pause()
    }
  }, [usingFallback])

  useEffect(() => {
    const request = new AbortController()
    async function loadSupporters() {
      try {
        const response = await fetch("/estadio/assets/aficion.json", {
          signal: request.signal,
        })
        if (response.ok) {
          const models = await response.json()
          if (
            !request.signal.aborted &&
            Array.isArray(models) &&
            models.length
          ) {
            setModels(models)
            return
          }
        }
        if (!request.signal.aborted) setUsingFallback(true)
      } catch {
        if (!request.signal.aborted) setUsingFallback(true)
      }
    }
    void loadSupporters()
    return () => request.abort()
  }, [])

  useLayoutEffect(() => {
    const element = dialog.current!
    const footsteps = element.querySelector("audio")
    if (element.open) element.close()
    element.showModal()
    returnToTop()
    return () => {
      cancelAnimationFrame(frame.current)
      fade.current?.cancel()
      footsteps?.pause()
      element.close()
      if (entering.current && !element.inert)
        document.dispatchEvent(new Event("stadium:arrive"))
    }
  }, [])

  useLayoutEffect(() => {
    if (
      !engineReady ||
      !models ||
      !canvas.current ||
      entering.current ||
      usingFallback
    )
      return
    const surface = canvas.current
    const motion = getStadiumMotion()
    let idleFrame = 0
    let painted = false
    function paint(now: number) {
      if (!camera.current || entering.current || document.hidden) return
      surface.hidden = !camera.current.draw(now)
      if (surface.hidden) {
        setUsingFallback(true)
        return
      }
      if (!painted) {
        painted = true
        setCameraReady(true)
      }
      if (!surface.hidden && !motion.matches)
        idleFrame = requestAnimationFrame(paint)
    }
    function restart() {
      cancelAnimationFrame(idleFrame)
      if (!document.hidden && camera.current)
        idleFrame = requestAnimationFrame(paint)
    }
    function contextLost() {
      cancelAnimationFrame(idleFrame)
      surface.hidden = true
      setUsingFallback(true)
    }
    // Measure and draw the first frame before replacing the high-resolution still.
    surface.hidden = false
    try {
      camera.current = createTunnelCamera(surface, motion, models)
    } catch {
      camera.current = null
    }
    surface.hidden = !camera.current
    if (!camera.current) setUsingFallback(true)
    restart()
    motion.addEventListener("change", restart)
    window.addEventListener("resize", restart)
    document.addEventListener("visibilitychange", restart)
    surface.addEventListener("webglcontextlost", contextLost)
    return () => {
      cancelAnimationFrame(idleFrame)
      motion.removeEventListener("change", restart)
      window.removeEventListener("resize", restart)
      document.removeEventListener("visibilitychange", restart)
      surface.removeEventListener("webglcontextlost", contextLost)
      camera.current?.release()
      camera.current = null
    }
  }, [engineReady, models, usingFallback])

  function activateLanding(element: HTMLDialogElement) {
    element.close()
    element.inert = true
    document.getElementById("contenido")?.focus({ preventScroll: true })
    returnToTop()
    document.dispatchEvent(new Event("stadium:arrive"))
  }

  useEffect(() => {
    const motion = getStadiumMotion()
    function finishPausedWalk() {
      if (!motion.matches || !entering.current) return
      cancelAnimationFrame(frame.current)
      if (fade.current) fade.current.finish()
      else if (dialog.current?.open) {
        activateLanding(dialog.current)
        onEnter()
      }
    }
    motion.addEventListener("change", finishPausedWalk)
    return () => motion.removeEventListener("change", finishPausedWalk)
  }, [onEnter])

  function skip() {
    if (!entering.current)
      document.dispatchEvent(
        new CustomEvent("stadium:enter", { detail: { walking: false } })
      )
    activateLanding(dialog.current!)
    onEnter()
  }

  function toggleTransition() {
    if (!finished || entering.current) return
    const mode = entranceMode === "walk" ? "fade" : "walk"
    try {
      localStorage.setItem(entranceModeKey, mode)
    } catch {
      // The chosen entrance still works for this visit if storage is unavailable.
    }
    enter(mode)
  }

  function enter(mode: EntranceMode) {
    const element = dialog.current
    if (!element || entering.current || !finished) return
    entering.current = true
    returnToTop()
    const reduced = getStadiumMotion().matches
    document.dispatchEvent(
      new CustomEvent("stadium:enter", {
        detail: { walking: mode === "walk" && !reduced },
      })
    )
    if (reduced) {
      activateLanding(element)
      onEnter()
      return
    }
    const light = element.querySelector<HTMLElement>(".entry-light")!
    const reveal = () => {
      element.dataset.revealing = mode === "fade" ? "quick" : "daylight"
      activateLanding(element)
      // Fade the whole invitation for direct entry, or the final light of the walk.
      const overlay = mode === "fade" ? element : light
      fade.current = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: mode === "fade" ? quickFadeDuration : recoveryDuration,
        easing: "cubic-bezier(.42, 0, .32, 1)",
        fill: "forwards",
      })
      // A visitor can follow a link while the last white layer is fading.
      fade.current.finished.then(onEnter, onEnter)
    }
    if (mode === "fade") {
      reveal()
      return
    }
    element.dataset.entering = ""
    // Begin walking on the click, even while audio streams in.
    let lastFrame = performance.now()
    let elapsed = 0

    let fullyExposedAt: number | undefined
    function advance(now: number) {
      if (!element) return
      elapsed += Math.max(0, now - lastFrame)
      elapsed = Math.min(elapsed, fullWhiteAt + whiteHold)
      lastFrame = now
      const weight = Math.min(1, elapsed / firstStep)
      // Accelerate into the first footfall, then keep covering ground at walking pace.
      const movingTime =
        elapsed - Math.min(elapsed, firstStep) * (1 - weight / 2)
      const metres = (movingTime / stride) * stepLength
      const cameraZ = walkZ(metres)
      const phase = (Math.PI * (elapsed - firstStep)) / stride
      const bob =
        (0.82 * Math.cos(2 * phase) + 0.16 * Math.cos(4 * phase)) * weight
      const sway = Math.cos(phase) * weight
      // Light catches the haze on the first stride while the tunnel retains its contrast.
      const firstStride = Math.min(1, elapsed / (firstStep + stride / 2))
      const beam =
        0.46 * firstStride * (2 - firstStride) +
        0.54 * Math.min(1, elapsed / fullWhiteAt)
      if (camera.current && canvas.current)
        canvas.current.hidden = !camera.current.draw(
          now,
          metres,
          bob,
          sway,
          beam
        )
      if (canvas.current?.hidden) {
        light.style.removeProperty("--glare-x")
        light.style.removeProperty("--glare-y")
        element.style.setProperty(
          "--poster-advance",
          String(walkZ(0) / cameraZ)
        )
        element.style.setProperty(
          "--poster-bob",
          (-0.48 * bob).toFixed(3) + "%"
        )
      }
      if (elapsed >= glareStartsAt) {
        const rise = Math.min(
          1,
          (elapsed - glareStartsAt) / (fullWhiteAt - glareStartsAt)
        )
        if (camera.current && !canvas.current?.hidden) {
          const lens = camera.current.projectedLamp
          light.style.setProperty(
            "--glare-x",
            (50 * (1 + lens.x)).toFixed(2) + "%"
          )
          light.style.setProperty(
            "--glare-y",
            (50 * (1 - lens.y)).toFixed(2) + "%"
          )
        }
        // The aperture blooms first. Its scattering halo finally fills even the farthest corner.
        light.style.setProperty(
          "--glare-core",
          (100 * rise ** 3.5).toFixed(2) + "%"
        )
        light.style.setProperty(
          "--glare-spread",
          (12 + 100 * rise ** 1.35).toFixed(2) + "%"
        )
        light.style.opacity = String(rise * (2 - rise))
        if (rise === 1) {
          fullyExposedAt ??= now
          if (now - fullyExposedAt >= whiteHold) {
            reveal()
            return
          }
        }
      }
      frame.current = requestAnimationFrame(advance)
    }
    frame.current = requestAnimationFrame(advance)
  }

  return (
    <dialog
      open
      className="stadium-entrance"
      id="stadium-entrance"
      ref={dialog}
      aria-labelledby={finished ? "entry-title" : "stadium-loading-title"}
      data-loading={!finished || undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (finished) skip()
      }}
    >
      <div className="entry-view" aria-hidden="true">
        <div className="entry-illustration">
          <picture>
            <source
              media="(max-aspect-ratio: 1137/1000)"
              srcSet="/estadio/assets/coliseo-3d-vertical.webp"
            />
            <img
              src="/estadio/assets/coliseo-3d.webp"
              alt=""
              onLoad={() => setPosterReady(true)}
              onError={() => setPosterFailed(true)}
              ref={(image) => {
                if (image?.complete && image.naturalWidth) setPosterReady(true)
              }}
              fetchPriority="high"
              width="2560"
              height="1397"
            />
          </picture>
          <video
            ref={fallbackFilm}
            className="entry-night-film"
            muted
            playsInline
            loop
            preload="none"
            onLoadedData={(event) => {
              event.currentTarget.dataset.ready = ""
            }}
          />
        </div>
        <canvas ref={canvas} hidden />
        <Script
          src="/estadio/assets/vendor/three.min.js"
          strategy="afterInteractive"
          onReady={() => setEngineReady(true)}
          onError={() => setUsingFallback(true)}
        />
      </div>
      <audio id="entrance-steps" src={stepsUrl} preload="none" />
      <div className="entry-shade" aria-hidden="true" />
      <div className="entry-invitation">
        <p className="entry-season">
          Liga Avangenio <i aria-hidden="true" /> Temporada 01
        </p>
        <h1 id="entry-title">Copa Avanz</h1>
        <button
          className="primary entry-cta"
          type="button"
          onClick={() => enter(entranceMode)}
          disabled={!finished}
        >
          Entrar al coliseo
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M3 12h17m-6-6 6 6-6 6" />
          </svg>
        </button>
        <button
          className="entry-skip"
          type="button"
          onClick={toggleTransition}
          disabled={!finished}
        >
          {entranceMode === "walk"
            ? "Desactivar transición"
            : "Activar transición"}
        </button>
      </div>
      <StadiumLoader
        progress={ready ? 100 : Math.min(99, media.percent)}
        status={status}
        retry={!finished && failed}
        finished={finished}
      />
      <div className="entry-header">
        <span className="brand entry-brand">
          <Image
            src="/estadio/assets/icon.svg"
            unoptimized
            width={34}
            height={34}
            alt=""
          />
          <span>
            PORTFOLIO <b>STADIUM</b>
          </span>
        </span>
      </div>
      <div className="entry-light" aria-hidden="true" />
    </dialog>
  )
}
