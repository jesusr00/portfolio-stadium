"use client"

import type { Standings } from "@workspace/db/league"
import { useEffect, useState, useSyncExternalStore } from "react"

type AssignedPortfolio = {
  id: string
  url: string
  name: string
  sprite: string
  portrait: string
  cry: string
}

let current: AssignedPortfolio[] | undefined
let signature: string | undefined
const listeners = new Set<() => void>()

function sendToViewer() {
  const viewer = document.querySelector<HTMLIFrameElement>(
    "iframe.stadium-viewer"
  )
  if (current && viewer?.contentWindow) {
    viewer.contentWindow.postMessage(
      { type: "stadium:portfolios", portfolios: current },
      location.origin
    )
  }
}

// The scoreboard owns the live snapshot, including votes that reassign a species.
export function publishStadiumPortfolios(entries: Standings["entries"]) {
  const portfolios = entries
    .flatMap(({ id, url, media }) => (media ? [{ id, url, ...media }] : []))
    .sort((a, b) => a.id.localeCompare(b.id))
  const next = JSON.stringify(portfolios)
  if (next === signature) return
  signature = next
  current = portfolios
  sendToViewer()
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function StadiumSpeciesCount({ initial }: { initial: number }) {
  const count = useSyncExternalStore(
    subscribe,
    () =>
      current
        ? new Set(current.map((portfolio) => portfolio.name)).size
        : initial,
    () => initial
  )
  return String(count).padStart(2, "0")
}

export function useStadiumPortfolios() {
  const portfolios = useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined
  )
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    // A returning visitor may still have the previous viewer served by its worker.
    if (navigator.serviceWorker?.controller) {
      document.documentElement.dataset.stadiumMediaCache = "ready"
      window.dispatchEvent(new Event("stadium:media-cache-ready"))
      void navigator.serviceWorker
        .getRegistration()
        .then((registration) => {
          const script = registration?.active?.scriptURL
          if (script && new URL(script).pathname === "/stadium-media-sw.js")
            return registration?.update()
        })
        .catch(() => {})
    }
    function respond(event: MessageEvent) {
      const viewer = document.querySelector<HTMLIFrameElement>(
        "iframe.stadium-viewer"
      )
      if (
        event.origin === location.origin &&
        event.source === viewer?.contentWindow &&
        event.data === "stadium:request-portfolios"
      )
        sendToViewer()
    }
    window.addEventListener("message", respond)
    sendToViewer()

    const request = new AbortController()
    // Direct visits to a room without a scoreboard still use today's assignments.
    if (!current) {
      void fetch("/api/standings", {
        cache: "no-store",
        signal: request.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Standings unavailable")
          const snapshot: Standings = await response.json()
          if (!current && !request.signal.aborted)
            publishStadiumPortfolios(snapshot.entries)
        })
        .catch(() => {
          if (!request.signal.aborted) setFailed(true)
        })
    }
    return () => {
      request.abort()
      window.removeEventListener("message", respond)
    }
  }, [])
  return { portfolios, failed: !portfolios && failed }
}
