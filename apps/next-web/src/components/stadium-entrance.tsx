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
import { StadiumLoader } from "./stadium-loader"
import { useStadiumMedia } from "./stadium-media"
import { createTunnelCamera, walkZ } from "./tunnel-camera"

const stepsUrl = "/estadio/assets/music/pasillo-del-estadio.mp3"
const crowdUrl = "/estadio/assets/music/grada-del-estadio.mp3"

const routeArtwork: Record<string, string[]> = {
  "/my-portfolio": [
    "habitats/electric.webp",
    "animated/pikachu.webp",
    "pikachu.webp",
  ],
  "/vote": ["habitats/fire.webp", "animated/charizard.webp", "charizard.webp"],
  "/feedback": ["habitats/shadow.webp", "animated/gengar.webp", "gengar.webp"],
}

function useArtwork(path: string) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let active = true
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const artwork =
      path === "/"
        ? [
            "icon.svg",
            ...Object.values(routeArtwork).flatMap(([habitat, , still]) => [
              habitat,
              still,
            ]),
          ]
        : routeArtwork[path].filter(
            (_, index) => index === 0 || index === (reduced ? 2 : 1)
          )
    const urls = artwork.map((name) => "/estadio/assets/" + name)
    if (path === "/") {
      const portraits =
        document.querySelectorAll<HTMLImageElement>(".rank-species img")
      urls.push(
        ...Array.from(portraits)
          .slice(0, 4)
          .map((image) => image.currentSrc || image.src)
      )
    }
    const images = urls.map((url) => {
      const image = new window.Image()
      image.src = url
      return image.decode()
    })
    const tasks = [
      ...images,
      document.fonts.load("italic 800 1em Stadium"),
      document.fonts.load("500 1em Barlow"),
      document.fonts.load("700 1em Barlow"),
      document.fonts.load("500 1em Plex"),
    ]
    let finished = 0
    const advance = () => {
      if (active) setProgress(Math.round((100 * ++finished) / tasks.length))
    }
    for (const task of tasks) void task.then(advance, advance)
    return () => {
      active = false
    }
  }, [path])
  return progress
}

type EntranceProps = {
  media: ReturnType<typeof useStadiumMedia>
  onEnter: () => void
}

function RouteLoader({
  path,
  media,
  onEnter,
}: EntranceProps & { path: string }) {
  const artwork = useArtwork(path)
  const ready = artwork === 100 && media.ready
  const progress = ready
    ? 100
    : Math.min(99, Math.floor((media.percent * 9 + artwork) / 10))
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    if (el.open) el.close()
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    if (ready) onEnter()
  }, [ready, onEnter])
  return (
    <dialog
      open
      ref={dialog}
      className="stadium-entrance"
      aria-labelledby="stadium-loading-title"
      onCancel={(event) => event.preventDefault()}
    >
      <StadiumLoader
        progress={progress}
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

export function StadiumEntrance() {
  const media = useStadiumMedia()
  const pathname = usePathname()
  // The layout survives navigation. Only the initial page owns a loading screen.
  const [firstPath] = useState(pathname)
  const [pending, setPending] = useState(true)
  if (pending && pathname !== firstPath) setPending(false)
  return (
    <>
      {pending &&
        firstPath === pathname &&
        (firstPath === "/" ? (
          <Tunnel media={media} onEnter={() => setPending(false)} />
        ) : (
          routeArtwork[firstPath] && (
            <RouteLoader
              media={media}
              path={firstPath}
              onEnter={() => setPending(false)}
            />
          )
        ))}
      <audio id="entrance-ambience" preload="auto" loop />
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

function returnToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" })
}

// Native preload may only fetch metadata. Use the complete file for playback,
// including on connections that would otherwise stream it during the walk.
async function preloadClip(
  clip: HTMLMediaElement,
  url: string,
  signal: AbortSignal
) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Could not load ${url}`)
  const data = await response.blob()
  signal.throwIfAborted()
  const src = URL.createObjectURL(data)
  clip.src = src
  clip.load()
  signal.addEventListener(
    "abort",
    () => {
      const release = () => URL.revokeObjectURL(src)
      // The crowd continues behind the landing after the dialog unmounts.
      if (clip.paused) release()
      else clip.addEventListener("pause", release, { once: true })
    },
    { once: true }
  )
  if (clip.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await new Promise<void>((resolve, reject) => {
      const events = new AbortController()
      const finish = () => {
        events.abort()
        resolve()
      }
      const fail = () => {
        events.abort()
        reject(new Error("Media unavailable"))
      }
      clip.addEventListener("loadeddata", finish, {
        once: true,
        signal: events.signal,
      })
      clip.addEventListener("error", fail, {
        once: true,
        signal: events.signal,
      })
      signal.addEventListener("abort", fail, {
        once: true,
        signal: events.signal,
      })
    })
  }
}

// The song starts after the walk. Buffer its opening without making Safari's
// media preload policy hold up an otherwise playable entrance.
function bufferMusic(track: HTMLAudioElement, signal: AbortSignal) {
  track.preload = "auto"
  if (track.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return
  return new Promise<void>((resolve) => {
    const listeners = new AbortController()
    const finish = () => {
      clearTimeout(timer)
      listeners.abort()
      resolve()
    }
    const timer = window.setTimeout(finish, 3000)
    for (const event of ["canplay", "error"])
      track.addEventListener(event, finish, { signal: listeners.signal })
    signal.addEventListener("abort", finish, { signal: listeners.signal })
    track.load()
  })
}

function stadiumViewer() {
  return document.querySelector<HTMLIFrameElement>(".stadium-viewer")
}

function subscribeToViewer(notify: () => void) {
  function check(event: MessageEvent) {
    if (
      event.origin === location.origin &&
      event.source === stadiumViewer()?.contentWindow &&
      (event.data === "stadium:viewer-ready" ||
        event.data === "stadium:viewer-error" ||
        event.data?.type === "stadium:viewer-progress")
    )
      notify()
  }
  window.addEventListener("message", check)
  return () => window.removeEventListener("message", check)
}

function viewerProgress() {
  const state = stadiumViewer()?.contentDocument?.documentElement?.dataset
  if (state?.stadiumReady === "true") return 100
  if (state?.stadiumReady === "error") return -1
  return Math.min(99, Number(state?.stadiumProgress) || 0)
}

function Tunnel({ media, onEnter }: EntranceProps) {
  preload("/estadio/assets/vendor/three.min.js", { as: "script" })
  const dialog = useRef<HTMLDialogElement>(null)
  const [engineReady, setEngineReady] = useState(false)
  const [models, setModels] = useState<unknown[] | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const fallbackFilm = useRef<HTMLVideoElement>(null)
  const frame = useRef(0)
  const fade = useRef<Animation | null>(null)
  const camera = useRef<ReturnType<typeof createTunnelCamera>>(null)
  const entering = useRef(false)
  const [audioReady, setAudioReady] = useState(false)
  const [visualReady, setVisualReady] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [loadStatus, setLoadStatus] = useState<"loading" | "slow" | "failed">(
    "loading"
  )
  const [usingFallback, setUsingFallback] = useState(false)
  const artworkReady = useArtwork("/") === 100
  const viewer = useSyncExternalStore(
    subscribeToViewer,
    viewerProgress,
    () => 0
  )
  const [posterReady, setPosterReady] = useState(false)
  const sceneReady = visualReady || (usingFallback && reduced && posterReady)
  const milestones = [
    [engineReady || usingFallback, "Encendiendo las luces…"],
    [!!models || usingFallback, "Preparando las gradas…"],
    [sceneReady, "Abriendo el túnel…"],
    [audioReady, "Preparando el sonido…"],
    [artworkReady, "Preparando la portada…"],
    [viewer === 100, "Preparando los encuentros Pokémon…"],
    [media.ready, "Preparando los recursos de la liga…"],
  ] as const
  const ready = milestones.every(([done]) => done)
  const progress = ready
    ? 100
    : Math.min(
        99,
        Math.floor(
          media.percent * 0.85 +
            Math.max(0, viewer) * 0.1 +
            milestones.slice(0, 5).filter(([done]) => done).length
        )
      )
  const failed = media.failed || viewer < 0
  const canSkipWalk = media.ready && viewer === 100 && loadStatus !== "loading"
  const status = failed
    ? "La descarga quedó incompleta."
    : loadStatus === "failed"
      ? "La entrada no se pudo preparar."
      : (milestones.find(([done]) => !done)?.[1] ?? "Estadio preparado")

  useEffect(() => {
    if (!ready) return
    const element = dialog.current!
    const invitation = element.querySelector<HTMLElement>(".entry-invitation")!
    let active = true
    // Focus the button once its fade finishes. Reduced motion has no animation.
    void Promise.allSettled(
      invitation.getAnimations().map((a) => a.finished)
    ).then(() => {
      if (active && !entering.current && document.activeElement === element)
        invitation.querySelector("button")?.focus({ preventScroll: true })
    })
    return () => {
      active = false
    }
  }, [ready])

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(motion.matches)
    sync()
    motion.addEventListener("change", sync)
    return () => motion.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const slow = window.setTimeout(
      () => setLoadStatus((status) => (status === "loading" ? "slow" : status)),
      8000
    )
    const steps = dialog.current!.querySelector("audio")!
    const crowd =
      document.querySelector<HTMLAudioElement>("#entrance-ambience")!
    let muted = false
    try {
      muted = localStorage.getItem("portfolio-stadium:music") === "off"
    } catch {
      // Music defaults to enabled when preferences are unavailable.
    }
    const music = document.querySelector<HTMLAudioElement>("#stadium-music")
    const clips = muted
      ? []
      : [
          preloadClip(steps, stepsUrl, controller.signal),
          preloadClip(crowd, crowdUrl, controller.signal),
          music && bufferMusic(music, controller.signal),
        ]
    Promise.all(clips)
      .then(() => {
        if (!controller.signal.aborted) setAudioReady(true)
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadStatus("failed")
      })
    return () => {
      controller.abort()
      clearTimeout(slow)
    }
  }, [])

  useEffect(() => {
    if (!usingFallback || reduced) return
    const controller = new AbortController()
    const film = fallbackFilm.current!
    const poster = dialog.current!.querySelector(
      "picture img"
    ) as HTMLImageElement
    async function prepareFallback() {
      try {
        await Promise.all([
          poster.decode(),
          preloadClip(
            film,
            "/estadio/assets/grada-nocturna.mp4",
            controller.signal
          ),
        ])
        await film.play()
      } catch {
        // The still uses the same camera transform when video is unavailable.
        try {
          await poster.decode()
        } catch {
          if (!controller.signal.aborted) setLoadStatus("failed")
          return
        }
      }
      if (!controller.signal.aborted) setVisualReady(true)
    }
    void prepareFallback()
    return () => {
      film.pause()
      controller.abort()
    }
  }, [usingFallback, reduced])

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
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let idleFrame = 0
    let painted = false
    function paint(now: number) {
      if (!camera.current || entering.current || document.hidden) return
      surface.hidden = !camera.current.draw(now)
      if (surface.hidden) {
        setVisualReady(false)
        setUsingFallback(true)
        return
      }
      if (!painted) {
        painted = true
        setVisualReady(true)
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
      setVisualReady(false)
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

  function skip() {
    if (!entering.current)
      document.dispatchEvent(
        new CustomEvent("stadium:enter", { detail: { walking: false } })
      )
    activateLanding(dialog.current!)
    onEnter()
  }

  async function enter() {
    const element = dialog.current
    if (!element || entering.current || !ready) return
    entering.current = true
    returnToTop()
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const cue = {
      walking: !reduced,
      footsteps: undefined as Promise<HTMLAudioElement | null> | undefined,
    }
    document.dispatchEvent(
      new CustomEvent("stadium:enter", {
        detail: cue,
      })
    )
    const light = element.querySelector<HTMLElement>(".entry-light")!
    element.dataset.entering = ""
    function reveal() {
      element!.dataset.revealing = reduced ? "quiet" : "daylight"
      activateLanding(element!)
      // Only opacity changes during recovery. The complete home is already
      // painted behind the white frame when the compositor starts the fade.
      const cover = reduced ? element! : light
      fade.current = cover.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: reduced ? 260 : recoveryDuration,
        easing: "cubic-bezier(.42, 0, .32, 1)",
        fill: "forwards",
      })
      // A visitor can follow a link while the last white layer is fading.
      fade.current.finished.then(onEnter, onEnter)
    }
    if (reduced) {
      reveal()
      return
    }
    const footsteps = await cue.footsteps
    if (!element.open || !element.isConnected) return
    let lastFrame = performance.now()
    let elapsed = 0

    let fullyExposedAt: number | undefined
    function advance(now: number) {
      if (!element) return
      // Follow the recording through playback latency, stalls and dropped frames.
      // Silent walks and the brief hold after the last heel use the frame clock.
      if (footsteps && !footsteps.paused && !footsteps.ended)
        elapsed = Math.max(elapsed, footsteps.currentTime * 1000)
      else elapsed += Math.max(0, now - lastFrame)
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
      aria-labelledby={ready ? "entry-title" : "stadium-loading-title"}
      data-loading={!ready || undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (ready || canSkipWalk) skip()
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
      <audio id="entrance-steps" preload="auto" />
      <div className="entry-shade" aria-hidden="true" />
      <div className="entry-invitation">
        <p className="entry-season">
          Liga Avangenio <i aria-hidden="true" /> Temporada 01
        </p>
        <h1 id="entry-title">Copa Avanz</h1>
        <button
          className="primary entry-cta"
          type="button"
          onClick={enter}
          disabled={!ready}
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
      </div>
      <StadiumLoader
        progress={progress}
        status={status}
        retry={failed}
        onSkip={!ready && canSkipWalk ? skip : undefined}
        finished={ready}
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
