"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useStadiumPortfolios } from "./stadium-portfolios"
import {
  createStadiumPreloader,
  type MediaProgress,
} from "@/lib/stadium-preloader"
import {
  companionModelUrl,
  selectStadiumMedia,
} from "@/lib/stadium-media-selection"

type MediaManifest = {
  version: string
  files: Record<string, [number, string]>
}
const initial: MediaProgress = { percent: 0, ready: false, failed: false }
async function mediaWorker(version: string) {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return null
  const workers = navigator.serviceWorker
  const url = new URL("/stadium-media-sw.js", location.origin)
  url.searchParams.set("v", version)
  await workers.register(url, { scope: "/", updateViaCache: "none" })
  if (workers.controller?.scriptURL === url.href) return workers.controller
  return new Promise<ServiceWorker | null>((resolve) => {
    function finish(worker: ServiceWorker | null) {
      clearTimeout(timer)
      workers.removeEventListener("controllerchange", check)
      resolve(worker)
    }
    function check() {
      if (workers.controller?.scriptURL === url.href) finish(workers.controller)
    }
    const timer = window.setTimeout(() => finish(null), 10000)
    workers.addEventListener("controllerchange", check)
    check()
  })
}

function warmWorker(worker: ServiceWorker, path: string, signal: AbortSignal) {
  return new Promise<boolean>((resolve, reject) => {
    signal.throwIfAborted()
    const channel = new MessageChannel()
    const cancel = () => {
      channel.port1.postMessage("cancel")
      channel.port1.close()
      reject(signal.reason)
    }
    signal.addEventListener("abort", cancel, { once: true })
    channel.port1.onmessage = ({ data }) => {
      signal.removeEventListener("abort", cancel)
      channel.port1.close()
      if (data.done) resolve(true)
      else if (data.storageUnavailable) resolve(false)
      else reject(new Error("Could not prepare " + path))
    }
    worker.postMessage({ type: "stadium:prepare-file", path }, [channel.port2])
  })
}

async function warmHttp(path: string, size: number, signal: AbortSignal) {
  for (const cache of ["force-cache", "reload"] as const) {
    const response = await fetch(path, { cache, signal })
    if (response.ok && (await response.blob()).size === size) return
  }
  throw new Error("Could not prepare " + path)
}

async function openMediaCache() {
  const response = await fetch("/estadio/media.json", { cache: "no-cache" })
  if (!response.ok) throw new Error("Media manifest unavailable")
  const manifest: MediaManifest = await response.json()
  const previous = navigator.serviceWorker?.controller
  const worker = await mediaWorker(manifest.version).catch(() => null)
  if (previous && worker && previous.scriptURL !== worker.scriptURL) {
    // The original worker cached viewer HTML and JS. Load the current viewer
    // after the new worker controls the tab so it uses the on-demand encounters.
    const viewer = document.querySelector<HTMLIFrameElement>(
      "iframe.stadium-viewer"
    )
    viewer?.contentWindow?.location.reload()
  }
  return { manifest, worker }
}

let environment: ReturnType<typeof openMediaCache> | undefined

export function useStadiumMedia(trainerId?: string) {
  const { portfolios, failed } = useStadiumPortfolios()
  const assigned = portfolios?.find((entry) => entry.id === trainerId)
  const model = assigned && companionModelUrl(assigned.sprite)
  // Changes to a portfolio URL don't invalidate already prepared Pokémon media.
  const selection = useMemo(
    () =>
      portfolios &&
      [
        ...new Set(
          portfolios.flatMap(({ sprite, portrait, cry }) => [
            sprite,
            portrait,
            cry,
          ])
        ),
      ]
        .sort()
        .join("\n"),
    [portfolios]
  )
  const [pack, setPack] = useState<MediaProgress>(initial)
  const queue = useRef<ReturnType<typeof createStadiumPreloader> | null>(null)
  useEffect(
    () => () => {
      const previous = queue.current
      queue.current = null
      previous?.({})
    },
    []
  )
  useEffect(() => {
    if (selection === undefined) return
    let active = true
    async function prepare(selected: string) {
      environment ??= openMediaCache().catch((error) => {
        environment = undefined
        throw error
      })
      const { manifest, worker } = await environment
      if (!active) return
      if (!queue.current) {
        const schedule = createStadiumPreloader(
          async (path, signal) => {
            if (!worker || !(await warmWorker(worker, path, signal))) {
              await warmHttp(path, manifest.files[path][0], signal)
            }
          },
          (next) => {
            if (queue.current === schedule) setPack(next)
          }
        )
        queue.current = schedule
      }
      const files = selectStadiumMedia(
        manifest.files,
        selected ? selected.split("\n") : [],
        window.matchMedia("(max-aspect-ratio: 1137/1000)").matches,
        model
      )
      queue.current(files)
    }
    void prepare(selection).catch(() => {
      if (active) {
        queue.current?.({})
        setPack({ ...initial, failed: true })
      }
    })
    return () => {
      active = false
    }
  }, [selection, model])
  return failed ? { ...initial, failed: true } : pack
}
