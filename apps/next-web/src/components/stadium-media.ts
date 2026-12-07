"use client"

import { useEffect, useMemo, useState } from "react"
import { useStadiumPortfolios } from "./stadium-portfolios"
import { selectStadiumMedia } from "@/lib/stadium-media-selection"

type MediaManifest = {
  version: string
  files: Record<string, [number, string]>
}
type Pack = { percent: number; ready: boolean; failed: boolean }
const initial: Pack = { percent: 0, ready: false, failed: false }
type Progress = (percent: number) => void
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

function warmWorker(
  worker: ServiceWorker,
  paths: string[],
  progress: Progress,
  signal: AbortSignal
) {
  return new Promise<boolean>((resolve, reject) => {
    const channel = new MessageChannel()
    const cancel = () => {
      channel.port1.postMessage("cancel")
      channel.port1.close()
      reject(signal.reason)
    }
    signal.addEventListener("abort", cancel, { once: true })
    channel.port1.onmessage = ({ data }) => {
      if (typeof data.percent === "number") progress(data.percent)
      if (!data.done && !data.failed) return
      signal.removeEventListener("abort", cancel)
      channel.port1.close()
      if (data.done) resolve(true)
      else if (data.storageUnavailable) resolve(false)
      else reject(new Error("Could not prepare stadium media"))
    }
    worker.postMessage({ type: "stadium:warm", paths }, [channel.port2])
  })
}

async function warmHttp(
  { files, version }: MediaManifest,
  progress: Progress,
  signal: AbortSignal
) {
  const pending = Object.entries(files)
  const total = pending.reduce((sum, [, [size]]) => sum + size, 0)
  let bytes = 0
  let cache: RequestCache = "no-cache"
  try {
    if (localStorage.getItem("stadium-http-media-version") === version)
      cache = "force-cache"
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  async function download() {
    for (let file = pending.shift(); file; file = pending.shift()) {
      const [path, [size]] = file
      const response = await fetch(path, { cache, signal })
      if (!response.ok) throw new Error("Could not prepare " + path)
      if ((await response.blob()).size !== size)
        throw new Error("Media version changed: " + path)
      bytes += size
      const percent = Math.floor((100 * bytes) / total)
      progress(percent)
    }
  }
  await Promise.all(Array.from({ length: 6 }, download))
  try {
    localStorage.setItem("stadium-http-media-version", version)
  } catch {
    /* Optional cache hint. */
  }
}

async function openMediaCache() {
  const response = await fetch("/estadio/media.json", { cache: "no-cache" })
  if (!response.ok) throw new Error("Media manifest unavailable")
  const manifest: MediaManifest = await response.json()
  const worker = await mediaWorker(manifest.version).catch(() => null)
  document.documentElement.dataset.stadiumMediaCache = "ready"
  window.dispatchEvent(new Event("stadium:media-cache-ready"))
  return { manifest, worker }
}

let environment: ReturnType<typeof openMediaCache> | undefined

export function useStadiumMedia() {
  const { portfolios, failed } = useStadiumPortfolios()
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
  const [pack, setPack] = useState<Pack & { selection?: string }>(initial)
  useEffect(() => {
    if (selection === undefined) return
    const controller = new AbortController()
    const { signal } = controller
    const progress = (percent: number) => {
      if (!signal.aborted)
        setPack((previous) =>
          previous.selection === selection && previous.percent === percent
            ? previous
            : { ...initial, selection, percent }
        )
    }
    async function prepare(selected: string) {
      environment ??= openMediaCache()
      const { manifest, worker } = await environment
      signal.throwIfAborted()
      const assigned = selected ? selected.split("\n") : []
      const files = selectStadiumMedia(manifest.files, assigned)
      if (
        !worker ||
        !(await warmWorker(worker, Object.keys(files), progress, signal))
      ) {
        await warmHttp({ files, version: manifest.version }, progress, signal)
      }
      if (!signal.aborted)
        setPack({ selection, percent: 100, ready: true, failed: false })
    }
    void prepare(selection).catch(() => {
      if (!signal.aborted) setPack({ ...initial, selection, failed: true })
    })
    return () => controller.abort()
  }, [selection])
  if (failed) return { ...initial, failed: true }
  return pack.selection === selection ? pack : initial
}
