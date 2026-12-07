"use client"

import { useEffect, useSyncExternalStore } from "react"

type MediaManifest = {
  version: string
  files: Record<string, [number, string]>
}
type Pack = { percent: number; ready: boolean; failed: boolean }
const initial: Pack = { percent: 0, ready: false, failed: false }
let pack = initial
let preparation: Promise<void> | undefined
const listeners = new Set<() => void>()

function update(changes: Partial<Pack>) {
  pack = { ...pack, ...changes }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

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

function warmWorker(worker: ServiceWorker) {
  return new Promise<boolean>((resolve, reject) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = ({ data }) => {
      if (typeof data.percent === "number") update({ percent: data.percent })
      if (!data.done && !data.failed) return
      channel.port1.close()
      if (data.done) resolve(true)
      else if (data.storageUnavailable) resolve(false)
      else reject(new Error("Could not prepare stadium media"))
    }
    worker.postMessage("stadium:warm", [channel.port2])
  })
}

async function warmHttp({ files, version }: MediaManifest) {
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
      const response = await fetch(path, { cache })
      if (!response.ok) throw new Error("Could not prepare " + path)
      if ((await response.blob()).size !== size)
        throw new Error("Media version changed: " + path)
      bytes += size
      const percent = Math.floor((100 * bytes) / total)
      if (percent > pack.percent) update({ percent })
    }
  }
  await Promise.all(Array.from({ length: 6 }, download))
  try {
    localStorage.setItem("stadium-http-media-version", version)
  } catch {
    /* Optional cache hint. */
  }
}

async function prepare() {
  try {
    const response = await fetch("/estadio/media.json", { cache: "no-cache" })
    if (!response.ok) throw new Error("Media manifest unavailable")
    const manifest: MediaManifest = await response.json()
    const worker = await mediaWorker(manifest.version).catch(() => null)
    document.documentElement.dataset.stadiumMediaCache = "ready"
    window.dispatchEvent(new Event("stadium:media-cache-ready"))
    if (!worker || !(await warmWorker(worker))) await warmHttp(manifest)
    update({ percent: 100, ready: true })
  } catch {
    update({ failed: true })
  }
}

export function useStadiumMedia() {
  const state = useSyncExternalStore(
    subscribe,
    () => pack,
    () => initial
  )
  useEffect(() => {
    preparation ??= prepare()
  }, [])
  return state
}
