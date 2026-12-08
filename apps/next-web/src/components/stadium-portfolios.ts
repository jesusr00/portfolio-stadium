"use client"

import type { Standings } from "@workspace/db/league"
import { useEffect, useState, useSyncExternalStore } from "react"
import { isLeaguePokemonSprite } from "@/lib/pokemon-habitat"
import { markPortfolioNewsSeen } from "@/app/portfolio-news-actions"

type AssignedPortfolio = {
  id: string
  url: string
  name: string
  sprite: string
  portrait: string
  cry: string
}

type LiveStandings = Standings & {
  ratings?: { recipientId: string; stars: number }[]
}

type Scoreboard = {
  viewerId?: string
  closed: boolean
  update: (data: LiveStandings) => void
  onError: () => void
}

let scoreboard: Scoreboard | undefined
let scoreboardChanged: (() => void) | undefined
let revision = 0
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

function publishStadiumPortfolios(entries: Standings["entries"]) {
  const portfolios = entries
    .flatMap(({ id, url, media }) =>
      media && isLeaguePokemonSprite(media.sprite)
        ? [{ id, url, ...media }]
        : []
    )
    .sort((a, b) => a.id.localeCompare(b.id))
  const next = JSON.stringify(portfolios)
  if (next === signature) return
  signature = next
  current = portfolios
  sendToViewer()
  for (const listener of listeners) listener()
}

// The layout owns the feed on every route. A mounted scoreboard also receives
// the snapshot and can request the signed-in visitor's ratings in that response.
export function observeScoreboard(observer: Scoreboard, initial?: Standings) {
  scoreboard = observer
  if (initial && (!current || initial.closed))
    publishStadiumPortfolios(initial.entries)
  scoreboardChanged?.()
  return () => {
    if (scoreboard === observer) {
      scoreboard = undefined
      scoreboardChanged?.()
    }
  }
}

export function beginStandingsVote() {
  const owner = scoreboard
  return (snapshot: Standings) => {
    // A late vote response belongs to the scoreboard on which it was cast.
    if (!owner || owner !== scoreboard || owner.closed) return false
    // A poll which started before the vote must not restore its old assignment.
    revision++
    publishStadiumPortfolios(snapshot.entries)
    return true
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

type Badge = Standings["entries"][number]["media"] | null

// Share the layout's live standings connection with the personal arena.
export function useAssignedPokemon(ownerId: string, initial: Badge): Badge {
  return useSyncExternalStore(
    subscribe,
    () =>
      current === undefined
        ? initial
        : (current.find((entry) => entry.id === ownerId) ?? null),
    () => initial
  )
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
    function respond(event: MessageEvent) {
      const viewer = document.querySelector<HTMLIFrameElement>(
        "iframe.stadium-viewer"
      )
      if (
        event.origin !== location.origin ||
        event.source !== viewer?.contentWindow
      )
        return
      if (event.data === "stadium:request-portfolios") sendToViewer()
      else if (
        event.data?.type === "stadium:portfolio-opened" &&
        typeof event.data.id === "string"
      )
        void markPortfolioNewsSeen(event.data.id)
    }
    window.addEventListener("message", respond)
    sendToViewer()

    let request: AbortController | undefined
    let events: EventSource | undefined
    let timer: ReturnType<typeof setInterval> | undefined
    let dirty = false
    let active = true
    let observed: Scoreboard | undefined
    async function refresh() {
      if (request) {
        dirty = true
        return
      }
      const observer = scoreboard
      const epoch = revision
      const controller = new AbortController()
      request = controller
      try {
        const response = await fetch(
          observer?.viewerId ? "/api/standings?mine=1" : "/api/standings",
          { cache: "no-store", signal: controller.signal }
        )
        if (!response.ok) throw new Error("Standings unavailable")
        const data: LiveStandings = await response.json()
        if (
          controller.signal.aborted ||
          observer !== scoreboard ||
          epoch !== revision
        )
          return
        publishStadiumPortfolios(data.entries)
        setFailed(false)
        observer?.update(data)
        if (data.closed) pause()
      } catch {
        if (!controller.signal.aborted && observer === scoreboard) {
          setFailed(true)
          observer?.onError()
        }
      } finally {
        if (request === controller) {
          request = undefined
          if (dirty) {
            dirty = false
            void refresh()
          }
        }
      }
    }
    function pause() {
      events?.close()
      clearInterval(timer)
      dirty = false
      request?.abort()
      request = undefined
    }
    function sync() {
      pause()
      observed = scoreboard
      if (document.hidden || observed?.closed) return
      void refresh()
      if (typeof EventSource !== "undefined") {
        events = new EventSource("/api/standings/events")
        events.onmessage = refresh
      }
      timer = setInterval(refresh, 5000)
    }
    // A route transition can unmount a scoreboard and mount its successor in one commit.
    scoreboardChanged = () =>
      queueMicrotask(() => {
        if (active && observed !== scoreboard) sync()
      })
    sync()
    document.addEventListener("visibilitychange", sync)
    return () => {
      active = false
      scoreboardChanged = undefined
      pause()
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("message", respond)
    }
  }, [])
  return { portfolios, failed: !portfolios && failed }
}
